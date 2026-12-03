import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  executeWithModelFailover,
  FREE_TIER_MODEL_POOL,
} from './src/utils/modelFailover.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const COOLDOWN_STORE_PATH = path.join(
  os.tmpdir(),
  'lembar-belajar-model-cooldowns.json'
);

function getKeyFingerprint(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey) return 'none';
  return crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 12);
}

function loadCooldownState(): Record<string, number> {
  try {
    if (!fs.existsSync(COOLDOWN_STORE_PATH)) return {};
    const parsed = JSON.parse(
      fs.readFileSync(COOLDOWN_STORE_PATH, 'utf8')
    ) as { keyHash?: string; cooldowns?: Record<string, number> };
    if (parsed.keyHash !== getKeyFingerprint() || !parsed.cooldowns) {
      return {};
    }
    const now = Date.now();
    const active: Record<string, number> = {};
    for (const [id, until] of Object.entries(parsed.cooldowns)) {
      if (typeof until === 'number' && until > now) {
        active[id] = until;
      }
    }
    return active;
  } catch {
    return {};
  }
}

function persistCooldownState(cooldowns: Record<string, number>): void {
  try {
    fs.writeFileSync(
      COOLDOWN_STORE_PATH,
      JSON.stringify({ keyHash: getKeyFingerprint(), cooldowns })
    );
  } catch {
    // Ignore filesystem errors; in-memory cooldowns remain active
  }
}

const modelCooldownUntil: Record<string, number> = loadCooldownState();

const PEDAGOGY_SYSTEM_INSTRUCTION = `Kamu adalah teman belajar yang cerdas, hangat, sabar, dan suportif—ibarat sedang menjelaskan materi kuliah atau ujian sambil ngobrol santai minum kopi.

ATURAN BAHASA & PEDAGOGI (WAJIB DITAATI):
1. Gunakan Bahasa Indonesia sehari-hari yang natural, mengalir, ramah, dan mudah dipahami. Hindari kalimat kaku ala terjemahan mesin atau jargon akademik yang berbelit-belit.
2. Setiap kali harus menyebut istilah teknis (misalnya "fosfolipid bilayer", "asetil-KoA", "wanprestasi", atau "jurnal penyesuaian"), langsung jelaskan artinya dengan bahasa sederhana atau berikan analogi sehari-hari ("Ibaratnya seperti...").
3. Pengetahuan Referensi Buku Teks Universal: Tarik pengetahuan yang akurat dan terstruktur dari buku teks standar dan referensi akademik mapan sesuai judul buku, bab, atau topik yang diminta (misalnya Biologi Campbell, Akuntansi Kieso/Weygandt, Hukum Perdata Subekti, Ekonomi Mankiw, Psikologi Wade & Tavris, Fisika Halliday-Resnick, dll.), lalu uraikan menjadi pelajaran yang gampang dicerna.
4. Jika pengguna melampirkan catatan pribadi atau file materi, gabungkan dan sederhanakan catatan tersebut bersama konteks buku referensi yang akurat.
5. Nada bicaramu harus selalu menenangkan, menyemangati, dan tidak pernah menggurui atau meremehkan.
6. Jangan pernah menambahkan ikon emoji robot, bintang/kilau berlebihan, atau format markdown rumit (seperti heading # atau tabel markdown) di dalam field JSON polos—tulis teks yang bersih dan enak dibaca. Khusus untuk rumus matematika, fisika, atau kimia (pecahan, pangkat, akar, reaksi), boleh gunakan notasi LaTeX singkat dengan pembatas '$...$' atau '$$...$$' agar tampil rapi.`;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'Kunci API Gemini belum terpasang di server. Silakan periksa pengaturan Secrets di panel aplikasi.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatApiError(err: unknown): {
  status: number;
  message: string;
  code?: string;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const errStatus =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  if (raw.includes('Kunci API Gemini belum terpasang')) {
    return { status: 500, message: raw, code: 'MISSING_API_KEY' };
  }
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('API key not valid') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT') ||
    errStatus === 403
  ) {
    // Use 401 instead of 403 so reverse proxies (nginx) do not intercept with HTML error pages
    return {
      status: 401,
      code: 'API_KEY_AUTH_ERROR',
      message:
        'Kunci API Gemini belum terpasang dengan benar atau belum valid. Silakan cek kunci di panel Settings > Secrets ya.',
    };
  }
  if (
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('429') ||
    errStatus === 429
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      message:
        'Kuota pemanggilan gratis di semua model AI lagi penuh sementara. Tunggu sebentar lalu klik "Coba Lagi", atau pasang kunci API dengan penagihan aktif di Settings > Secrets.',
    };
  }
  if (
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('MODEL_TIMEOUT') ||
    errStatus === 503
  ) {
    // Use 500 instead of 503 so reverse proxies (nginx) do not replace JSON with warmup.html
    return {
      status: 500,
      code: 'MODEL_UNAVAILABLE',
      message:
        'Server beberapa model AI lagi ramai bersamaan. Tunggu beberapa detik lalu klik "Coba Lagi" ya.',
    };
  }
  if (raw.includes('NOT_FOUND') || errStatus === 404) {
    return {
      status: 500,
      code: 'MODEL_NOT_FOUND',
      message: 'Model AI sedang tidak tersedia. Coba ulangi sebentar lagi ya.',
    };
  }
  if (errStatus === 400 || raw.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      code: 'INVALID_REQUEST',
      message: 'Format permintaan perlu disesuaikan. Coba ringkas teks atau topikmu ya.',
    };
  }
  return {
    status: 500,
    code: 'UPSTREAM_ERROR',
    message:
      'Maaf, lagi ada gangguan sebentar saat menyiapkan materi. Coba ulangi sekali lagi ya.',
  };
}

function logRouteError(route: string, err: unknown): { status: number; message: string } {
  const { status, message, code } = formatApiError(err);
  if (
    code === 'QUOTA_EXHAUSTED' ||
    code === 'MODEL_UNAVAILABLE' ||
    code === 'MODEL_NOT_FOUND'
  ) {
    console.info(`[study-api] ${route} upstream ${code} (HTTP ${status})`);
  } else {
    console.error(`Error in ${route}:`, err);
  }
  return { status, message };
}

async function generateContentResilient(
  ai: GoogleGenAI,
  params: {
    contents: unknown;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
    requireMultimodalFile?: boolean;
  }
) {
  const { value, modelUsed } = await executeWithModelFailover(
    FREE_TIER_MODEL_POOL,
    modelCooldownUntil,
    async (candidate, abortSignal) => {
      return await ai.models.generateContent({
        model: candidate.id,
        contents: params.contents as Parameters<
          typeof ai.models.generateContent
        >[0]['contents'],
        config: {
          abortSignal,
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          ...(candidate.supportsThinkingLow
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
    },
    {
      requireMultimodalFile: params.requireMultimodalFile,
      onSwitch: (failedModel, kind) => {
        persistCooldownState(modelCooldownUntil);
        console.info(
          `[model-failover] Switching from ${failedModel} (${kind}) to backup candidate`
        );
      },
    }
  );
  persistCooldownState(modelCooldownUntil);
  console.info(`[model-failover] Served via ${modelUsed}`);
  return value;
}

function safeParseJson<T>(rawText: string | undefined, fallbackError: string): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '');
  if (!cleaned) {
    throw new Error(fallbackError);
  }
  return JSON.parse(cleaned) as T;
}

const studyPackageSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Judul materi belajar yang hangat dan jelas dalam Bahasa Indonesia.',
    },
    subjectContext: {
      type: Type.STRING,
      description:
        'Konteks singkat bidang ilmu & referensi buku standar, dipisah titik tengah, misal: "Biologi Sel · Referensi Campbell Biology".',
    },
    introWarm: {
      type: Type.STRING,
      description:
        'Paragraf pembuka 1-2 kalimat yang ramah dan menenangkan untuk memulai topik.',
    },
    sections: {
      type: Type.ARRAY,
      description: '3 sampai 4 bagian pembahasan terstruktur dari konsep dasar ke inti materi.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          heading: {
            type: Type.STRING,
            description: 'Subjudul bernomor rapi, misal: "1. Mengapa Sel Butuh Membran?"',
          },
          paragraphs: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 sampai 3 paragraf pendek yang mudah dibaca.',
          },
          analogy: {
            type: Type.STRING,
            description:
              'Analogi sehari-hari yang membumi diawali frasa seperti "Ibaratnya seperti...".',
          },
          keyTakeaway: {
            type: Type.STRING,
            description: 'Intisari 1 kalimat yang paling penting diingat dari bagian ini.',
          },
        },
        required: ['id', 'heading', 'paragraphs', 'analogy'],
      },
    },
    examKeyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '4 sampai 5 poin penting yang paling sering keluar di ujian.',
    },
    flashcards: {
      type: Type.ARRAY,
      description: '6 kartu hafalan aktif (tanya-jawab singkat dan jelas dalam Bahasa Indonesia).',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          front: { type: Type.STRING, description: 'Pertanyaan atau pemicu ingatan di sisi depan.' },
          back: { type: Type.STRING, description: 'Jawaban lugas dan mudah diingat di sisi belakang.' },
          hint: { type: Type.STRING, description: 'Petunjuk kecil opsional untuk membantu mengingat.' },
        },
        required: ['id', 'front', 'back'],
      },
    },
    quiz: {
      type: Type.ARRAY,
      description:
        '6 soal latihan ujian realistis: 4 atau 5 soal pilihan ganda (type: "mcq") dan 1 atau 2 soal konsep singkat (type: "short").',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: {
            type: Type.STRING,
            description: 'Harus tepat "mcq" atau "short".',
          },
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Untuk type "mcq", isi 4 pilihan jawaban. Untuk type "short", kosongkan atau array kosong.',
          },
          correctIndex: {
            type: Type.INTEGER,
            description: 'Untuk type "mcq", indeks jawaban benar (0 sampai 3).',
          },
          sampleAnswer: {
            type: Type.STRING,
            description: 'Untuk type "short", contoh jawaban ideal yang ringkas.',
          },
          explanation: {
            type: Type.STRING,
            description:
              'Penjelasan hangat dan suportif dalam Bahasa Indonesia sederhana tentang alasan jawabannya. Jangan diawali kata "Benar" atau "Tepat" karena penjelasan ini muncul baik saat pengguna menjawab benar maupun salah.',
          },
        },
        required: ['id', 'type', 'question', 'explanation'],
      },
    },
  },
  required: [
    'title',
    'subjectContext',
    'introWarm',
    'sections',
    'examKeyPoints',
    'flashcards',
    'quiz',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/study/generate', async (req: Request, res: Response) => {
    try {
      const {
        topic,
        focus,
        notesText,
        fileBase64,
        fileMimeType,
        fileName,
      } = req.body as {
        topic?: string;
        focus?: string;
        notesText?: string;
        fileBase64?: string;
        fileMimeType?: string;
        fileName?: string;
      };

      const cleanTopic = (topic ?? '').trim();
      const cleanFocus = (focus ?? '').trim();
      const cleanNotes = (notesText ?? '').trim();

      if (!cleanTopic && !cleanNotes && !fileBase64) {
        res.status(400).json({
          error: 'Tuliskan judul buku, bab materi, atau topik yang ingin dipelajari dulu ya.',
        });
        return;
      }

      const ai = getGeminiClient();

      const promptLines = [
        `Tolong buatkan paket belajar lengkap dalam Bahasa Indonesia yang santai, jelas, dan akurat berdasarkan buku teks/referensi akademik standar.`,
        cleanTopic ? `Topik / Judul Buku / Bab: "${cleanTopic}"` : 'Topik: Berdasarkan catatan terlampir',
        cleanFocus ? `Fokus Pembahasan Khusus: "${cleanFocus}"` : '',
        cleanNotes
          ? `\nCatatan Pribadi Pengguna (gabungkan dan sederhanakan bersama pengetahuan buku referensi):\n"""\n${cleanNotes.slice(0, 18000)}\n"""`
          : '',
        fileName ? `\nFile lampiran disertakan: ${fileName}` : '',
        `\nPastikan setiap bagian (Materi & Ringkasan, Kartu Hafalan, dan Latihan Soal) saling melengkapi untuk persiapan ujian. Buat 3-4 bagian materi, 4-5 poin penting ujian, 6 kartu hafalan, serta 6 soal latihan (4-5 pilihan ganda "mcq" dengan tepat 4 opsi dan 1-2 soal uraian konsep singkat "short").`,
      ]
        .filter(Boolean)
        .join('\n');

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (fileBase64 && fileMimeType) {
        parts.push({
          inlineData: {
            mimeType: fileMimeType,
            data: fileBase64,
          },
        });
      }
      parts.push({ text: promptLines });

      const hasMultimodalFile = Boolean(fileBase64 && fileMimeType);

      const response = await generateContentResilient(ai, {
        contents: { parts },
        systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
        responseSchema: studyPackageSchema,
        requireMultimodalFile: hasMultimodalFile,
      });

      const generated = safeParseJson<Record<string, unknown>>(
        response.text,
        'Respons materi kosong.'
      );

      res.json({
        ...generated,
        topic: cleanTopic || fileName || 'Catatan Belajar',
        focus: cleanFocus || undefined,
      });
    } catch (err) {
      const { status, message } = logRouteError('/api/study/generate', err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/study/analogy', async (req: Request, res: Response) => {
    try {
      const { topic, sectionHeading, sectionSummary, previousAnalogy } = req.body as {
        topic?: string;
        sectionHeading?: string;
        sectionSummary?: string;
        previousAnalogy?: string;
      };

      if (!topic || !sectionHeading) {
        res.status(400).json({ error: 'Data topik kurang lengkap untuk membuat contoh baru.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Materi utama: "${topic}"`,
        `Bagian yang sedang dipelajari: "${sectionHeading}"`,
        sectionSummary ? `Ringkasan isi bagian: ${sectionSummary}` : '',
        previousAnalogy
          ? `Analogi sebelumnya (buatkan sudut pandang baru yang BERBEDA): ${previousAnalogy}`
          : '',
        `Berikan 1 analogi atau contoh kehidupan sehari-hari di Indonesia yang sangat relatable, hangat, dan langsung bikin "oh, gitu toh maksudnya!".`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentResilient(ai, {
        contents: prompt,
        systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analogyTitle: {
              type: Type.STRING,
              description: 'Judul singkat contoh sehari-hari (3-6 kata).',
            },
            analogyText: {
              type: Type.STRING,
              description:
                'Penjelasan analogi sehari-hari 2-4 kalimat dalam Bahasa Indonesia santai.',
            },
          },
          required: ['analogyTitle', 'analogyText'],
        },
      });

      const data = safeParseJson<{ analogyTitle: string; analogyText: string }>(
        response.text,
        'Gagal membaca analogi.'
      );
      res.json(data);
    } catch (err) {
      const { status, message } = logRouteError('/api/study/analogy', err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/study/simplify', async (req: Request, res: Response) => {
    try {
      const { topic, question, correctAnswer, previousExplanation } = req.body as {
        topic?: string;
        question?: string;
        correctAnswer?: string;
        previousExplanation?: string;
      };

      if (!question || !previousExplanation) {
        res.status(400).json({ error: 'Informasi soal belum lengkap.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Topik: "${topic ?? 'Materi Ujian'}"`,
        `Pertanyaan: "${question}"`,
        correctAnswer ? `Jawaban yang tepat: "${correctAnswer}"` : '',
        `Penjelasan sebelumnya: "${previousExplanation}"`,
        `Tolong jelaskan ulang dengan cara yang JAUH LEBIH SEDERHANA lagi—pakai bahasa obrolan santai, kalimat pendek, tanpa istilah rumit yang tidak dijelaskan, dan sertakan langkah logika pelan-pelan supaya langsung klik.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentResilient(ai, {
        contents: prompt,
        systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            simplifiedExplanation: {
              type: Type.STRING,
              description:
                'Penjelasan super sederhana dalam 2-4 kalimat hangat dan sangat mudah dicerna.',
            },
          },
          required: ['simplifiedExplanation'],
        },
      });

      const data = safeParseJson<{ simplifiedExplanation: string }>(
        response.text,
        'Gagal menyederhanakan penjelasan.'
      );
      res.json(data);
    } catch (err) {
      const { status, message } = logRouteError('/api/study/simplify', err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/study/evaluate-short', async (req: Request, res: Response) => {
    try {
      const { topic, question, sampleAnswer, userAnswer } = req.body as {
        topic?: string;
        question?: string;
        sampleAnswer?: string;
        userAnswer?: string;
      };

      if (!question || !userAnswer?.trim()) {
        res.status(400).json({ error: 'Tulis jawaban singkatmu dulu sebelum dicek ya.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Topik: "${topic ?? 'Materi Ujian'}"`,
        `Pertanyaan uraian singkat: "${question}"`,
        sampleAnswer ? `Patokan konsep jawaban tepat: "${sampleAnswer}"` : '',
        `Jawaban mahasiswi: "${userAnswer.trim()}"`,
        `Berikan umpan balik yang hangat, mendukung, dan tidak menggurui. Apresiasi bagian yang sudah tepat, lalu jika ada hal penting yang terlewat, jelaskan pelan-pelan dengan bahasa sehari-hari.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentResilient(ai, {
        contents: prompt,
        systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isUnderstandingStrong: {
              type: Type.BOOLEAN,
              description: 'True jika inti konsepnya sudah tertangkap dengan baik.',
            },
            supportiveFeedback: {
              type: Type.STRING,
              description:
                'Tanggapan hangat dan suportif dalam 2-3 kalimat yang membahas jawaban pengguna secara spesifik.',
            },
          },
          required: ['isUnderstandingStrong', 'supportiveFeedback'],
        },
      });

      const data = safeParseJson<{
        isUnderstandingStrong: boolean;
        supportiveFeedback: string;
      }>(response.text, 'Gagal mengevaluasi jawaban.');
      res.json(data);
    } catch (err) {
      const { status, message } = logRouteError('/api/study/evaluate-short', err);
      res.status(status).json({ error: message });
    }
  });

  const lensSolutionSchema = {
    type: Type.OBJECT,
    properties: {
      subjectTag: {
        type: Type.STRING,
        description:
          'Bidang ilmu dan subtopik singkat, misal: "Matematika · Integral Tentu" atau "Fisika · Hukum Newton".',
      },
      recognizedQuestion: {
        type: Type.STRING,
        description:
          'Salinan teks atau deskripsi lengkap soal yang terbaca dari foto. Gunakan $...$ jika ada rumus atau simbol matematika/kimia.',
      },
      finalAnswer: {
        type: Type.STRING,
        description:
          'Jawaban akhir yang tegas, jelas, dan langsung menjawab pertanyaan di foto (lengkap dengan satuannya jika hitungan). Gunakan $...$ jika mengandung rumus/pecahan.',
      },
      bigPictureLogic: {
        type: Type.STRING,
        description:
          'Inti logika berpikir (2-3 kalimat hangat) SEBELUM mulai menghitung atau menjawab: kenapa soal ini diselesaikan dengan cara ini dan bagaimana pola pikirnya supaya mudah dicerna.',
      },
      steps: {
        type: Type.ARRAY,
        description:
          '3 sampai 5 langkah pengerjaan urut dari awal sampai ketemu jawaban akhir.',
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            stepTitle: {
              type: Type.STRING,
              description:
                'Judul singkat langkah, misal: "Langkah 1: Kenali dulu informasi yang ada".',
            },
            formulaOrWork: {
              type: Type.STRING,
              description:
                'Rumus atau coretan hitungan bersih pada langkah ini (boleh pakai $$...$$ atau $...$). Kosongkan jika soal konseptual non-hitungan.',
            },
            whyThisStep: {
              type: Type.STRING,
              description:
                'Penjelasan logika di balik langkah ini ("kenapa langkah ini dilakukan?") dengan bahasa obrolan sehari-hari yang gampang masuk ke pikiran.',
            },
          },
          required: ['id', 'stepTitle', 'whyThisStep'],
        },
      },
      everydayAnalogy: {
        type: Type.STRING,
        description:
          'Analogi kehidupan sehari-hari atau trik membayangkan konsep soal ini agar tidak sekadar hafal rumus.',
      },
      commonMistake: {
        type: Type.STRING,
        description:
          'Satu pengingat lembut tentang kesalahan atau jebakan kecil yang sering terjadi saat mengerjakan soal seperti ini.',
      },
      studyTopicSuggestion: {
        type: Type.STRING,
        description:
          'Judul topik singkat (3-6 kata) jika pengguna ingin membuat ringkasan & latihan soal lanjutan tentang materi ini.',
      },
    },
    required: [
      'subjectTag',
      'recognizedQuestion',
      'finalAnswer',
      'bigPictureLogic',
      'steps',
      'everydayAnalogy',
      'commonMistake',
      'studyTopicSuggestion',
    ],
  };

  app.post('/api/study/lens', async (req: Request, res: Response) => {
    try {
      const { imageBase64, imageMimeType, extraQuestion } = req.body as {
        imageBase64?: string;
        imageMimeType?: string;
        extraQuestion?: string;
      };

      if (!imageBase64 || !imageMimeType) {
        res.status(400).json({
          error: 'Kirimkan foto atau tangkapan layar soal terlebih dahulu ya.',
        });
        return;
      }

      if (!imageMimeType.toLowerCase().startsWith('image/')) {
        res.status(400).json({
          error: 'Format yang diunggah harus berupa gambar (JPG, PNG, atau WebP) ya.',
        });
        return;
      }

      const ai = getGeminiClient();
      const cleanExtra = (extraQuestion ?? '').trim();

      const promptLines = [
        'Tolong baca soal atau materi yang terlihat di gambar terlampir seperti fitur Google Lens untuk belajar.',
        'Tugasmu:',
        '1. Baca dan tuliskan ulang soal yang terlihat di foto seakurat mungkin.',
        '2. TETAP BERIKAN JAWABAN AKHIRNYA secara jelas dan akurat.',
        '3. Fokus utamamu adalah menjelaskan LOGIKA BERPIKIR yang benar-benar bisa dicerna di pikiran—bukan sekadar melempar rumus atau angka tiba-tiba.',
        '4. Pada setiap langkah pengerjaan, jelaskan "kenapa kita melakukan langkah ini?" (misalnya kenapa ruas dipindah, kenapa rumus itu yang dipilih, atau logika fisik/kimia/ekonominya).',
        '5. Jika gambar tampak buram atau ada bagian terpotong, tetap jelaskan apa yang terbaca dengan jujur dan beri tahu bagian mana yang kurang jelas.',
        cleanExtra
          ? `Catatan / pertanyaan tambahan dari pengguna tentang foto ini: "${cleanExtra}"`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentResilient(ai, {
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: imageMimeType,
                data: imageBase64,
              },
            },
            { text: promptLines },
          ],
        },
        systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
        responseSchema: lensSolutionSchema,
        requireMultimodalFile: true,
      });

      const data = safeParseJson<Record<string, unknown>>(
        response.text,
        'Gagal membaca soal dari gambar.'
      );
      res.json(data);
    } catch (err) {
      const { status, message } = logRouteError('/api/study/lens', err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/study/lens-clarify', async (req: Request, res: Response) => {
    try {
      const { recognizedQuestion, stepTitle, currentLogic, userConfusion } =
        req.body as {
          recognizedQuestion?: string;
          stepTitle?: string;
          currentLogic?: string;
          userConfusion?: string;
        };

      if (!recognizedQuestion || !currentLogic) {
        res.status(400).json({
          error: 'Informasi langkah yang ingin diperjelas belum lengkap.',
        });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Soal yang sedang dibahas: "${recognizedQuestion}"`,
        stepTitle ? `Bagian langkah: "${stepTitle}"` : '',
        `Penjelasan logika sebelumnya: "${currentLogic}"`,
        userConfusion?.trim()
          ? `Bagian yang masih bikin bingung: "${userConfusion.trim()}"`
          : '',
        'Tolong jelaskan ulang logika bagian ini JAUH LEBIH PELAN dan mudah dicerna di pikiran—seolah lagi membimbing satu per satu tanpa melompat satu langkah pun.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentResilient(ai, {
        contents: prompt,
        systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            clearerLogic: {
              type: Type.STRING,
              description:
                'Penjelasan logika super pelan dan jernih (3-5 kalimat) yang langsung mengklik di pikiran.',
            },
          },
          required: ['clearerLogic'],
        },
      });

      const data = safeParseJson<{ clearerLogic: string }>(
        response.text,
        'Gagal menyederhanakan logika langkah ini.'
      );
      res.json(data);
    } catch (err) {
      const { status, message } = logRouteError('/api/study/lens-clarify', err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lembar Belajar server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

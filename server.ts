import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const PEDAGOGY_SYSTEM_INSTRUCTION = `Kamu adalah teman belajar yang cerdas, hangat, sabar, dan suportif—ibarat sedang menjelaskan materi kuliah atau ujian sambil ngobrol santai minum kopi.

ATURAN BAHASA & PEDAGOGI (WAJIB DITAATI):
1. Gunakan Bahasa Indonesia sehari-hari yang natural, mengalir, ramah, dan mudah dipahami. Hindari kalimat kaku ala terjemahan mesin atau jargon akademik yang berbelit-belit.
2. Setiap kali harus menyebut istilah teknis (misalnya "fosfolipid bilayer", "asetil-KoA", "wanprestasi", atau "jurnal penyesuaian"), langsung jelaskan artinya dengan bahasa sederhana atau berikan analogi sehari-hari ("Ibaratnya seperti...").
3. Pengetahuan Referensi Buku Teks Universal: Tarik pengetahuan yang akurat dan terstruktur dari buku teks standar dan referensi akademik mapan sesuai judul buku, bab, atau topik yang diminta (misalnya Biologi Campbell, Akuntansi Kieso/Weygandt, Hukum Perdata Subekti, Ekonomi Mankiw, Psikologi Wade & Tavris, Fisika Halliday-Resnick, dll.), lalu uraikan menjadi pelajaran yang gampang dicerna.
4. Jika pengguna melampirkan catatan pribadi atau file materi, gabungkan dan sederhanakan catatan tersebut bersama konteks buku referensi yang akurat.
5. Nada bicaramu harus selalu menenangkan, menyemangati, dan tidak pernah menggurui atau meremehkan.
6. Jangan pernah menambahkan ikon emoji robot, bintang/kilau berlebihan, atau format markdown rumit di dalam field JSON polos—tulis teks yang bersih dan enak dibaca.`;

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

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Kunci API Gemini belum terpasang')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Kunci API Gemini belum valid atau belum diaktifkan. Cek lagi di panel Settings > Secrets ya.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Kuota permintaan lagi padat sebentar. Tunggu beberapa detik lalu coba lagi ya.',
    };
  }
  return {
    status: 500,
    message:
      'Maaf, lagi ada gangguan sebentar saat menyiapkan materi. Coba ulangi sekali lagi ya.',
  };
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

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: studyPackageSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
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
      console.error('Error in /api/study/generate:', err);
      const { status, message } = formatApiError(err);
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

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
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
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const data = safeParseJson<{ analogyTitle: string; analogyText: string }>(
        response.text,
        'Gagal membaca analogi.'
      );
      res.json(data);
    } catch (err) {
      console.error('Error in /api/study/analogy:', err);
      const { status, message } = formatApiError(err);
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

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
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
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const data = safeParseJson<{ simplifiedExplanation: string }>(
        response.text,
        'Gagal menyederhanakan penjelasan.'
      );
      res.json(data);
    } catch (err) {
      console.error('Error in /api/study/simplify:', err);
      const { status, message } = formatApiError(err);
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

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: PEDAGOGY_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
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
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const data = safeParseJson<{
        isUnderstandingStrong: boolean;
        supportiveFeedback: string;
      }>(response.text, 'Gagal mengevaluasi jawaban.');
      res.json(data);
    } catch (err) {
      console.error('Error in /api/study/evaluate-short:', err);
      const { status, message } = formatApiError(err);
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

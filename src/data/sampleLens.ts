import type { LensSolution } from '../types/study';

const SAMPLE_NOTEBOOK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="440" viewBox="0 0 760 440">
  <rect width="760" height="440" fill="#FFFDF9"/>
  <line x1="0" y1="78" x2="760" y2="78" stroke="#E9D8DE" stroke-width="1.5"/>
  <line x1="0" y1="138" x2="760" y2="138" stroke="#E9D8DE" stroke-width="1.5"/>
  <line x1="0" y1="198" x2="760" y2="198" stroke="#E9D8DE" stroke-width="1.5"/>
  <line x1="0" y1="258" x2="760" y2="258" stroke="#E9D8DE" stroke-width="1.5"/>
  <line x1="0" y1="318" x2="760" y2="318" stroke="#E9D8DE" stroke-width="1.5"/>
  <line x1="0" y1="378" x2="760" y2="378" stroke="#E9D8DE" stroke-width="1.5"/>
  <line x1="78" y1="0" x2="78" y2="440" stroke="#E6B8C4" stroke-width="2"/>
  <text x="104" y="64" font-family="Georgia, serif" font-size="22" fill="#B85D74" font-weight="bold">Contoh Catatan Soal Fisika</text>
  <text x="104" y="124" font-family="Georgia, serif" font-size="23" fill="#2E2327">Sebuah kotak bermassa 4 kg berada di lantai datar licin.</text>
  <text x="104" y="184" font-family="Georgia, serif" font-size="23" fill="#2E2327">Kotak didorong ke kanan dengan gaya 24 N dan ada gaya</text>
  <text x="104" y="244" font-family="Georgia, serif" font-size="23" fill="#2E2327">gesek berlawanan sebesar 4 N.</text>
  <text x="104" y="304" font-family="Georgia, serif" font-size="23" fill="#2E2327" font-weight="bold">Hitung percepatan (a) kotak tersebut!</text>
  <rect x="470" y="330" width="120" height="58" rx="6" fill="#F8ECEF" stroke="#2E2327" stroke-width="2"/>
  <text x="530" y="365" font-family="Georgia, serif" font-size="20" fill="#2E2327" text-anchor="middle">4 kg</text>
  <line x1="395" y1="359" x2="465" y2="359" stroke="#B85D74" stroke-width="3"/>
  <polygon points="468,359 456,352 456,366" fill="#B85D74"/>
  <text x="385" y="352" font-family="Georgia, serif" font-size="18" fill="#B85D74" text-anchor="end">F = 24 N</text>
  <line x1="595" y1="372" x2="655" y2="372" stroke="#4F7365" stroke-width="2.5"/>
  <polygon points="592,372 604,366 604,378" fill="#4F7365"/>
  <text x="665" y="377" font-family="Georgia, serif" font-size="18" fill="#4F7365">f = 4 N</text>
</svg>`;

export const SAMPLE_LENS_SOLUTION: LensSolution = {
  subjectTag: 'Fisika · Hukum II Newton (Gaya & Percepatan)',
  recognizedQuestion:
    'Sebuah kotak bermassa $m = 4\\text{ kg}$ didorong gaya ke kanan sebesar $F = 24\\text{ N}$ dan mendapat gaya gesek berlawanan sebesar $f = 4\\text{ N}$. Hitung percepatan ($a$) kotak tersebut!',
  finalAnswer: 'Percepatan kotak adalah $a = 5\\text{ m/s}^2$ ke arah kanan.',
  bigPictureLogic:
    'Bayangkan kamu lagi mendorong troli belanja: bukan cuma dorongan tanganmu yang dihitung, tapi hasil "tarik-menarik" antara doronganmu dan hambatan lantai. Jadi logikanya selalu dua tahap: cari dulu sisa gaya bersihnya (resultan), baru bagi dengan berat/massa benda untuk tahu seberapa cepat ia melaju.',
  steps: [
    {
      id: 'lens-step-1',
      stepTitle: 'Langkah 1: Hitung gaya bersih (yang benar-benar tersisa)',
      formulaOrWork: '$$\\Sigma F = F_{\\text{dorong}} - f_{\\text{gesek}} = 24\\text{ N} - 4\\text{ N} = 20\\text{ N}$$',
      whyThisStep:
        'Kenapa dikurangi, bukan ditambah? Karena gaya dorong arahnya ke kanan (+), sedangkan gaya gesek selalu melawan arah gerak ke kiri (-). Ibaratnya kamu maju 24 langkah tapi angin mendorong balik 4 langkah, jadi tenaga bersih yang tersisa cuma 20 N.',
    },
    {
      id: 'lens-step-2',
      stepTitle: 'Langkah 2: Ubah posisi rumus Hukum II Newton untuk mencari percepatan',
      formulaOrWork: '$$\\Sigma F = m \\cdot a \\implies a = \\frac{\\Sigma F}{m}$$',
      whyThisStep:
        'Logikanya sederhana: makin besar gaya dorongnya, makin ngebut percepatannya. Sebaliknya, makin berat massanya ($m$), makin susah dipercepat—makanya $m$ berada di bagian bawah pecahan (sebagai pembagi).',
    },
    {
      id: 'lens-step-3',
      stepTitle: 'Langkah 3: Masukkan angkanya dan cek satuannya',
      formulaOrWork: '$$a = \\frac{20\\text{ N}}{4\\text{ kg}} = 5\\text{ m/s}^2$$',
      whyThisStep:
        'Setelah gaya bersih $20\\text{ N}$ dibagi rata ke setiap kilogram massa kotak ($4\\text{ kg}$), tiap $1\\text{ kg}$ mendapat jatah tarikan $5\\text{ N}$. Artinya kecepatan kotak bertambah $5\\text{ m/s}$ setiap detiknya ke arah kanan.',
    },
  ],
  everydayAnalogy:
    'Ibaratnya dua orang lagi dorong meja yang sama: kamu dorong kuat dengan tenaga 24, sementara lantai yang agak seret menahan dengan tenaga 4. Sisa tenaga 20 itulah yang benar-benar menggerakkan meja, dan kalau mejanya ringan (4 kg), ia meluncur lebih cepat ($20 / 4 = 5$).',
  commonMistake:
    'Kesalahan paling sering di ujian adalah langsung memasukkan angka $24\\text{ N}$ ke rumus $a = F / m$ dan lupa mengurangi gaya geseknya terlebih dahulu, sehingga hasilnya keliru menjadi $6\\text{ m/s}^2$.',
  studyTopicSuggestion: 'Hukum Newton tentang Gerak dan Gaya Gesek',
  imagePreviewUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SAMPLE_NOTEBOOK_SVG)}`,
};

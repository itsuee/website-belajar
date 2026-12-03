import type { StudyPackage } from '../types/study';

export const SAMPLE_STUDY_PACKAGE: StudyPackage = {
  topic: 'Biologi Campbell Bab Sel: Struktur dan Fungsi Organel',
  focus: 'Perbedaan sel prokariotik vs eukariotik & fungsi organel utama',
  title: 'Mengenal Sel dan Organelnya Tanpa Pusing',
  subjectContext: 'Biologi Sel · Referensi Campbell Biology',
  introWarm:
    'Santai aja, bayangkan sel itu bukan sekadar gambar rumit di buku teks, tapi sebuah kota kecil yang super rapi. Setiap bagian di dalamnya punya tugas masing-masing supaya "kota" ini tetap hidup.',
  sections: [
    {
      id: 'sec-1',
      heading: '1. Dua Jenis Dasar Sel: Prokariotik dan Eukariotik',
      paragraphs: [
        'Semua makhluk hidup tersusun dari salah satu dari dua tipe sel ini: prokariotik atau eukariotik. Perbedaan paling gampang diingat ada pada "ruang kerja" tempat DNA disimpan.',
        'Sel prokariotik (seperti bakteri) belum punya membran inti—jadi DNA-nya dibiarkan mengambang di area khusus bernama nukleoid. Sementara sel eukariotik (seperti sel tubuh manusia, hewan, dan tumbuhan) sudah jauh lebih rapi karena DNA-nya disimpan aman di dalam nukleus (inti sel) yang bersekat membran.',
      ],
      analogy:
        'Ibaratnya seperti kamar kos studio dibanding rumah bersekat kamar. Sel prokariotik itu kamar studio: semua barang—kasur, dapur, meja belajar—ada di satu ruangan terbuka tanpa dinding pemisah. Sel eukariotik itu rumah dengan kamar-kamar terpisah: ada ruang kerja khusus (nukleus), dapur khusus (mitokondria), dan gudang khusus (vakuola).',
      keyTakeaway:
        'Prokariotik = "pro" (sebelum) punya inti bermembran, hanya ada di bakteri dan arkea. Eukariotik = "eu" (sejati), punya inti bermembran dan organel lengkap.',
    },
    {
      id: 'sec-2',
      heading: '2. Pabrik Energi dan Kurir Protein: Mitokondria, Ribosom, & Badan Golgi',
      paragraphs: [
        'Supaya sel bisa bekerja, ia butuh energi dan protein. Ribosom bertugas merakit protein sesuai "resep" dari DNA, lalu mengirimkannya lewat Retikulum Endoplasma (RE) Kasar menuju Badan Golgi.',
        'Di Badan Golgi, protein itu disortir, dikemas ulang, dan diberi alamat tujuan sebelum dikirim keluar atau ke bagian sel lain. Sementara itu, mitokondria mengolah gula dan oksigen melalui respirasi seluler untuk menghasilkan ATP (mata uang energi sel).',
      ],
      analogy:
        'Bayangkan alur paket belanja online: Ribosom adalah perajin yang membuat barang, RE Kasar adalah jalan tol pengantar ke gudang sortir, Badan Golgi adalah kantor ekspedisi yang menempelkan resi alamat dan membungkus paket, dan Mitokondria adalah pembangkit listrik yang menyalakan seluruh pabrik.',
      keyTakeaway:
        'Urutan jalur ekspor protein di ujian hampir selalu berurutan: Nukleus (resep mRNA) → Ribosom → RE Kasar → Badan Golgi → Membran Plasma (keluar sel).',
    },
    {
      id: 'sec-3',
      heading: '3. Penjaga Gerbang: Membran Plasma yang Selektif Permeabel',
      paragraphs: [
        'Membran plasma tersusun dari dua lapis fosfolipid (fosfolipid bilayer) dengan protein yang menempel di antaranya. Bagian kepalanya suka air (hidrofilik), sedangkan bagian ekornya takut air (hidrofobik) dan saling berhadapan di tengah.',
        'Sifatnya selektif permeabel—artinya tidak semua zat bisa seenaknya keluar masuk. Molekul kecil nonpolar seperti oksigen bisa lewat langsung, sedangkan ion atau glukosa butuh bantuan "pintu" protein transpor.',
      ],
      analogy:
        'Ibaratnya seperti satpam konser yang ramah tapi tegas. Penonton yang bawa tiket kecil tertentu bisa langsung masuk lewat jalur cepat, sedangkan yang bawa tas besar harus lewat pintu pemeriksaan khusus (protein saluran atau pompa energi ATP).',
    },
  ],
  examKeyPoints: [
    'Bedakan organel khas sel tumbuhan vs hewan: sel tumbuhan punya dinding sel, kloroplas, dan vakuola sentral besar; sel hewan punya sentriol/sentrosom dan lisosom.',
    'ATP diproduksi terutama di mitokondria (pada eukariotik), bukan di ribosom. Ribosom khusus membuat protein.',
    'Hafalkan rute sistem endomembran: RE Kasar → Vesikel Transpor → Badan Golgi → Eksositosis di membran plasma.',
    'Transpor pasif (difusi/osmosis) bergerak dari konsentrasi tinggi ke rendah TANPA energi ATP; transpor aktif melawan gradien dan BUTUH ATP.',
  ],
  flashcards: [
    {
      id: 'fc-1',
      front: 'Apa perbedaan paling utama antara sel prokariotik dan sel eukariotik?',
      back: 'Sel prokariotik tidak memiliki membran inti (DNA ada di nukleoid), sedangkan sel eukariotik punya inti sel sejati yang dibungkus membran serta organel-organel bermembran.',
      hint: 'Ingat analogi kamar kos studio vs rumah bersekat.',
    },
    {
      id: 'fc-2',
      front: 'Mengapa Badan Golgi sering disebut "kantor pos" di dalam sel?',
      back: 'Karena Badan Golgi menerima protein dan lipid dari RE, memodifikasi, menyortir, mengemasnya dalam vesikel, lalu mengirimnya ke tujuan yang tepat.',
      hint: 'Berhubungan dengan pengemasan & alamat tujuan.',
    },
    {
      id: 'fc-3',
      front: 'Apa fungsi utama Ribosom, dan apakah sel prokariotik juga memilikinya?',
      back: 'Ribosom berfungsi melakukan sintesis protein. Ya, baik sel prokariotik maupun eukariotik sama-sama punya ribosom karena semua sel butuh protein.',
      hint: 'Tidak bermembran, jadi ada di semua sel!',
    },
    {
      id: 'fc-4',
      front: 'Apa yang dimaksud dengan membran plasma bersifat "selektif permeabel"?',
      back: 'Membran plasma bisa memilih zat mana yang boleh masuk atau keluar sel dengan mudah dan zat mana yang harus ditahan atau butuh pintu protein khusus.',
    },
    {
      id: 'fc-5',
      front: 'Sebutkan 3 struktur yang umumnya ada di sel tumbuhan, tapi tidak ada di sel hewan.',
      back: 'Dinding sel (selulosa), kloroplas (untuk fotosintesis), dan vakuola sentral berukuran besar.',
    },
  ],
  quiz: [
    {
      id: 'q-1',
      type: 'mcq',
      question:
        'Sebuah sel diamati di bawah mikroskop. Sel tersebut memiliki ribosom dan DNA, tetapi tidak terlihat adanya membran inti maupun mitokondria. Kemungkinan besar sel tersebut adalah...',
      options: [
        'Sel epitel pipi manusia',
        'Sel daun tanaman bayam',
        'Sel bakteri Escherichia coli',
        'Sel jamur ragi (Saccharomyces)',
      ],
      correctIndex: 2,
      explanation:
        'Ciri khas utama sel prokariotik—seperti bakteri E. coli—adalah tidak memiliki membran inti dan organel bermembran seperti mitokondria, namun tetap punya DNA dan ribosom untuk bertahan hidup.',
    },
    {
      id: 'q-2',
      type: 'mcq',
      question:
        'Jika sebuah sel pankreas sedang memproduksi hormon insulin (yang merupakan protein) untuk dikeluarkan ke aliran darah, jalur organel manakah yang paling tepat?',
      options: [
        'Mitokondria → RE Halus → Lisosom → Membran Plasma',
        'Ribosom di RE Kasar → Badan Golgi → Vesikel → Membran Plasma',
        'Badan Golgi → Ribosom → RE Kasar → Vakuola',
        'Nukleus → Sentriol → Peroksisom → Dinding Sel',
      ],
      correctIndex: 1,
      explanation:
        'Resep protein dari nukleus dirakit oleh ribosom yang menempel di RE Kasar, lalu dikirim ke Badan Golgi untuk dikemas dalam vesikel menuju membran plasma agar bisa dilepaskan ke luar sel.',
    },
    {
      id: 'q-3',
      type: 'mcq',
      question:
        'Mengapa ekor fosfolipid pada membran sel saling berhadapan di bagian dalam lapisan ganda?',
      options: [
        'Karena ekornya bersifat hidrofobik (menjauhi air) yang ada di luar dan dalam sel',
        'Karena ekornya bermuatan listrik positif yang kuat',
        'Supaya sel bisa melakukan fotosintesis lebih cepat',
        'Karena ekornya mengandung DNA cadangan',
      ],
      correctIndex: 0,
      explanation:
        'Bagian dalam maupun luar sel sama-sama didominasi oleh cairan (air). Karena ekor asam lemak fosfolipid bersifat hidrofobik (takut air), mereka otomatis bersembunyi di tengah lapisan ganda sementara kepalanya yang suka air menghadap keluar dan ke dalam.',
    },
    {
      id: 'q-4',
      type: 'mcq',
      question:
        'Organel manakah yang berperan sebagai "pusat daur ulang" untuk mencerna bagian sel yang rusak atau bakteri yang masuk pada sel hewan?',
      options: ['Kloroplas', 'Lisosom', 'RE Halus', 'Nukleolus'],
      correctIndex: 1,
      explanation:
        'Lisosom berisi enzim pencerna asam yang tugasnya mengurai sisa makanan, bakteri asing, atau organel tua yang sudah tidak terpakai agar bahan bakunya bisa didaur ulang.',
    },
    {
      id: 'q-5',
      type: 'short',
      question:
        'Dengan kata-katamu sendiri, jelaskan kenapa sel otot kaki pelari maraton biasanya punya jauh lebih banyak mitokondria dibanding sel kulit biasa?',
      sampleAnswer:
        'Karena sel otot kaki butuh energi (ATP) dalam jumlah besar terus-menerus untuk berkontraksi saat berlari, dan mitokondria adalah organel yang memproduksi ATP tersebut.',
      explanation:
        'Prinsip penting di biologi sel adalah "struktur mengikuti fungsi". Semakin aktif suatu sel bekerja (seperti sel otot atau sel jantung), semakin banyak "pembangkit energi" (mitokondria) yang ia perlukan untuk memasok ATP.',
    },
  ],
};

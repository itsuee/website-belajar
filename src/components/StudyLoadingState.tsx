import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

const LOADING_MESSAGES = [
  'Sebentar ya, lagi merangkum materi dari buku referensi biar gampang dibaca...',
  'Lagi nyusun analogi sehari-hari supaya konsepnya langsung kebayang...',
  'Lagi bikin kartu hafalan dan latihan soal yang santai buat kamu...',
];

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function StudyLoadingState({ topic }: { topic: string }) {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
      role="status"
      aria-live="polite"
      className="bg-[#F3EFEA] border border-[#E5DFD5] rounded-xl p-8 sm:p-12 text-center"
    >
      <div className="max-w-md mx-auto space-y-5">
        <div className="space-y-2.5 animate-gentle-breathe">
          <div className="h-2.5 w-32 bg-[#E5DFD5] rounded mx-auto" />
          <div className="h-4 w-64 bg-[#E5DFD5] rounded mx-auto" />
          <div className="h-3 w-48 bg-[#E5DFD5]/80 rounded mx-auto" />
        </div>

        <div className="pt-2">
          <p className="font-serif text-lg sm:text-xl text-[#2C2A29] leading-relaxed">
            {LOADING_MESSAGES[msgIndex]}
          </p>
          {topic && (
            <p className="mt-2 text-xs text-[#6E6A63]">
              Topik: {topic}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

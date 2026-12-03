import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const LOADING_MESSAGES = [
  'Sebentar ya, lagi merangkum materi dari buku referensi biar gampang dibaca...',
  'Lagi nyusun analogi sehari-hari supaya konsepnya langsung kebayang...',
  'Lagi bikin kartu hafalan dan latihan soal yang santai buat kamu...',
];

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function StudyLoadingState({ topic }: { topic: string }) {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 4400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.6, ease: EASE_CALM }}
      role="status"
      aria-live="polite"
      className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-8 sm:p-12 text-center"
    >
      <div className="max-w-md mx-auto space-y-5">
        <div className="space-y-2.5 animate-gentle-breathe">
          <div className="h-2.5 w-32 bg-[#E4CDD3] rounded mx-auto" />
          <div className="h-4 w-64 bg-[#E4CDD3] rounded mx-auto" />
          <div className="h-3 w-48 bg-[#E4CDD3]/80 rounded mx-auto" />
        </div>

        <div className="pt-2 min-h-[64px]">
          <AnimatePresence mode="wait">
            <motion.p
              key={msgIndex}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.55, ease: EASE_CALM }}
              className="font-serif text-lg sm:text-xl text-[#2E2327] leading-relaxed"
            >
              {LOADING_MESSAGES[msgIndex]}
            </motion.p>
          </AnimatePresence>
          {topic && (
            <p className="mt-2 text-xs text-[#6E5B61]">
              Topik: {topic}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

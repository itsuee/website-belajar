import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, HelpCircle, RotateCcw } from 'lucide-react';
import type { FlashcardDeckState, FlashcardItem } from '../types/study';
import {
  createFlashcardDeckState,
  getFlashcardProgressPercent,
  markFlashcardDoubtful,
  markFlashcardMastered,
} from '../utils/studyLogic';

interface FlashcardsTabProps {
  cards: FlashcardItem[];
  lessonKey: string;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function FlashcardsTab({ cards, lessonKey }: FlashcardsTabProps) {
  const [deck, setDeck] = useState<FlashcardDeckState>(() =>
    createFlashcardDeckState(cards)
  );
  const [isFlipped, setIsFlipped] = useState(false);
  const [turnCounter, setTurnCounter] = useState(0);

  useEffect(() => {
    setDeck(createFlashcardDeckState(cards));
    setIsFlipped(false);
    setTurnCounter(0);
  }, [cards, lessonKey]);

  const currentCard = deck.queue[0] ?? null;
  const progressPercent = getFlashcardProgressPercent(deck);
  const totalCount = deck.allCards.length;
  const masteredCount = deck.masteredIds.length;

  const handleDoubtful = () => {
    setIsFlipped(false);
    setDeck((prev) => markFlashcardDoubtful(prev));
    setTurnCounter((c) => c + 1);
  };

  const handleMastered = () => {
    setIsFlipped(false);
    setDeck((prev) => markFlashcardMastered(prev));
    setTurnCounter((c) => c + 1);
  };

  const handleRestart = () => {
    setIsFlipped(false);
    setDeck(createFlashcardDeckState(cards));
    setTurnCounter((c) => c + 1);
  };

  if (totalCount === 0) {
    return (
      <p className="text-sm text-[#6E6A63] py-8 text-center">
        Belum ada kartu hafalan untuk topik ini.
      </p>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Progress Header & Thin Sage Progress Bar */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs sm:text-sm text-[#6E6A63]">
          <span>
            Sudah paham{' '}
            <strong className="font-semibold text-[#2C2A29] tabular-nums">
              {masteredCount} dari {totalCount}
            </strong>{' '}
            kartu
          </span>
          <span className="tabular-nums">
            Sisa antrean: {deck.queue.length} kartu
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progres kartu hafalan yang sudah dipahami"
          className="h-1.5 w-full bg-[#E5DFD5] rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-[#4A6B5D] transition-[width] duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Active Card or Completion Card */}
      {currentCard ? (
        <div className="space-y-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentCard.id}-${turnCounter}`}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
              className="perspective-1000"
            >
              <button
                type="button"
                onClick={() => setIsFlipped((prev) => !prev)}
                aria-pressed={isFlipped}
                aria-label={
                  isFlipped
                    ? 'Kartu menampilkan jawaban. Klik untuk melihat pertanyaan.'
                    : 'Kartu menampilkan pertanyaan. Klik untuk membalik dan melihat jawaban.'
                }
                className="relative w-full min-h-[260px] sm:min-h-[290px] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6B5D] rounded-xl preserve-3d flip-transition"
                style={{
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                {/* Front Face (Question) */}
                <div className="absolute inset-0 backface-hidden bg-[#F3EFEA] border border-[#E5DFD5] rounded-xl p-6 sm:p-9 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs text-[#6E6A63]">
                    <span>Pertanyaan · Ketuk kartu untuk membalik</span>
                    <span className="tabular-nums">
                      Kartu #{deck.allCards.findIndex((c) => c.id === currentCard.id) + 1}
                    </span>
                  </div>

                  <p className="font-serif text-xl sm:text-2xl text-[#2C2A29] leading-snug text-center my-auto px-2">
                    {currentCard.front}
                  </p>

                  <div className="text-center text-xs text-[#6E6A63] min-h-[18px]">
                    {currentCard.hint ? `Petunjuk: ${currentCard.hint}` : ''}
                  </div>
                </div>

                {/* Back Face (Answer) */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#FAF8F5] border border-[#4A6B5D]/45 rounded-xl p-6 sm:p-9 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs text-[#4A6B5D] font-medium">
                    <span>Jawaban · Ketuk lagi untuk balik</span>
                    <span className="tabular-nums">
                      Kartu #{deck.allCards.findIndex((c) => c.id === currentCard.id) + 1}
                    </span>
                  </div>

                  <p className="text-base sm:text-lg text-[#2C2A29] leading-relaxed text-center my-auto px-2">
                    {currentCard.back}
                  </p>

                  <div className="text-center text-xs text-[#6E6A63]">
                    Apakah kamu sudah merasa paham dengan konsep ini?
                  </div>
                </div>
              </button>
            </motion.div>
          </AnimatePresence>

          {/* Active Recall Actions */}
          <div className="grid grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={handleDoubtful}
              className="inline-flex items-center justify-center gap-2 bg-[#FAF8F5] hover:bg-[#F3EFEA] border border-[#E5DFD5] text-[#C86D51] text-sm font-medium px-4 py-3.5 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
              <span>Masih Ragu</span>
            </button>

            <button
              type="button"
              onClick={handleMastered}
              className="inline-flex items-center justify-center gap-2 bg-[#4A6B5D] hover:bg-[#3F5C50] text-[#FAF8F5] text-sm font-medium px-4 py-3.5 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Sudah Paham</span>
            </button>
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
          className="bg-[#F3EFEA] border border-[#E5DFD5] rounded-xl p-8 text-center space-y-4"
        >
          <h3 className="font-serif text-2xl font-medium text-[#2C2A29]">
            Semua kartu sudah kamu selesaikan!
          </h3>
          <p className="text-sm text-[#6E6A63] max-w-md mx-auto leading-relaxed">
            Kerja bagus. Kalau masih ada bagian yang terasa mengganjal, kamu
            bisa mengulang dek kartu ini kapan saja atau lanjut ke latihan soal.
          </p>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3F5C50] text-[#FAF8F5] text-sm font-medium px-5 py-2.5 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Ulangi Semua Kartu</span>
          </button>
        </motion.div>
      )}
    </div>
  );
}

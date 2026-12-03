import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Clock,
  Mail,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { PomodoroPhase, UserStudyProfile } from '../types/study';
import {
  calculateDaysUntilExam,
  FOCUS_DURATION_SECONDS,
  formatExamCountdown,
  formatTimerClock,
  getNextPomodoroPhase,
  REST_DURATION_SECONDS,
} from '../utils/studyLogic';
import { playGentleChime } from '../utils/chime';

interface HeaderBarProps {
  profile: UserStudyProfile;
  onEditProfile: () => void;
  onOpenNoteModal: () => void;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function HeaderBar({
  profile,
  onEditProfile,
  onOpenNoteModal,
}: HeaderBarProps) {
  const daysLeft = calculateDaysUntilExam(profile.examDate);
  const countdownText = formatExamCountdown(daysLeft, profile.examDate);

  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_DURATION_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [reminder, setReminder] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunning) return;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const next = getNextPomodoroPhase(phase);
          playGentleChime();
          setPhase(next.phase);
          setReminder(next.reminderText);
          setIsRunning(false);
          return next.seconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [isRunning, phase]);

  const handleToggleRun = () => {
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(
      phase === 'focus' ? FOCUS_DURATION_SECONDS : REST_DURATION_SECONDS
    );
  };

  const handleSwitchPhase = (targetPhase: PomodoroPhase) => {
    setIsRunning(false);
    setPhase(targetPhase);
    setSecondsLeft(
      targetPhase === 'focus' ? FOCUS_DURATION_SECONDS : REST_DURATION_SECONDS
    );
  };

  return (
    <header className="border-b border-[#E5DFD5] bg-[#FAF8F5]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Warm Greeting & Countdown */}
          <div className="min-w-0">
            <h1 className="font-serif text-xl sm:text-2xl font-medium text-[#2C2A29] leading-snug">
              Semangat belajarnya hari ini, {profile.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-[#6E6A63]">
              <span
                className={
                  daysLeft !== null && daysLeft <= 3 && daysLeft >= 0
                    ? 'text-[#C86D51] font-medium tabular-nums'
                    : 'text-[#6E6A63] tabular-nums'
                }
              >
                {countdownText}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onEditProfile}
                aria-label="Ubah nama atau tanggal ujian"
                className="inline-flex items-center gap-1 text-[#6E6A63] hover:text-[#2C2A29] underline underline-offset-4 decoration-[#E5DFD5] hover:decoration-[#6E6A63] transition-colors duration-200 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Ubah jadwal</span>
              </button>
            </div>
          </div>

          {/* Right Tools: Gentle Pomodoro + Catatan Kecil */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Minimalist Pomodoro Control */}
            <div
              className="inline-flex items-center gap-2 bg-[#F3EFEA] border border-[#E5DFD5] rounded-lg px-3 py-1.5"
              aria-label="Pengatur waktu belajar Pomodoro"
            >
              <Clock
                className={`w-3.5 h-3.5 ${
                  phase === 'rest' ? 'text-[#4A6B5D]' : 'text-[#C86D51]'
                }`}
                aria-hidden="true"
              />
              <div className="flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => handleSwitchPhase('focus')}
                  className={`px-1.5 py-0.5 rounded transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                    phase === 'focus'
                      ? 'text-[#2C2A29] font-semibold bg-[#FAF8F5] border border-[#E5DFD5]'
                      : 'text-[#6E6A63] hover:text-[#2C2A29]'
                  }`}
                >
                  Fokus
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchPhase('rest')}
                  className={`px-1.5 py-0.5 rounded transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                    phase === 'rest'
                      ? 'text-[#4A6B5D] font-semibold bg-[#FAF8F5] border border-[#E5DFD5]'
                      : 'text-[#6E6A63] hover:text-[#2C2A29]'
                  }`}
                >
                  Istirahat
                </button>
              </div>

              <span
                data-testid="pomodoro-clock"
                className={`font-mono text-xs sm:text-sm font-medium tabular-nums pl-1 ${
                  phase === 'rest' ? 'text-[#4A6B5D]' : 'text-[#2C2A29]'
                }`}
              >
                {formatTimerClock(secondsLeft)}
              </span>

              <button
                type="button"
                onClick={handleToggleRun}
                aria-label={isRunning ? 'Jeda timer belajar' : 'Mulai timer belajar'}
                className="p-1.5 rounded-md text-[#2C2A29] hover:bg-[#FAF8F5] transition-colors duration-200 cursor-pointer"
              >
                {isRunning ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Atur ulang timer belajar"
                className="p-1.5 rounded-md text-[#6E6A63] hover:text-[#2C2A29] hover:bg-[#FAF8F5] transition-colors duration-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Envelope Button: Catatan Kecil */}
            <button
              type="button"
              onClick={onOpenNoteModal}
              className="inline-flex items-center gap-2 bg-[#FAF8F5] hover:bg-[#F3EFEA] border border-[#E5DFD5] text-[#2C2A29] text-xs sm:text-sm font-medium px-3.5 py-2 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mail className="w-4 h-4 text-[#C86D51]" aria-hidden="true" />
              <span>Catatan Kecil</span>
            </button>
          </div>
        </div>

        {/* Gentle Pomodoro hydration / rest reminder banner */}
        <AnimatePresence initial={false}>
          {reminder && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="overflow-hidden"
            >
              <div className="mt-3 flex items-center justify-between gap-3 bg-[#F3EFEA] border border-[#C86D51]/40 rounded-lg px-4 py-2.5 text-sm text-[#2C2A29]">
                <p className="leading-relaxed">
                  <span className="font-medium text-[#C86D51] mr-1.5">
                    Pengingat lembut:
                  </span>
                  {reminder}
                </p>
                <button
                  type="button"
                  onClick={() => setReminder(null)}
                  aria-label="Tutup pengingat istirahat"
                  className="p-1 text-[#6E6A63] hover:text-[#2C2A29] transition-colors duration-200 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { BookOpen, ArrowRight } from 'lucide-react';
import type { UserStudyProfile } from '../types/study';
import { calculateDaysUntilExam } from '../utils/studyLogic';

interface OnboardingCardProps {
  initialProfile?: UserStudyProfile | null;
  onSave: (profile: UserStudyProfile) => void;
  onCancel?: () => void;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function OnboardingCard({
  initialProfile,
  onSave,
  onCancel,
}: OnboardingCardProps) {
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [examDate, setExamDate] = useState(initialProfile?.examDate ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Boleh tulis nama panggilanmu dulu ya.');
      return;
    }
    if (!examDate || calculateDaysUntilExam(examDate) === null) {
      setError('Pilih tanggal ujianmu dulu supaya hitung mundurnya pas.');
      return;
    }
    setError(null);
    onSave({ name: trimmedName, examDate });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
        className="w-full max-w-lg bg-[#F3EFEA] border border-[#E5DFD5] rounded-xl p-7 sm:p-10"
      >
        <div className="flex items-center gap-2.5 text-xs font-medium tracking-wide text-[#6E6A63] mb-4">
          <BookOpen className="w-4 h-4 text-[#4A6B5D]" aria-hidden="true" />
          <span>Lembar Belajar · Ruang Persiapan Ujian</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#2C2A29] leading-tight text-balance">
          Selamat datang di meja belajarmu yang tenang.
        </h1>

        <p className="mt-3 text-[15px] leading-relaxed text-[#6E6A63]">
          Tidak perlu terburu-buru. Tulis nama panggilanmu dan tanggal ujiannya
          di sini, biar setiap sesi belajar terasa lebih tertata.
        </p>

        <div className="my-7 border-t border-[#E5DFD5]" />

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="study-name"
              className="block text-sm font-medium text-[#2C2A29] mb-2"
            >
              Nama panggilanmu
            </label>
            <input
              id="study-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Misal: Nadia"
              className="w-full bg-[#FAF8F5] border border-[#E5DFD5] rounded-lg px-4 py-3 text-[15px] text-[#2C2A29] placeholder:text-[#6E6A63]/65 focus:outline-none focus:border-[#4A6B5D] transition-colors duration-200"
              autoFocus
            />
          </div>

          <div>
            <label
              htmlFor="study-exam-date"
              className="block text-sm font-medium text-[#2C2A29] mb-2"
            >
              Tanggal ujian terdekat
            </label>
            <input
              id="study-exam-date"
              type="date"
              value={examDate}
              onChange={(e) => {
                setExamDate(e.target.value);
                if (error) setError(null);
              }}
              className="w-full bg-[#FAF8F5] border border-[#E5DFD5] rounded-lg px-4 py-3 text-[15px] text-[#2C2A29] focus:outline-none focus:border-[#4A6B5D] transition-colors duration-200 tabular-nums"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-[#C86D51] bg-[#FAF8F5] border border-[#C86D51]/35 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 bg-[#4A6B5D] hover:bg-[#3F5C50] text-[#FAF8F5] font-medium text-sm px-6 py-3 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
            >
              <span>Mulai Belajar</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center justify-center text-sm font-medium text-[#6E6A63] hover:text-[#2C2A29] px-4 py-3 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
}

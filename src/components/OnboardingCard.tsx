import { useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { BookOpen, ArrowRight } from 'lucide-react';
import type { UserStudyProfile } from '../types/study';
import { calculateDaysUntilExam } from '../utils/studyLogic';

interface OnboardingCardProps {
  initialProfile?: UserStudyProfile | null;
  onSave: (profile: UserStudyProfile) => void;
  onCancel?: () => void;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function OnboardingCard({
  initialProfile,
  onSave,
  onCancel,
}: OnboardingCardProps) {
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [examDate, setExamDate] = useState(initialProfile?.examDate ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const nextNameError = !trimmedName
      ? 'Isi nama panggilanmu dulu supaya sapaannya pas.'
      : null;
    const nextDateError =
      !examDate || calculateDaysUntilExam(examDate) === null
        ? 'Pilih tanggal ujian terdekatmu supaya hitung mundurnya sesuai.'
        : null;

    setNameError(nextNameError);
    setDateError(nextDateError);

    if (nextNameError) {
      nameInputRef.current?.focus();
      return;
    }
    if (nextDateError) {
      dateInputRef.current?.focus();
      return;
    }

    onSave({ name: trimmedName, examDate });
  };

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 8 }}
        transition={{ duration: 0.65, ease: EASE_CALM }}
        className="w-full max-w-lg bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 sm:p-10"
      >
        <div className="flex items-center gap-2.5 text-xs font-medium tracking-wide text-[#6E5B61] mb-4">
          <BookOpen className="w-4 h-4 text-[#B85D74]" aria-hidden="true" />
          <span>Lembar Belajar · Ruang Persiapan Ujian</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#2E2327] leading-tight text-balance">
          Selamat datang di meja belajarmu yang tenang.
        </h1>

        <p className="mt-3 text-[15px] leading-relaxed text-[#6E5B61]">
          Tidak perlu terburu-buru. Tulis nama panggilanmu dan tanggal ujiannya
          di sini, biar setiap sesi belajar terasa lebih tertata.
        </p>

        <div className="my-7 border-t border-[#EAD8DD]" />

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="study-name"
              className="block text-sm font-medium text-[#2E2327] mb-2"
            >
              Nama panggilanmu
            </label>
            <input
              ref={nameInputRef}
              id="study-name"
              type="text"
              autoComplete="name"
              value={name}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? 'study-name-error' : undefined}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
              }}
              placeholder="Misal: Elltanza"
              className={`w-full bg-[#FFFBFB] border rounded-lg px-4 py-3 text-[15px] text-[#2E2327] placeholder:text-[#6E5B61]/65 focus:border-[#B85D74] transition-colors duration-300 ${
                nameError ? 'border-[#C97A7E]' : 'border-[#EAD8DD]'
              }`}
              autoFocus
            />
            {nameError && (
              <p
                id="study-name-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[#A14D63]"
              >
                {nameError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="study-exam-date"
              className="block text-sm font-medium text-[#2E2327] mb-2"
            >
              Tanggal ujian terdekat
            </label>
            <input
              ref={dateInputRef}
              id="study-exam-date"
              type="date"
              value={examDate}
              aria-invalid={Boolean(dateError)}
              aria-describedby={dateError ? 'study-exam-date-error' : undefined}
              onChange={(e) => {
                setExamDate(e.target.value);
                if (dateError) setDateError(null);
              }}
              className={`w-full bg-[#FFFBFB] border rounded-lg px-4 py-3 text-[15px] text-[#2E2327] focus:border-[#B85D74] transition-colors duration-300 tabular-nums ${
                dateError ? 'border-[#C97A7E]' : 'border-[#EAD8DD]'
              }`}
            />
            {dateError && (
              <p
                id="study-exam-date-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-[#A14D63]"
              >
                {dateError}
              </p>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="submit"
              className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#B85D74] hover:bg-[#A14D63] text-[#FDF7F8] font-medium text-sm min-h-[44px] px-6 py-3 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <span>Mulai Belajar</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center text-sm font-medium text-[#6E5B61] hover:text-[#2E2327] min-h-[44px] px-4 py-3 rounded-lg cursor-pointer whitespace-nowrap"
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

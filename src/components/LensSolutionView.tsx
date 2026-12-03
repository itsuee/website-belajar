import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  HelpCircle,
  Lightbulb,
} from 'lucide-react';
import type { LensSolution, LensStep } from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface LensSolutionViewProps {
  solution: LensSolution;
  onPracticeTopic: (topic: string) => void;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function LensSolutionView({
  solution,
  onPracticeTopic,
}: LensSolutionViewProps) {
  const [clarifiedMap, setClarifiedMap] = useState<Record<string, string>>({});
  const [clarifyingId, setClarifyingId] = useState<string | null>(null);
  const [clarifyErrors, setClarifyErrors] = useState<Record<string, string>>({});

  const handleClarifyStep = async (step: LensStep) => {
    setClarifyingId(step.id);
    setClarifyErrors((prev) => {
      const next = { ...prev };
      delete next[step.id];
      return next;
    });

    try {
      const data = await postStudyApi<{ clearerLogic?: string }>(
        '/api/study/lens-clarify',
        {
          recognizedQuestion: solution.recognizedQuestion,
          stepTitle: step.stepTitle,
          currentLogic: clarifiedMap[step.id] ?? step.whyThisStep,
        }
      );

      if (!data.clearerLogic) {
        throw new Error('Belum bisa menyederhanakan logika langkah ini.');
      }

      setClarifiedMap((prev) => ({
        ...prev,
        [step.id]: data.clearerLogic!,
      }));
    } catch (err) {
      setClarifyErrors((prev) => ({
        ...prev,
        [step.id]:
          err instanceof Error
            ? err.message
            : 'Gagal memuat penjelasan tambahan.',
      }));
    } finally {
      setClarifyingId(null);
    }
  };

  return (
    <article className="space-y-7">
      {/* Header + Photo + Recognized Question */}
      <section className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAD8DD]">
          <p className="text-xs font-semibold tracking-wide text-[#B85D74]">
            {solution.subjectTag}
          </p>
          <span className="text-xs text-[#6E5B61]">
            Hasil Lensa Soal
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {solution.imagePreviewUrl && (
            <div className="md:col-span-5 bg-[#FFFBFB] border border-[#EAD8DD] rounded-xl p-2.5">
              <img
                src={solution.imagePreviewUrl}
                alt="Foto soal yang sedang dibahas"
                className="w-full max-h-60 object-contain rounded-lg"
              />
            </div>
          )}

          <div
            className={`${
              solution.imagePreviewUrl ? 'md:col-span-7' : 'md:col-span-12'
            } space-y-3`}
          >
            <p className="text-xs font-medium text-[#6E5B61]">
              Soal yang terbaca dari foto:
            </p>
            <div className="text-[15.5px] sm:text-base leading-relaxed text-[#2E2327] font-medium">
              <MathText text={solution.recognizedQuestion} />
            </div>
          </div>
        </div>

        {/* Final Answer Banner */}
        <div className="bg-[#FFFBFB] border border-[#B85D74]/45 rounded-xl p-5 sm:p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B85D74]">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Jawaban Akhir</span>
          </div>
          <div className="font-serif text-lg sm:text-xl text-[#2E2327] leading-relaxed">
            <MathText text={solution.finalAnswer} />
          </div>
        </div>
      </section>

      {/* Big-Picture Mental Logic BEFORE Formulas */}
      <section className="bg-[#FFFBFB] border border-[#EAD8DD] rounded-xl p-6 sm:p-7 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#B85D74]">
          <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Peta Berpikir: Logika Inti Sebelum Mulai Menghitung</span>
        </div>
        <div className="max-w-prose text-[15px] sm:text-[15.5px] leading-[1.78] text-[#2E2327]">
          <MathText text={solution.bigPictureLogic} />
        </div>
      </section>

      {/* Step-by-step Digestible Reasoning */}
      <section className="space-y-4">
        <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#2E2327]">
          Alur Pengerjaan Pelan-Pelan
        </h3>

        <div className="space-y-4">
          {solution.steps.map((step, index) => {
            const clarified = clarifiedMap[step.id];
            const isClarifying = clarifyingId === step.id;
            const errMsg = clarifyErrors[step.id];

            return (
              <div
                key={step.id || index}
                className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-5 sm:p-6 space-y-3.5"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#B85D74] tabular-nums shrink-0">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <h4 className="font-serif text-lg font-medium text-[#2E2327]">
                    {step.stepTitle}
                  </h4>
                </div>

                {step.formulaOrWork && step.formulaOrWork.trim().length > 0 && (
                  <div className="bg-[#FFFBFB] border border-[#EAD8DD] rounded-lg px-4 py-3 text-[15px] text-[#2E2327] overflow-x-auto">
                    <MathText text={step.formulaOrWork} />
                  </div>
                )}

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#6E5B61]">
                    Kenapa langkah ini dilakukan?
                  </p>
                  <div className="text-[14.5px] sm:text-[15px] leading-[1.75] text-[#2E2327]">
                    <MathText text={step.whyThisStep} />
                  </div>
                </div>

                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleClarifyStep(step)}
                    disabled={isClarifying}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B85D74] hover:text-[#A14D63] underline underline-offset-4 decoration-[#B85D74]/40 transition-colors duration-250 cursor-pointer disabled:opacity-60"
                  >
                    <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isClarifying
                        ? 'Menyusun penjelasan yang lebih pelan...'
                        : 'Masih bingung? Jelaskan logika bagian ini lebih pelan'}
                    </span>
                  </button>
                </div>

                {errMsg && (
                  <p role="alert" className="text-xs text-[#A14D63]">
                    {errMsg}
                  </p>
                )}

                <AnimatePresence initial={false}>
                  {clarified && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.52, ease: EASE_CALM }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 border-t border-[#EAD8DD] text-sm leading-relaxed text-[#2E2327]">
                        <p className="text-xs font-semibold text-[#B85D74] mb-1">
                          Penjelasan versi lebih pelan:
                        </p>
                        <MathText text={clarified} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Analogy & Common Exam Pitfall */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-[#FFFBFB] border border-[#EAD8DD] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B85D74]">
            <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Biar Nempel di Ingatan (Analogi)</span>
          </div>
          <div className="text-[14.5px] leading-relaxed text-[#2E2327]">
            <MathText text={solution.everydayAnalogy} />
          </div>
        </section>

        <section className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A14D63]">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Hati-hati Jebakan Soal Ini</span>
          </div>
          <div className="text-[14.5px] leading-relaxed text-[#2E2327]">
            <MathText text={solution.commonMistake} />
          </div>
        </section>
      </div>

      {/* Follow-up CTA to turn scanned problem into full study deck */}
      {solution.studyTopicSuggestion && (
        <div className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-[#2E2327]">
              Mau sekalian latihan soal &amp; kartu hafalan tentang materi ini?
            </p>
            <p className="text-xs text-[#6E5B61]">
              Topik lanjutan: {solution.studyTopicSuggestion}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPracticeTopic(solution.studyTopicSuggestion)}
            className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#B85D74] hover:bg-[#A14D63] text-[#FDF7F8] text-xs sm:text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Pelajari &amp; Latihan Topik Ini</span>
          </button>
        </div>
      )}
    </article>
  );
}

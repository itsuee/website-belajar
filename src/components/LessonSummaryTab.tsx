import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookMarked, Lightbulb, RefreshCw } from 'lucide-react';
import type { StudyPackage } from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface LessonSummaryTabProps {
  studyPackage: StudyPackage;
}

interface ExtraAnalogy {
  analogyTitle: string;
  analogyText: string;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function LessonSummaryTab({ studyPackage }: LessonSummaryTabProps) {
  const [extraAnalogies, setExtraAnalogies] = useState<
    Record<string, ExtraAnalogy>
  >({});
  const [loadingAnalogyId, setLoadingAnalogyId] = useState<string | null>(null);
  const [analogyError, setAnalogyError] = useState<Record<string, string>>({});

  const handleRequestAnalogy = async (
    sectionId: string,
    heading: string,
    paragraphs: string[],
    previousAnalogy?: string
  ) => {
    setLoadingAnalogyId(sectionId);
    setAnalogyError((prev) => {
      const next = { ...prev };
      delete next[sectionId];
      return next;
    });

    try {
      const data = await postStudyApi<Partial<ExtraAnalogy>>(
        '/api/study/analogy',
        {
          topic: studyPackage.title || studyPackage.topic,
          sectionHeading: heading,
          sectionSummary: paragraphs.join(' ').slice(0, 800),
          previousAnalogy:
            extraAnalogies[sectionId]?.analogyText ?? previousAnalogy,
        }
      );
      if (!data.analogyText) {
        throw new Error('Maaf, belum bisa membuat contoh baru saat ini.');
      }
      setExtraAnalogies((prev) => ({
        ...prev,
        [sectionId]: {
          analogyTitle: data.analogyTitle || 'Contoh Sehari-hari Lainnya',
          analogyText: data.analogyText!,
        },
      }));
    } catch (err) {
      setAnalogyError((prev) => ({
        ...prev,
        [sectionId]:
          err instanceof Error
            ? err.message
            : 'Gagal memuat contoh sehari-hari.',
      }));
    } finally {
      setLoadingAnalogyId(null);
    }
  };

  return (
    <article className="space-y-8">
      {/* Editorial Article Header */}
      <header className="pb-6 border-b border-[#EAD8DD]">
        <p className="text-xs font-medium tracking-wide text-[#6E5B61]">
          {studyPackage.subjectContext}
          {studyPackage.focus ? ` · Fokus: ${studyPackage.focus}` : ''}
        </p>
        <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#2E2327] leading-tight text-balance">
          {studyPackage.title}
        </h2>
        <p className="mt-3 max-w-prose text-[15px] sm:text-base leading-relaxed text-[#6E5B61]">
          {studyPackage.introWarm}
        </p>
      </header>

      {/* Lesson Sections */}
      <div className="space-y-9">
        {studyPackage.sections.map((section) => {
          const extra = extraAnalogies[section.id];
          const isFetching = loadingAnalogyId === section.id;
          const errMsg = analogyError[section.id];

          return (
            <section
              key={section.id}
              className="space-y-4 pb-7 border-b border-[#EAD8DD]/75 last:border-b-0 last:pb-0"
            >
              <h3 className="font-serif text-xl sm:text-[22px] font-medium text-[#2E2327] leading-snug">
                {section.heading}
              </h3>

              <div className="max-w-prose space-y-3 text-[15px] sm:text-[15.5px] leading-[1.75] text-[#2E2327]">
                {section.paragraphs.map((para, idx) => (
                  <p key={idx}>
                    <MathText text={para} />
                  </p>
                ))}
              </div>

              {/* Everyday Analogy Box (Clean Hairline Frame, Zero Thick Left Bar) */}
              {section.analogy && (
                <div className="max-w-prose bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#B85D74]">
                    <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Analogi Sehari-hari</span>
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-[#2E2327]">
                    <MathText text={section.analogy} />
                  </p>
                </div>
              )}

              {section.keyTakeaway && (
                <p className="max-w-prose text-sm text-[#6E5B61]">
                  <span className="font-semibold text-[#2E2327]">
                    Intinya:{' '}
                  </span>
                  <MathText text={section.keyTakeaway} />
                </p>
              )}

              {/* Action: Beri Contoh Sehari-hari */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleRequestAnalogy(
                      section.id,
                      section.heading,
                      section.paragraphs,
                      section.analogy
                    )
                  }
                  disabled={isFetching}
                  className="btn-editorial inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-[#B85D74] hover:text-[#A14D63] bg-[#FFFBFB] hover:bg-[#F8ECEF] border border-[#EAD8DD] min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {isFetching
                      ? 'Mencari contoh lain...'
                      : 'Beri Contoh Sehari-hari'}
                  </span>
                </button>
              </div>

              {errMsg && (
                <p role="alert" className="text-xs text-[#A14D63]">
                  {errMsg}
                </p>
              )}

              <AnimatePresence initial={false}>
                {extra && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.52, ease: EASE_CALM }}
                    className="overflow-hidden max-w-prose"
                  >
                    <div className="bg-[#FFFBFB] border border-[#B85D74]/35 rounded-xl p-6 space-y-1.5">
                      <p className="text-xs font-semibold text-[#B85D74]">
                        {extra.analogyTitle}
                      </p>
                      <p className="text-[14.5px] leading-relaxed text-[#2E2327]">
                        <MathText text={extra.analogyText} />
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      {/* Poin Penting yang Sering Keluar di Ujian Callout Box */}
      {studyPackage.examKeyPoints.length > 0 && (
        <aside
          aria-labelledby="exam-key-points-title"
          className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 sm:p-7"
        >
          <div className="flex items-center gap-2.5 mb-3.5">
            <BookMarked
              className="w-4 h-4 text-[#B85D74]"
              aria-hidden="true"
            />
            <h3
              id="exam-key-points-title"
              className="font-serif text-lg sm:text-xl font-medium text-[#2E2327]"
            >
              Poin Penting yang Sering Keluar di Ujian
            </h3>
          </div>
          <ul className="space-y-2.5 text-[14.5px] leading-relaxed text-[#2E2327]">
            {studyPackage.examKeyPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="font-mono text-xs text-[#B85D74] font-semibold mt-1 tabular-nums shrink-0"
                >
                  {String(index + 1).padStart(2, '0')}.
                </span>
                <span>
                  <MathText text={point} />
                </span>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </article>
  );
}

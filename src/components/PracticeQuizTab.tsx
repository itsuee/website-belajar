import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, HelpCircle, MessageCircle, Send } from 'lucide-react';
import type { QuizQuestion } from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface PracticeQuizTabProps {
  topic: string;
  questions: QuizQuestion[];
  lessonKey: string;
}

interface ShortFeedback {
  userAnswer: string;
  isUnderstandingStrong: boolean;
  supportiveFeedback: string;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function PracticeQuizTab({
  topic,
  questions,
  lessonKey,
}: PracticeQuizTabProps) {
  const [mcqSelections, setMcqSelections] = useState<Record<string, number>>(
    {}
  );
  const [shortDrafts, setShortDrafts] = useState<Record<string, string>>({});
  const [shortFeedbacks, setShortFeedbacks] = useState<
    Record<string, ShortFeedback>
  >({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [shortErrors, setShortErrors] = useState<Record<string, string>>({});

  const [simplifiedMap, setSimplifiedMap] = useState<Record<string, string>>(
    {}
  );
  const [simplifyingId, setSimplifyingId] = useState<string | null>(null);
  const [simplifyErrors, setSimplifyErrors] = useState<Record<string, string>>(
    {}
  );

  useEffect(() => {
    setMcqSelections({});
    setShortDrafts({});
    setShortFeedbacks({});
    setSimplifiedMap({});
    setShortErrors({});
    setSimplifyErrors({});
  }, [lessonKey]);

  const handleSelectMcq = (questionId: string, optionIdx: number) => {
    setMcqSelections((prev) => ({
      ...prev,
      [questionId]: optionIdx,
    }));
  };

  const handleSubmitShort = async (q: QuizQuestion) => {
    const draft = (shortDrafts[q.id] ?? '').trim();
    if (!draft) {
      setShortErrors((prev) => ({
        ...prev,
        [q.id]: 'Tulis dulu pendapat singkatmu di kotak jawaban ya.',
      }));
      return;
    }

    setEvaluatingId(q.id);
    setShortErrors((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });

    try {
      const data = await postStudyApi<{
        isUnderstandingStrong?: boolean;
        supportiveFeedback?: string;
      }>('/api/study/evaluate-short', {
        topic,
        question: q.question,
        sampleAnswer: q.sampleAnswer,
        userAnswer: draft,
      });
      if (!data.supportiveFeedback) {
        throw new Error('Belum bisa memeriksa jawabanmu saat ini.');
      }

      setShortFeedbacks((prev) => ({
        ...prev,
        [q.id]: {
          userAnswer: draft,
          isUnderstandingStrong: Boolean(data.isUnderstandingStrong),
          supportiveFeedback: data.supportiveFeedback!,
        },
      }));
    } catch (err) {
      setShortErrors((prev) => ({
        ...prev,
        [q.id]:
          err instanceof Error
            ? err.message
            : 'Gagal memeriksa jawaban singkat.',
      }));
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleSimplify = async (q: QuizQuestion) => {
    setSimplifyingId(q.id);
    setSimplifyErrors((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });

    const correctAnswerText =
      q.type === 'mcq' && q.options && typeof q.correctIndex === 'number'
        ? q.options[q.correctIndex]
        : q.sampleAnswer;

    try {
      const data = await postStudyApi<{ simplifiedExplanation?: string }>(
        '/api/study/simplify',
        {
          topic,
          question: q.question,
          correctAnswer: correctAnswerText,
          previousExplanation: simplifiedMap[q.id] ?? q.explanation,
        }
      );
      if (!data.simplifiedExplanation) {
        throw new Error('Belum bisa menyederhanakan penjelasan saat ini.');
      }
      setSimplifiedMap((prev) => ({
        ...prev,
        [q.id]: data.simplifiedExplanation!,
      }));
    } catch (err) {
      setSimplifyErrors((prev) => ({
        ...prev,
        [q.id]:
          err instanceof Error
            ? err.message
            : 'Gagal membuat penjelasan lebih sederhana.',
      }));
    } finally {
      setSimplifyingId(null);
    }
  };

  const answeredMcqCount = questions.filter(
    (q) => q.type === 'mcq' && mcqSelections[q.id] !== undefined
  ).length;
  const answeredShortCount = questions.filter(
    (q) => q.type === 'short' && shortFeedbacks[q.id] !== undefined
  ).length;
  const totalAnswered = answeredMcqCount + answeredShortCount;

  const correctMcqCount = questions.filter(
    (q) =>
      q.type === 'mcq' &&
      mcqSelections[q.id] !== undefined &&
      mcqSelections[q.id] === q.correctIndex
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAD8DD]">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#2E2327]">
            Latihan Soal Santai
          </h2>
          <p className="text-sm text-[#6E5B61] mt-0.5">
            Tidak apa-apa kalau salah—yang penting tahu alasan di baliknya.
          </p>
        </div>
        <div className="text-xs sm:text-sm text-[#6E5B61] tabular-nums">
          Terjawab: <strong className="text-[#2E2327]">{totalAnswered}</strong>/
          {questions.length}
          {answeredMcqCount > 0 && (
            <span>
              {' '}
              · Pilihan ganda tepat: {correctMcqCount}/{answeredMcqCount}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {questions.map((q, idx) => {
          const selectedOption = mcqSelections[q.id];
          const hasMcqAnswered =
            q.type === 'mcq' && selectedOption !== undefined;
          const isMcqCorrect =
            hasMcqAnswered && selectedOption === q.correctIndex;

          const shortFeedback = shortFeedbacks[q.id];
          const isAnswered =
            q.type === 'mcq' ? hasMcqAnswered : Boolean(shortFeedback);

          const simplified = simplifiedMap[q.id];
          const isSimplifying = simplifyingId === q.id;

          return (
            <section
              key={q.id}
              className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-medium text-[#6E5B61] tabular-nums">
                  Soal {idx + 1} ·{' '}
                  {q.type === 'mcq' ? 'Pilihan Ganda' : 'Konsep Singkat'}
                </span>
              </div>

              <h3 className="text-[15.5px] sm:text-base font-medium text-[#2E2327] leading-relaxed">
                <MathText text={q.question} />
              </h3>

              {/* Multiple Choice Options */}
              {q.type === 'mcq' && q.options && (
                <div className="space-y-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = selectedOption === optIdx;
                    const isCorrectOption = optIdx === q.correctIndex;

                    let optionStyle =
                      'bg-[#FFFBFB] border-[#EAD8DD] text-[#2E2327] hover:border-[#B85D74]/60';
                    if (hasMcqAnswered) {
                      if (isCorrectOption) {
                        optionStyle =
                          'bg-[#4F7365]/12 border-[#4F7365] text-[#2E2327]';
                      } else if (isSelected && !isCorrectOption) {
                        optionStyle =
                          'bg-[#C97A7E]/15 border-[#C97A7E] text-[#2E2327]';
                      } else {
                        optionStyle =
                          'bg-[#FFFBFB]/60 border-[#EAD8DD] text-[#6E5B61]';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectMcq(q.id, optIdx)}
                        className={`btn-editorial w-full text-left flex items-start gap-3 border rounded-lg min-h-[44px] px-4 py-3 text-sm cursor-pointer ${optionStyle}`}
                      >
                        <span className="font-mono text-xs font-semibold mt-0.5 text-[#6E5B61] shrink-0">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="leading-relaxed flex-1">
                          <MathText text={opt} />
                        </span>
                        {hasMcqAnswered && isCorrectOption && (
                          <CheckCircle2
                            className="w-4 h-4 text-[#4F7365] shrink-0 mt-0.5"
                            aria-label="Pilihan tepat"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Short Conceptual Question */}
              {q.type === 'short' && (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={shortDrafts[q.id] ?? ''}
                    onChange={(e) =>
                      setShortDrafts((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    placeholder="Tulis pemahamanmu dengan bahasamu sendiri di sini..."
                    className="w-full bg-[#FFFBFB] border border-[#EAD8DD] rounded-lg px-4 py-3 text-sm text-[#2E2327] placeholder:text-[#6E5B61]/70 focus:border-[#B85D74] transition-colors duration-250"
                  />

                  {shortErrors[q.id] && (
                    <p role="alert" className="text-xs text-[#A14D63]">
                      {shortErrors[q.id]}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleSubmitShort(q)}
                      disabled={evaluatingId === q.id}
                      className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#B85D74] hover:bg-[#A14D63] disabled:opacity-60 text-[#FDF7F8] text-xs sm:text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {evaluatingId === q.id
                          ? 'Lagi menyimak jawabanmu...'
                          : 'Cek Pemahamanku'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Supportive Explanation Accordion */}
              <AnimatePresence initial={false}>
                {isAnswered && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.52, ease: EASE_CALM }}
                    className="overflow-hidden"
                  >
                    <div className="pt-2 space-y-3">
                      <div
                        className={`bg-[#FFFBFB] border rounded-xl p-6 space-y-2.5 ${
                          q.type === 'mcq'
                            ? isMcqCorrect
                              ? 'border-[#4F7365]/45'
                              : 'border-[#C97A7E]/55'
                            : shortFeedback?.isUnderstandingStrong
                            ? 'border-[#4F7365]/45'
                            : 'border-[#C97A7E]/55'
                        }`}
                      >
                        {q.type === 'mcq' ? (
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            {isMcqCorrect ? (
                              <>
                                <CheckCircle2
                                  className="w-4 h-4 text-[#4F7365]"
                                  aria-hidden="true"
                                />
                                <span className="text-[#4F7365]">
                                  Tepat sekali!
                                </span>
                              </>
                            ) : (
                              <>
                                <HelpCircle
                                  className="w-4 h-4 text-[#A14D63]"
                                  aria-hidden="true"
                                />
                                <span className="text-[#A14D63]">
                                  Belum pas, tapi tidak apa-apa—yuk lihat alasannya:
                                </span>
                              </>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <div
                              className={`flex items-center gap-2 text-xs font-semibold ${
                                shortFeedback?.isUnderstandingStrong
                                  ? 'text-[#4F7365]'
                                  : 'text-[#B85D74]'
                              }`}
                            >
                              <MessageCircle
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                              <span>
                                {shortFeedback?.isUnderstandingStrong
                                  ? 'Pemahamanmu sudah mengarah tepat!'
                                  : 'Langkah bagus, yuk kita lengkapi bareng:'}
                              </span>
                            </div>
                            <p className="text-sm text-[#2E2327] leading-relaxed">
                              <MathText text={shortFeedback?.supportiveFeedback ?? ''} />
                            </p>
                          </div>
                        )}

                        <p className="text-sm leading-relaxed text-[#2E2327]">
                          <MathText text={q.explanation} />
                        </p>

                        {q.type === 'short' && q.sampleAnswer && (
                          <p className="text-xs text-[#6E5B61] pt-1">
                            <span className="font-medium text-[#2E2327]">
                              Gambaran jawaban ringkas:{' '}
                            </span>
                            <MathText text={q.sampleAnswer} />
                          </p>
                        )}

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => handleSimplify(q)}
                            disabled={isSimplifying}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B85D74] hover:text-[#A14D63] underline underline-offset-4 decoration-[#B85D74]/40 transition-colors duration-250 cursor-pointer disabled:opacity-60"
                          >
                            <span>
                              {isSimplifying
                                ? 'Menyederhanakan penjelasan...'
                                : 'Jelaskan Lebih Sederhana Lagi'}
                            </span>
                          </button>
                        </div>

                        {simplifyErrors[q.id] && (
                          <p role="alert" className="text-xs text-[#A14D63]">
                            {simplifyErrors[q.id]}
                          </p>
                        )}

                        <AnimatePresence initial={false}>
                          {simplified && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{
                                duration: 0.52,
                                ease: EASE_CALM,
                              }}
                              className="overflow-hidden"
                            >
                              <div className="mt-3 pt-3 border-t border-[#EAD8DD] text-sm text-[#2E2327] leading-relaxed">
                                <p className="text-xs font-semibold text-[#B85D74] mb-1">
                                  Versi paling simpelnya:
                                </p>
                                <p>
                                  <MathText text={simplified} />
                                </p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>
    </div>
  );
}

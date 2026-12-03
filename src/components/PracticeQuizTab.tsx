import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, HelpCircle, MessageCircle, Send } from 'lucide-react';
import type { QuizQuestion } from '../types/study';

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

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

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
      const res = await fetch('/api/study/evaluate-short', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          question: q.question,
          sampleAnswer: q.sampleAnswer,
          userAnswer: draft,
        }),
      });
      const data = (await res.json()) as {
        isUnderstandingStrong?: boolean;
        supportiveFeedback?: string;
        error?: string;
      };
      if (!res.ok || !data.supportiveFeedback) {
        throw new Error(
          data.error || 'Belum bisa memeriksa jawabanmu saat ini.'
        );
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
      const res = await fetch('/api/study/simplify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          question: q.question,
          correctAnswer: correctAnswerText,
          previousExplanation: simplifiedMap[q.id] ?? q.explanation,
        }),
      });
      const data = (await res.json()) as {
        simplifiedExplanation?: string;
        error?: string;
      };
      if (!res.ok || !data.simplifiedExplanation) {
        throw new Error(
          data.error || 'Belum bisa menyederhanakan penjelasan saat ini.'
        );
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
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5DFD5]">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#2C2A29]">
            Latihan Soal Santai
          </h2>
          <p className="text-sm text-[#6E6A63] mt-0.5">
            Tidak apa-apa kalau salah—yang penting tahu alasan di baliknya.
          </p>
        </div>
        <div className="text-xs sm:text-sm text-[#6E6A63] tabular-nums">
          Terjawab: <strong className="text-[#2C2A29]">{totalAnswered}</strong>/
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
              className="bg-[#F3EFEA] border border-[#E5DFD5] rounded-xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
                  Soal {idx + 1} ·{' '}
                  {q.type === 'mcq' ? 'Pilihan Ganda' : 'Konsep Singkat'}
                </span>
              </div>

              <h3 className="text-[15.5px] sm:text-base font-medium text-[#2C2A29] leading-relaxed">
                {q.question}
              </h3>

              {/* Multiple Choice Options */}
              {q.type === 'mcq' && q.options && (
                <div className="space-y-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = selectedOption === optIdx;
                    const isCorrectOption = optIdx === q.correctIndex;

                    let optionStyle =
                      'bg-[#FAF8F5] border-[#E5DFD5] text-[#2C2A29] hover:border-[#4A6B5D]/60';
                    if (hasMcqAnswered) {
                      if (isCorrectOption) {
                        optionStyle =
                          'bg-[#4A6B5D]/12 border-[#4A6B5D] text-[#2C2A29]';
                      } else if (isSelected && !isCorrectOption) {
                        optionStyle =
                          'bg-[#C86D51]/12 border-[#C86D51] text-[#2C2A29]';
                      } else {
                        optionStyle =
                          'bg-[#FAF8F5]/60 border-[#E5DFD5] text-[#6E6A63]';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectMcq(q.id, optIdx)}
                        className={`w-full text-left flex items-start gap-3 border rounded-lg px-4 py-3 text-sm transition-colors duration-200 cursor-pointer ${optionStyle}`}
                      >
                        <span className="font-mono text-xs font-semibold mt-0.5 text-[#6E6A63] shrink-0">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="leading-relaxed flex-1">{opt}</span>
                        {hasMcqAnswered && isCorrectOption && (
                          <CheckCircle2
                            className="w-4 h-4 text-[#4A6B5D] shrink-0 mt-0.5"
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
                    className="w-full bg-[#FAF8F5] border border-[#E5DFD5] rounded-lg px-4 py-3 text-sm text-[#2C2A29] placeholder:text-[#6E6A63]/70 focus:outline-none focus:border-[#4A6B5D] transition-colors duration-200"
                  />

                  {shortErrors[q.id] && (
                    <p role="alert" className="text-xs text-[#C86D51]">
                      {shortErrors[q.id]}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleSubmitShort(q)}
                      disabled={evaluatingId === q.id}
                      className="inline-flex items-center gap-2 bg-[#4A6B5D] hover:bg-[#3F5C50] disabled:opacity-60 text-[#FAF8F5] text-xs sm:text-sm font-medium px-4 py-2.5 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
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
                    transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
                    className="overflow-hidden"
                  >
                    <div className="pt-2 space-y-3">
                      <div
                        className={`bg-[#FAF8F5] border rounded-xl p-4 sm:p-5 space-y-2.5 ${
                          q.type === 'mcq'
                            ? isMcqCorrect
                              ? 'border-[#4A6B5D]/45'
                              : 'border-[#C86D51]/45'
                            : shortFeedback?.isUnderstandingStrong
                            ? 'border-[#4A6B5D]/45'
                            : 'border-[#C86D51]/45'
                        }`}
                      >
                        {q.type === 'mcq' ? (
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            {isMcqCorrect ? (
                              <>
                                <CheckCircle2
                                  className="w-4 h-4 text-[#4A6B5D]"
                                  aria-hidden="true"
                                />
                                <span className="text-[#4A6B5D]">
                                  Tepat sekali!
                                </span>
                              </>
                            ) : (
                              <>
                                <HelpCircle
                                  className="w-4 h-4 text-[#C86D51]"
                                  aria-hidden="true"
                                />
                                <span className="text-[#C86D51]">
                                  Belum pas, tapi tidak apa-apa—yuk lihat alasannya:
                                </span>
                              </>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-xs font-semibold text-[#4A6B5D]">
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
                            <p className="text-sm text-[#2C2A29] leading-relaxed">
                              {shortFeedback?.supportiveFeedback}
                            </p>
                          </div>
                        )}

                        <p className="text-sm leading-relaxed text-[#2C2A29]">
                          {q.explanation}
                        </p>

                        {q.type === 'short' && q.sampleAnswer && (
                          <p className="text-xs text-[#6E6A63] pt-1">
                            <span className="font-medium text-[#2C2A29]">
                              Gambaran jawaban ringkas:{' '}
                            </span>
                            {q.sampleAnswer}
                          </p>
                        )}

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => handleSimplify(q)}
                            disabled={isSimplifying}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6B5D] hover:text-[#3A564A] underline underline-offset-4 decoration-[#4A6B5D]/40 transition-colors duration-200 cursor-pointer disabled:opacity-60"
                          >
                            <span>
                              {isSimplifying
                                ? 'Menyederhanakan penjelasan...'
                                : 'Jelaskan Lebih Sederhana Lagi'}
                            </span>
                          </button>
                        </div>

                        {simplifyErrors[q.id] && (
                          <p role="alert" className="text-xs text-[#C86D51]">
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
                                duration: 0.3,
                                ease: EASE_EDITORIAL,
                              }}
                              className="overflow-hidden"
                            >
                              <div className="mt-2 bg-[#F3EFEA] border border-[#E5DFD5] rounded-lg p-3.5 text-sm text-[#2C2A29] leading-relaxed">
                                <p className="text-xs font-semibold text-[#4A6B5D] mb-1">
                                  Versi paling simpelnya:
                                </p>
                                <p>{simplified}</p>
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

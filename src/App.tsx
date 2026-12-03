import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Layers, Pause, PenTool, Play } from 'lucide-react';
import type {
  InputWorkspaceMode,
  LensImageAttachment,
  LensSolution,
  NoteAttachment,
  StudyPackage,
  StudyTab,
  UserStudyProfile,
} from './types/study';
import {
  DEFAULT_ENCOURAGEMENT_NOTE,
  getDefaultAutostartProfile,
  parseStudyProfile,
} from './utils/studyLogic';
import { postStudyApi } from './utils/apiClient';
import { SAMPLE_STUDY_PACKAGE } from './data/sampleLesson';
import { SAMPLE_LENS_SOLUTION } from './data/sampleLens';
import { AmbientBlushBackdrop } from './components/AmbientBlushBackdrop';
import { OnboardingCard } from './components/OnboardingCard';
import { HeaderBar } from './components/HeaderBar';
import { StudyInputPanel } from './components/StudyInputPanel';
import { StudyLoadingState } from './components/StudyLoadingState';
import { LessonSummaryTab } from './components/LessonSummaryTab';
import { FlashcardsTab } from './components/FlashcardsTab';
import { PracticeQuizTab } from './components/PracticeQuizTab';
import { LensSolutionView } from './components/LensSolutionView';
import { EncouragementModal } from './components/EncouragementModal';

const PROFILE_STORAGE_KEY = 'lembar_belajar_profile_v1';
const NOTE_STORAGE_KEY = 'lembar_belajar_note_v1';
const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export default function App() {
  const [profile, setProfile] = useState<UserStudyProfile | null>(() => {
    const saved = parseStudyProfile(localStorage.getItem(PROFILE_STORAGE_KEY));
    if (saved) return saved;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const autostartProfile = getDefaultAutostartProfile();
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(autostartProfile)
      );
      return autostartProfile;
    }
    return null;
  });

  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [encouragementNote, setEncouragementNote] = useState<string>(() => {
    const savedNote = localStorage.getItem(NOTE_STORAGE_KEY);
    return savedNote && savedNote.trim()
      ? savedNote
      : DEFAULT_ENCOURAGEMENT_NOTE;
  });
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isAmbientPaused, setIsAmbientPaused] = useState(false);

  const [inputMode, setInputMode] = useState<InputWorkspaceMode>('materi');
  const [activeTab, setActiveTab] = useState<StudyTab>('materi');
  const [studyPackage, setStudyPackage] = useState<StudyPackage | null>(null);
  const [lessonKey, setLessonKey] = useState<string>('');
  const [lensSolution, setLensSolution] = useState<LensSolution | null>(null);
  const [lensKey, setLensKey] = useState<string>('');

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMode, setLoadingMode] = useState<'materi' | 'lensa'>('materi');
  const [loadingTopic, setLoadingTopic] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{
    topic: string;
    focus?: string;
    notesText?: string;
    attachment?: NoteAttachment | null;
  } | null>(null);
  const [lastLensPayload, setLastLensPayload] = useState<{
    image: LensImageAttachment;
    extraQuestion?: string;
  } | null>(null);
  const [lastRequestType, setLastRequestType] = useState<'materi' | 'lensa'>('materi');

  useEffect(() => {
    if (profile) {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    }
  }, [profile]);

  const handleSaveProfile = (nextProfile: UserStudyProfile) => {
    setProfile(nextProfile);
    setIsEditingProfile(false);
  };

  const handleSaveNote = (newNote: string) => {
    setEncouragementNote(newNote);
    localStorage.setItem(NOTE_STORAGE_KEY, newNote);
  };

  const handleGenerateStudy = async (payload: {
    topic: string;
    focus?: string;
    notesText?: string;
    attachment?: NoteAttachment | null;
  }) => {
    setInputMode('materi');
    setLastRequestType('materi');
    setLastPayload(payload);
    setIsLoading(true);
    setLoadingMode('materi');
    setApiError(null);
    setLoadingTopic(payload.topic || payload.attachment?.fileName || '');

    try {
      const data = await postStudyApi<StudyPackage>('/api/study/generate', {
        topic: payload.topic,
        focus: payload.focus,
        notesText: payload.notesText,
        fileBase64: payload.attachment?.base64Data,
        fileMimeType: payload.attachment?.mimeType,
        fileName: payload.attachment?.fileName,
      });

      if (!data.title || !Array.isArray(data.sections)) {
        throw new Error(
          'Maaf, materi belum berhasil dirangkum. Coba ulangi sebentar lagi ya.'
        );
      }

      setLensSolution(null);
      setStudyPackage(data);
      setLessonKey(`${data.title}-${Date.now()}`);
      setActiveTab('materi');
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Terjadi gangguan jaringan saat menyiapkan materi.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSolveLens = async (payload: {
    image: LensImageAttachment;
    extraQuestion?: string;
  }) => {
    setLastRequestType('lensa');
    setLastLensPayload(payload);
    setIsLoading(true);
    setLoadingMode('lensa');
    setApiError(null);
    setLoadingTopic(payload.image.fileName);

    try {
      const data = await postStudyApi<LensSolution>('/api/study/lens', {
        imageBase64: payload.image.base64Data,
        imageMimeType: payload.image.mimeType,
        extraQuestion: payload.extraQuestion,
      });

      if (!data.finalAnswer || !Array.isArray(data.steps)) {
        throw new Error(
          'Maaf, soal di foto belum berhasil terbaca. Coba ambil ulang agar lebih jelas ya.'
        );
      }

      setStudyPackage(null);
      setLensSolution({
        ...data,
        imagePreviewUrl: payload.image.previewDataUrl,
      });
      setLensKey(`lens-${Date.now()}`);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Terjadi gangguan jaringan saat membaca foto soal.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSamplePreview = () => {
    setApiError(null);
    setLensSolution(null);
    setStudyPackage(SAMPLE_STUDY_PACKAGE);
    setLessonKey(`sample-${Date.now()}`);
    setActiveTab('materi');
  };

  const handleLoadSampleLens = () => {
    setApiError(null);
    setStudyPackage(null);
    setLensSolution(SAMPLE_LENS_SOLUTION);
    setLensKey(`sample-lens-${Date.now()}`);
  };

  if (!profile || isEditingProfile) {
    return (
      <div data-ambient-paused={isAmbientPaused ? 'true' : 'false'}>
        <AmbientBlushBackdrop />
        <OnboardingCard
          initialProfile={profile}
          onSave={handleSaveProfile}
          onCancel={profile ? () => setIsEditingProfile(false) : undefined}
        />
      </div>
    );
  }

  return (
    <div
      data-ambient-paused={isAmbientPaused ? 'true' : 'false'}
      className="relative min-h-screen bg-[#FDF7F8] text-[#2E2327] flex flex-col"
    >
      <AmbientBlushBackdrop />

      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>

      <div className="relative z-10 flex-1 flex flex-col">
        <HeaderBar
          profile={profile}
          onEditProfile={() => setIsEditingProfile(true)}
          onOpenNoteModal={() => setIsNoteModalOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 focus:outline-none"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE_CALM }}
          >
            <StudyInputPanel
              mode={inputMode}
              onModeChange={setInputMode}
              isLoading={isLoading}
              onGenerate={handleGenerateStudy}
              onSolveLens={handleSolveLens}
              onLoadSamplePreview={handleLoadSamplePreview}
              onLoadSampleLens={handleLoadSampleLens}
              hasActiveLesson={Boolean(studyPackage)}
              hasActiveLens={Boolean(lensSolution)}
            />
          </motion.div>

          {/* Error Banner */}
          <AnimatePresence initial={false}>
            {apiError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.45, ease: EASE_CALM }}
                role="alert"
                className="bg-[#F8ECEF] border border-[#C97A7E]/60 rounded-xl p-6 text-sm text-[#2E2327]"
              >
                <p className="font-medium text-[#A14D63]">
                  Sebentar, ada kendala kecil:
                </p>
                <p className="mt-1 leading-relaxed">{apiError}</p>
                {((lastRequestType === 'materi' && lastPayload) ||
                  (lastRequestType === 'lensa' && lastLensPayload)) &&
                  !isLoading && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => {
                          if (lastRequestType === 'lensa' && lastLensPayload) {
                            void handleSolveLens(lastLensPayload);
                          } else if (lastPayload) {
                            void handleGenerateStudy(lastPayload);
                          }
                        }}
                        className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFBFB] hover:bg-[#FDF7F8] border border-[#EAD8DD] text-xs font-medium text-[#2E2327] min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer"
                      >
                        <span>Coba Lagi</span>
                      </button>
                    </div>
                  )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Loading or Active Study Workspace */}
          <AnimatePresence mode="wait">
            {isLoading ? (
              <StudyLoadingState
                key="loading-state"
                topic={loadingTopic}
                mode={loadingMode}
              />
            ) : lensSolution ? (
              <motion.div
                key={lensKey}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.6, ease: EASE_CALM }}
              >
                <LensSolutionView
                  solution={lensSolution}
                  onPracticeTopic={(suggestedTopic) =>
                    void handleGenerateStudy({ topic: suggestedTopic })
                  }
                />
              </motion.div>
            ) : studyPackage ? (
              <motion.div
                key={lessonKey}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.6, ease: EASE_CALM }}
                className="space-y-6"
              >
                {/* Three-Tab Navigation */}
                <div
                  role="tablist"
                  aria-label="Mode belajar"
                  className="flex items-center gap-1 sm:gap-2 border-b border-[#EAD8DD] overflow-x-auto"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'materi'}
                    onClick={() => setActiveTab('materi')}
                    className={`btn-editorial inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTab === 'materi'
                        ? 'border-[#B85D74] text-[#2E2327]'
                        : 'border-transparent text-[#6E5B61] hover:text-[#2E2327]'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Materi &amp; Ringkasan</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'flashcards'}
                    onClick={() => setActiveTab('flashcards')}
                    className={`btn-editorial inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTab === 'flashcards'
                        ? 'border-[#B85D74] text-[#2E2327]'
                        : 'border-transparent text-[#6E5B61] hover:text-[#2E2327]'
                    }`}
                  >
                    <Layers className="w-4 h-4" aria-hidden="true" />
                    <span>Kartu Hafalan ({studyPackage.flashcards.length})</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'quiz'}
                    onClick={() => setActiveTab('quiz')}
                    className={`btn-editorial inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTab === 'quiz'
                        ? 'border-[#B85D74] text-[#2E2327]'
                        : 'border-transparent text-[#6E5B61] hover:text-[#2E2327]'
                    }`}
                  >
                    <PenTool className="w-4 h-4" aria-hidden="true" />
                    <span>Latihan Soal ({studyPackage.quiz.length})</span>
                  </button>
                </div>

                {/* Tab Panels with Unhurried Crossfade + Settle */}
                <AnimatePresence mode="wait">
                  {activeTab === 'materi' && (
                    <motion.div
                      key="tab-materi"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.52, ease: EASE_CALM }}
                    >
                      <LessonSummaryTab studyPackage={studyPackage} />
                    </motion.div>
                  )}

                  {activeTab === 'flashcards' && (
                    <motion.div
                      key="tab-flashcards"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.52, ease: EASE_CALM }}
                    >
                      <FlashcardsTab
                        cards={studyPackage.flashcards}
                        lessonKey={lessonKey}
                      />
                    </motion.div>
                  )}

                  {activeTab === 'quiz' && (
                    <motion.div
                      key="tab-quiz"
                      role="tabpanel"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.52, ease: EASE_CALM }}
                    >
                      <PracticeQuizTab
                        topic={studyPackage.title || studyPackage.topic}
                        questions={studyPackage.quiz}
                        lessonKey={lessonKey}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              /* Quiet Empty State with Gentle Swaying Rose Bookmark Motif */
              <motion.div
                key="empty-state"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.65, ease: EASE_CALM }}
                className="border border-dashed border-[#EAD8DD] bg-[#FFFBFB]/75 rounded-xl p-8 sm:p-10 text-center space-y-3"
              >
                <div className="flex justify-center pb-1" aria-hidden="true">
                  <svg
                    viewBox="0 0 64 64"
                    className="animate-slow-sway w-11 h-11 text-[#B85D74]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M32 52V24" />
                    <path d="M32 36c-7 0-12-4.5-12-10.5 6 0 11 4.2 12 10.5Z" fill="#F8ECEF" />
                    <path d="M32 31c7 0 12-4.5 12-10.5-6 0-11 4.2-12 10.5Z" fill="#F8ECEF" />
                    <path d="M32 24c-5.5 0-9-4.5-9-9.5 4.2 1.2 7 3.8 9 7.2 2-3.4 4.8-6 9-7.2 0 5-3.5 9.5-9 9.5Z" fill="#F3D9E0" />
                  </svg>
                </div>
                <h3 className="font-serif text-xl text-[#2E2327]">
                  Meja belajarmu siap menemani
                </h3>
                <p className="text-sm text-[#6E5B61] max-w-md mx-auto leading-relaxed">
                  {inputMode === 'lensa'
                    ? 'Ambil foto soal atau tempel tangkapan layar di atas untuk mendapat jawaban lengkap beserta alur logika yang mudah dipahami.'
                    : 'Ketik judul buku atau bab apa pun di atas untuk mulai membaca ringkasan yang gampang dicerna, berlatih kartu hafalan, dan mengerjakan latihan soal.'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-6 pt-2 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsAmbientPaused((prev) => !prev)}
            aria-pressed={isAmbientPaused}
            className="btn-editorial inline-flex items-center gap-1.5 text-xs text-[#6E5B61] hover:text-[#2E2327] min-h-[40px] px-3 py-1.5 rounded-lg cursor-pointer"
          >
            {isAmbientPaused ? (
              <>
                <Play className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
                <span>Nyalakan animasi lembut</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
                <span>Jeda animasi latar</span>
              </>
            )}
          </button>
        </footer>
      </div>

      <EncouragementModal
        isOpen={isNoteModalOpen}
        recipientName={profile.name}
        noteText={encouragementNote}
        onSaveNote={handleSaveNote}
        onClose={() => setIsNoteModalOpen(false)}
      />
    </div>
  );
}

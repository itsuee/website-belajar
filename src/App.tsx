import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Layers, PenTool } from 'lucide-react';
import type {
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
import { SAMPLE_STUDY_PACKAGE } from './data/sampleLesson';
import { OnboardingCard } from './components/OnboardingCard';
import { HeaderBar } from './components/HeaderBar';
import { StudyInputPanel } from './components/StudyInputPanel';
import { StudyLoadingState } from './components/StudyLoadingState';
import { LessonSummaryTab } from './components/LessonSummaryTab';
import { FlashcardsTab } from './components/FlashcardsTab';
import { PracticeQuizTab } from './components/PracticeQuizTab';
import { EncouragementModal } from './components/EncouragementModal';

const PROFILE_STORAGE_KEY = 'lembar_belajar_profile_v1';
const NOTE_STORAGE_KEY = 'lembar_belajar_note_v1';
const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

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

  const [activeTab, setActiveTab] = useState<StudyTab>('materi');
  const [studyPackage, setStudyPackage] = useState<StudyPackage | null>(null);
  const [lessonKey, setLessonKey] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingTopic, setLoadingTopic] = useState('');
  const [apiError, setApiError] = useState<string | null>(null);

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
    setIsLoading(true);
    setApiError(null);
    setLoadingTopic(payload.topic || payload.attachment?.fileName || '');

    try {
      const res = await fetch('/api/study/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: payload.topic,
          focus: payload.focus,
          notesText: payload.notesText,
          fileBase64: payload.attachment?.base64Data,
          fileMimeType: payload.attachment?.mimeType,
          fileName: payload.attachment?.fileName,
        }),
      });

      const data = (await res.json()) as StudyPackage & { error?: string };
      if (!res.ok || !data.title || !Array.isArray(data.sections)) {
        throw new Error(
          data.error ||
            'Maaf, materi belum berhasil dirangkum. Coba ulangi sebentar lagi ya.'
        );
      }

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

  const handleLoadSamplePreview = () => {
    setApiError(null);
    setStudyPackage(SAMPLE_STUDY_PACKAGE);
    setLessonKey(`sample-${Date.now()}`);
    setActiveTab('materi');
  };

  if (!profile || isEditingProfile) {
    return (
      <OnboardingCard
        initialProfile={profile}
        onSave={handleSaveProfile}
        onCancel={profile ? () => setIsEditingProfile(false) : undefined}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2C2A29] flex flex-col">
      <HeaderBar
        profile={profile}
        onEditProfile={() => setIsEditingProfile(true)}
        onOpenNoteModal={() => setIsNoteModalOpen(true)}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <StudyInputPanel
          isLoading={isLoading}
          onGenerate={handleGenerateStudy}
          onLoadSamplePreview={handleLoadSamplePreview}
          hasActiveLesson={Boolean(studyPackage)}
        />

        {/* Error Banner */}
        <AnimatePresence initial={false}>
          {apiError && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
              role="alert"
              className="bg-[#F3EFEA] border border-[#C86D51]/50 rounded-xl p-5 text-sm text-[#2C2A29]"
            >
              <p className="font-medium text-[#C86D51]">
                Sebentar, ada kendala kecil:
              </p>
              <p className="mt-1 leading-relaxed">{apiError}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading or Active Study Workspace */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <StudyLoadingState key="loading-state" topic={loadingTopic} />
          ) : studyPackage ? (
            <motion.div
              key={lessonKey}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
              className="space-y-6"
            >
              {/* Three-Tab Navigation */}
              <div
                role="tablist"
                aria-label="Mode belajar"
                className="flex items-center gap-1 sm:gap-2 border-b border-[#E5DFD5] overflow-x-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'materi'}
                  onClick={() => setActiveTab('materi')}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'materi'
                      ? 'border-[#4A6B5D] text-[#2C2A29]'
                      : 'border-transparent text-[#6E6A63] hover:text-[#2C2A29]'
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
                  className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'flashcards'
                      ? 'border-[#4A6B5D] text-[#2C2A29]'
                      : 'border-transparent text-[#6E6A63] hover:text-[#2C2A29]'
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
                  className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'quiz'
                      ? 'border-[#4A6B5D] text-[#2C2A29]'
                      : 'border-transparent text-[#6E6A63] hover:text-[#2C2A29]'
                  }`}
                >
                  <PenTool className="w-4 h-4" aria-hidden="true" />
                  <span>Latihan Soal ({studyPackage.quiz.length})</span>
                </button>
              </div>

              {/* Tab Panels with Crossfade + 6px Vertical Settle (320ms) */}
              <AnimatePresence mode="wait">
                {activeTab === 'materi' && (
                  <motion.div
                    key="tab-materi"
                    role="tabpanel"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
                  >
                    <LessonSummaryTab studyPackage={studyPackage} />
                  </motion.div>
                )}

                {activeTab === 'flashcards' && (
                  <motion.div
                    key="tab-flashcards"
                    role="tabpanel"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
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
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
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
            /* Quiet Empty State before a topic is chosen */
            <motion.div
              key="empty-state"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
              className="border border-dashed border-[#E5DFD5] rounded-xl p-8 sm:p-10 text-center space-y-3"
            >
              <h3 className="font-serif text-xl text-[#2C2A29]">
                Meja belajarmu siap menemani
              </h3>
              <p className="text-sm text-[#6E6A63] max-w-md mx-auto leading-relaxed">
                Ketik judul buku atau bab apa pun di atas untuk mulai membaca
                ringkasan yang gampang dicerna, berlatih kartu hafalan, dan
                mengerjakan latihan soal.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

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

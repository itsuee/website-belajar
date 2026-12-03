export interface UserStudyProfile {
  name: string;
  examDate: string; // YYYY-MM-DD
}

export interface LessonSection {
  id: string;
  heading: string;
  paragraphs: string[];
  analogy?: string;
  keyTakeaway?: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export type QuizQuestionType = 'mcq' | 'short';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  question: string;
  options?: string[];
  correctIndex?: number;
  sampleAnswer?: string;
  explanation: string;
}

export interface StudyPackage {
  topic: string;
  focus?: string;
  title: string;
  subjectContext: string;
  introWarm: string;
  sections: LessonSection[];
  examKeyPoints: string[];
  flashcards: FlashcardItem[];
  quiz: QuizQuestion[];
}

export interface FlashcardDeckState {
  allCards: FlashcardItem[];
  queue: FlashcardItem[];
  masteredIds: string[];
  reviewedIds: string[];
  requeuedCount: number;
}

export type PomodoroPhase = 'focus' | 'rest';

export type StudyTab = 'materi' | 'flashcards' | 'quiz';

export interface NoteAttachment {
  fileName: string;
  mimeType: string;
  textContent?: string;
  base64Data?: string;
}

export type InputWorkspaceMode = 'materi' | 'lensa';

export interface LensImageAttachment {
  fileName: string;
  mimeType: string;
  base64Data: string;
  previewDataUrl: string;
}

export interface LensStep {
  id: string;
  stepTitle: string;
  formulaOrWork?: string;
  whyThisStep: string;
}

export interface LensSolution {
  subjectTag: string;
  recognizedQuestion: string;
  finalAnswer: string;
  bigPictureLogic: string;
  steps: LensStep[];
  everydayAnalogy: string;
  commonMistake: string;
  studyTopicSuggestion: string;
  imagePreviewUrl?: string;
}

import type {
  FlashcardDeckState,
  FlashcardItem,
  PomodoroPhase,
  UserStudyProfile,
} from '../types/study';

export const FOCUS_DURATION_SECONDS = 25 * 60;
export const REST_DURATION_SECONDS = 5 * 60;

export const DEFAULT_ENCOURAGEMENT_NOTE = `Sayang, jangan terlalu keras sama diri sendiri ya. Kamu sudah berusaha sejauh ini, dan itu saja sudah hebat banget.

Ambil napas sebentar, minum air putih dulu, lalu lanjutkan pelan-pelan satu halaman demi satu halaman. Kamu nggak harus hafal semuanya dalam satu malam—yang penting kamu paham alurnya. Aku selalu bangga sama kamu, semangat ya!`;

/**
 * Computes integer day difference between today (local midnight) and examDateStr (YYYY-MM-DD).
 */
export function calculateDaysUntilExam(
  examDateStr: string,
  referenceDate: Date = new Date()
): number | null {
  if (!examDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(examDateStr)) {
    return null;
  }
  const [year, month, day] = examDateStr.split('-').map(Number);
  const examMidnight = new Date(year, month - 1, day);
  if (
    examMidnight.getFullYear() !== year ||
    examMidnight.getMonth() !== month - 1 ||
    examMidnight.getDate() !== day
  ) {
    return null;
  }
  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = examMidnight.getTime() - refMidnight.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatIndonesianDate(examDateStr: string): string {
  if (!examDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(examDateStr)) {
    return '';
  }
  const [year, month, day] = examDateStr.split('-').map(Number);
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const monthName = months[month - 1];
  if (!monthName) return '';
  return `${day} ${monthName} ${year}`;
}

export function formatExamCountdown(
  days: number | null,
  examDateStr?: string
): string {
  if (days === null) {
    return 'Jadwal ujian belum diatur';
  }
  const dateLabel = examDateStr ? formatIndonesianDate(examDateStr) : '';
  const suffix = dateLabel ? ` · ${dateLabel}` : '';
  if (days === 0) {
    return `Hari ujian hari ini${suffix}`;
  }
  if (days > 0) {
    return `H-${days} menuju ujian${suffix}`;
  }
  return `Ujian ${Math.abs(days)} hari lalu${suffix}`;
}

export function parseStudyProfile(raw: string | null): UserStudyProfile | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<UserStudyProfile>;
    if (
      typeof parsed.name === 'string' &&
      parsed.name.trim().length > 0 &&
      typeof parsed.examDate === 'string' &&
      calculateDaysUntilExam(parsed.examDate) !== null
    ) {
      return {
        name: parsed.name.trim(),
        examDate: parsed.examDate,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getDefaultAutostartProfile(
  referenceDate: Date = new Date()
): UserStudyProfile {
  const target = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 14
  );
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return {
    name: 'Nadia',
    examDate: `${yyyy}-${mm}-${dd}`,
  };
}

export function createFlashcardDeckState(
  cards: FlashcardItem[]
): FlashcardDeckState {
  return {
    allCards: [...cards],
    queue: [...cards],
    masteredIds: [],
    reviewedIds: [],
    requeuedCount: 0,
  };
}

export function markFlashcardMastered(
  state: FlashcardDeckState
): FlashcardDeckState {
  if (state.queue.length === 0) return state;
  const [current, ...rest] = state.queue;
  const masteredIds = state.masteredIds.includes(current.id)
    ? state.masteredIds
    : [...state.masteredIds, current.id];
  const reviewedIds = state.reviewedIds.includes(current.id)
    ? state.reviewedIds
    : [...state.reviewedIds, current.id];

  return {
    ...state,
    queue: rest,
    masteredIds,
    reviewedIds,
  };
}

export function markFlashcardDoubtful(
  state: FlashcardDeckState
): FlashcardDeckState {
  if (state.queue.length === 0) return state;
  const [current, ...rest] = state.queue;
  // Re-insert 2 cards ahead (or at the end if queue is shorter) so she gets a quick breather before seeing it again
  const insertAt = Math.min(2, rest.length);
  const nextQueue = [
    ...rest.slice(0, insertAt),
    current,
    ...rest.slice(insertAt),
  ];
  const reviewedIds = state.reviewedIds.includes(current.id)
    ? state.reviewedIds
    : [...state.reviewedIds, current.id];

  return {
    ...state,
    queue: nextQueue,
    reviewedIds,
    requeuedCount: state.requeuedCount + 1,
  };
}

export function getFlashcardProgressPercent(state: FlashcardDeckState): number {
  if (state.allCards.length === 0) return 0;
  return Math.round((state.masteredIds.length / state.allCards.length) * 100);
}

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getNextPomodoroPhase(currentPhase: PomodoroPhase): {
  phase: PomodoroPhase;
  seconds: number;
  reminderText: string;
} {
  if (currentPhase === 'focus') {
    return {
      phase: 'rest',
      seconds: REST_DURATION_SECONDS,
      reminderText:
        'Waktunya istirahat 5 menit dulu. Minum air putih dan lemaskan bahu sebentar ya.',
    };
  }
  return {
    phase: 'focus',
    seconds: FOCUS_DURATION_SECONDS,
    reminderText:
      'Istirahat selesai! Yuk fokus pelan-pelan lagi selama 25 menit ke depan.',
  };
}

export function validateAttachmentFile(file: {
  name: string;
  size: number;
  type: string;
}): { ok: boolean; kind?: 'txt' | 'pdf'; error?: string } {
  const lower = file.name.toLowerCase();
  const maxBytes = 8 * 1024 * 1024; // 8 MB
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: 'Ukuran file maksimal 8 MB supaya proses merangkumnya tetap cepat ya.',
    };
  }
  if (lower.endsWith('.txt') || file.type === 'text/plain') {
    return { ok: true, kind: 'txt' };
  }
  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    return { ok: true, kind: 'pdf' };
  }
  return {
    ok: false,
    error: 'Saat ini hanya mendukung file catatan .txt atau .pdf ya.',
  };
}

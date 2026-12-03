import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDaysUntilExam,
  createFlashcardDeckState,
  FOCUS_DURATION_SECONDS,
  formatExamCountdown,
  formatTimerClock,
  getDefaultAutostartProfile,
  getFlashcardProgressPercent,
  getNextPomodoroPhase,
  markFlashcardDoubtful,
  markFlashcardMastered,
  parseStudyProfile,
  REST_DURATION_SECONDS,
  validateAttachmentFile,
} from './studyLogic';

test('calculateDaysUntilExam calculates exact days and handles invalid dates', () => {
  const today = new Date(2026, 11, 3, 18, 45); // Dec 3, 2026
  assert.equal(calculateDaysUntilExam('2026-12-03', today), 0);
  assert.equal(calculateDaysUntilExam('2026-12-17', today), 14);
  assert.equal(calculateDaysUntilExam('2026-12-01', today), -2);
  assert.equal(calculateDaysUntilExam('invalid-date', today), null);
  assert.equal(calculateDaysUntilExam('2026-02-30', today), null);
});

test('formatExamCountdown produces natural Indonesian copy', () => {
  assert.equal(
    formatExamCountdown(0, '2026-12-03'),
    'Hari ujian hari ini · 3 Desember 2026'
  );
  assert.equal(
    formatExamCountdown(5, '2026-12-08'),
    'H-5 menuju ujian · 8 Desember 2026'
  );
  assert.equal(formatExamCountdown(null), 'Jadwal ujian belum diatur');
});

test('parseStudyProfile validates localStorage JSON safely', () => {
  assert.deepEqual(
    parseStudyProfile(JSON.stringify({ name: '  Nadia  ', examDate: '2026-12-20' })),
    { name: 'Nadia', examDate: '2026-12-20' }
  );
  assert.equal(parseStudyProfile('{"name":"","examDate":"2026-12-20"}'), null);
  assert.equal(parseStudyProfile('not-json'), null);
  const auto = getDefaultAutostartProfile(new Date(2026, 11, 3));
  assert.equal(auto.name, 'Nadia');
  assert.equal(auto.examDate, '2026-12-17');
});

test('flashcard active recall queue re-queues doubtful cards and tracks mastery', () => {
  const cards = [
    { id: 'c1', front: 'Q1', back: 'A1' },
    { id: 'c2', front: 'Q2', back: 'A2' },
    { id: 'c3', front: 'Q3', back: 'A3' },
  ];
  let deck = createFlashcardDeckState(cards);
  assert.equal(getFlashcardProgressPercent(deck), 0);

  // Mark c1 as doubtful -> moves 2 positions ahead (after c2 and c3)
  deck = markFlashcardDoubtful(deck);
  assert.equal(deck.requeuedCount, 1);
  assert.deepEqual(
    deck.queue.map((c) => c.id),
    ['c2', 'c3', 'c1']
  );
  assert.equal(getFlashcardProgressPercent(deck), 0);

  // Mark c2 mastered
  deck = markFlashcardMastered(deck);
  assert.deepEqual(deck.masteredIds, ['c2']);
  assert.equal(getFlashcardProgressPercent(deck), 33);

  // Mark c3 and c1 mastered
  deck = markFlashcardMastered(deck);
  deck = markFlashcardMastered(deck);
  assert.equal(deck.queue.length, 0);
  assert.equal(getFlashcardProgressPercent(deck), 100);
});

test('Pomodoro timer clock and phase transitions work cleanly', () => {
  assert.equal(formatTimerClock(1500), '25:00');
  assert.equal(formatTimerClock(65), '01:05');
  assert.equal(formatTimerClock(-4), '00:00');

  const toRest = getNextPomodoroPhase('focus');
  assert.equal(toRest.phase, 'rest');
  assert.equal(toRest.seconds, REST_DURATION_SECONDS);
  assert.ok(toRest.reminderText.includes('Minum air putih'));

  const toFocus = getNextPomodoroPhase('rest');
  assert.equal(toFocus.phase, 'focus');
  assert.equal(toFocus.seconds, FOCUS_DURATION_SECONDS);
});

test('validateAttachmentFile accepts .txt and .pdf under 8MB and rejects others', () => {
  assert.deepEqual(
    validateAttachmentFile({ name: 'catatan.txt', size: 1200, type: 'text/plain' }),
    { ok: true, kind: 'txt' }
  );
  assert.deepEqual(
    validateAttachmentFile({ name: 'modul.pdf', size: 500000, type: 'application/pdf' }),
    { ok: true, kind: 'pdf' }
  );
  const badExt = validateAttachmentFile({
    name: 'foto.png',
    size: 1000,
    type: 'image/png',
  });
  assert.equal(badExt.ok, false);
  const tooBig = validateAttachmentFile({
    name: 'besar.pdf',
    size: 10 * 1024 * 1024,
    type: 'application/pdf',
  });
  assert.equal(tooBig.ok, false);
});

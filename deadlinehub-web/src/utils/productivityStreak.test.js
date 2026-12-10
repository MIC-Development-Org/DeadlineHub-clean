import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateProductivityStreak } from './productivityStreak.js';

test('returns zero when there is no qualifying activity', () => {
  assert.equal(calculateProductivityStreak([], [], new Date(2025, 0, 1, 12)), 0);
  assert.equal(
    calculateProductivityStreak(
      [{ is_completed: false, completed_at: '2025-01-01' }],
      [{ duration_seconds: 0, completed_at: '2025-01-01' }],
      new Date(2025, 0, 1, 12)
    ),
    0
  );
});

test('counts completed tasks and study sessions as productive activity', () => {
  const today = new Date(2025, 0, 1, 12);
  const task = { is_completed: true, completed_at: '2025-01-01' };
  const session = { duration_seconds: 60, completed_at: '2025-01-01' };

  assert.equal(calculateProductivityStreak([task], [], today), 1);
  assert.equal(calculateProductivityStreak([], [session], today), 1);
  assert.equal(calculateProductivityStreak([task], [session], today), 1);
});

test('counts consecutive activity across month and year boundaries', () => {
  const streak = calculateProductivityStreak(
    [
      { is_completed: true, completed_at: '2024-12-31' },
      { is_completed: true, completed_at: '2025-01-01' },
    ],
    [{ duration_seconds: 60, completed_at: '2024-12-30' }],
    new Date(2025, 0, 1, 12)
  );

  assert.equal(streak, 3);
});

test('keeps yesterday’s streak for today, but resets after a missed day', () => {
  const tasks = [
    { is_completed: true, completed_at: '2024-12-30' },
    { is_completed: true, completed_at: '2024-12-31' },
  ];

  assert.equal(
    calculateProductivityStreak(tasks, [], new Date(2025, 0, 1, 12)),
    2
  );
  assert.equal(
    calculateProductivityStreak(tasks, [], new Date(2025, 0, 2, 12)),
    0
  );
});

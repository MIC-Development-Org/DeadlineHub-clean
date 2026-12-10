function parseActivityDate(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value !== 'string' || value.trim() === '') return null;

  const timestamp = value.trim();
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(timestamp);

  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    const date = new Date(Number(year), Number(month) - 1, Number(day));

    if (
      date.getFullYear() !== Number(year) ||
      date.getMonth() !== Number(month) - 1 ||
      date.getDate() !== Number(day)
    ) {
      return null;
    }

    return date;
  }

  const hasTimezone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(timestamp);
  const date = new Date(hasTimezone ? timestamp : `${timestamp}Z`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function getLocalDateKey(value) {
  const date = parseActivityDate(value);
  if (!date) return null;

  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function calculateProductivityStreak(
  tasks = [],
  studySessions = [],
  today = new Date()
) {
  const todayDate = parseActivityDate(today);
  if (!todayDate) return 0;

  const productiveDates = new Set();

  for (const task of Array.isArray(tasks) ? tasks : []) {
    if (!task?.is_completed || !task.completed_at) continue;

    const dateKey = getLocalDateKey(task.completed_at);
    if (dateKey) productiveDates.add(dateKey);
  }

  for (const session of Array.isArray(studySessions) ? studySessions : []) {
    const duration = Number(
      session?.duration_seconds ?? session?.durationSeconds ?? 0
    );
    const completedAt = session?.completed_at ?? session?.completedAt;

    if (!Number.isFinite(duration) || duration <= 0 || !completedAt) continue;

    const dateKey = getLocalDateKey(completedAt);
    if (dateKey) productiveDates.add(dateKey);
  }

  const cursor = new Date(
    todayDate.getFullYear(),
    todayDate.getMonth(),
    todayDate.getDate()
  );
  const todayKey = getLocalDateKey(cursor);

  if (!productiveDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;

  while (productiveDates.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

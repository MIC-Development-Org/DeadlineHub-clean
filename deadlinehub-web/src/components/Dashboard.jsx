import { useState, useEffect } from 'react';
import ProductivityHeatmap from './ProductivityHeatmap';
import ProductivityStats from './productivitystats';
import DeadlineCalendar from './calendar';
import {
  Clock,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import 'react-calendar/dist/Calendar.css';
import { authFetch } from '../api';

export default function Dashboard({ studySessions = [], user }) {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    if (!user) return;

    authFetch('/api/tasks')
      .then(res => {
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        return res.json();
      })
      .then(data => setTasks(data))
      .catch(err => console.error('Error loading tasks:', err));
  }, [user]);

  const [historicalSessions, setHistoricalSessions] = useState([]);

  useEffect(() => {
    if (!user) return;

    authFetch('/api/study-sessions')
      .then(res => {
        if (!res.ok) throw new Error('Could not load study sessions');
        return res.json();
      })
      .then(data => setHistoricalSessions(data))
      .catch(error => console.error('Study session loading error:', error));
  }, [user]);

  const allStudySessions = [
    ...historicalSessions,
    ...studySessions.filter(session =>
      !historicalSessions.some(saved => saved.id === session.id)
    )
  ];

  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const completionByDate = {};

  tasks.forEach(task => {
    if (task.is_completed && task.completed_at) {
      const date = new Date(task.completed_at);

      const dateKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
      ].join('-');

      completionByDate[dateKey] = (completionByDate[dateKey] || 0) + 1;
    }
  });
  const totalHours = tasks.reduce(
    (sum, task) => sum + (task.estimated_hours || 0), 0
  );

  const completedTasks = tasks.filter(task => task.is_completed).length;

  const totalStudySeconds = studySessions.reduce(
    (sum, session) => sum + (session.duration_seconds || session.durationSeconds || 0), 0
  );

  const totalStudyHours = (totalStudySeconds / 3600).toFixed(1);

  const currentMonthSessions = studySessions.filter(session => {
    const date = new Date(session.completed_at || session.completedAt);
    const now = new Date();
    return date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();
  });

  const monthStudySeconds = currentMonthSessions.reduce(
    (sum, session) => sum + (session.duration_seconds || session.durationSeconds || 0), 0
  );

  const formatDuration = seconds => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;

  const dailyStudy = {};

  allStudySessions.forEach(session => {
    const date = new Date(session.completed_at || session.completedAt);

    if (date.getFullYear() === year && date.getMonth() === month) {
      const day = date.getDate();
      dailyStudy[day] = (dailyStudy[day] || 0) +
        (session.duration_seconds || session.durationSeconds || 0);
    }
  });

  const changeMonth = (amount) => {
    setCalendarMonth(new Date(year, month + amount, 1));
  };

  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const completionByDate = {};

  tasks.forEach(task => {
    if (task.is_completed && task.completed_at) {
      const date = new Date(task.completed_at);

      const dateKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
      ].join('-');

      completionByDate[dateKey] = (completionByDate[dateKey] || 0) + 1;
    }
  });
  const totalHours = tasks.reduce(
    (sum, task) => sum + (task.estimated_hours || 0), 0
  );

  const completedTasks = tasks.filter(task => task.is_completed).length;

  const totalStudySeconds = studySessions.reduce(
    (sum, session) => sum + (session.duration_seconds || session.durationSeconds || 0), 0
  );

  const totalStudyHours = (totalStudySeconds / 3600).toFixed(1);

  const currentMonthSessions = studySessions.filter(session => {
    const date = new Date(session.completed_at || session.completedAt);
    const now = new Date();
    return date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();
  });

  const monthStudySeconds = currentMonthSessions.reduce(
    (sum, session) => sum + (session.duration_seconds || session.durationSeconds || 0), 0
  );

  const formatDuration = seconds => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;

  const dailyStudy = {};

  allStudySessions.forEach(session => {
    const date = new Date(session.completed_at || session.completedAt);

    if (date.getFullYear() === year && date.getMonth() === month) {
      const day = date.getDate();
      dailyStudy[day] = (dailyStudy[day] || 0) +
        (session.duration_seconds || session.durationSeconds || 0);
    }
  });

  const changeMonth = (amount) => {
    setCalendarMonth(new Date(year, month + amount, 1));
  };
  return (
    <div className="mx-auto w-full max-w-[86rem] px-4 py-8 sm:px-7 lg:px-10 lg:py-12">
      <header className="mb-10 border-b border-line-strong pb-7 sm:mb-12 sm:pb-9">
        <h1 className="font-display text-4xl leading-none tracking-[-0.03em] text-ink-primary sm:text-5xl">
          Dashboard
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary">
          Review task progress, study time, and the dates shaping your semester.
        </p>
      </header>

      <section aria-label="Task overview" className="mb-12">
        <dl className="grid divide-y divide-line-subtle border-y border-line-strong sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="py-5 sm:px-5 sm:first:pl-0">
            <dt className="text-sm font-medium text-ink-secondary">Total tasks</dt>
            <dd className="dh-data mt-2 text-3xl text-ink-primary sm:text-4xl">
              {tasks.length}
            </dd>
          </div>
          <div className="py-5 sm:px-5">
            <dt className="text-sm font-medium text-ink-secondary">Completed</dt>
            <dd className="dh-data mt-2 text-3xl text-status-success sm:text-4xl">
              {completedTasks}
            </dd>
          </div>
          <div className="py-5 sm:px-5 sm:last:pr-0">
            <dt className="text-sm font-medium text-ink-secondary">Est. work hours</dt>
            <dd className="dh-data mt-2 text-3xl text-accent-text sm:text-4xl">
              {totalHours}h
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="study-statistics-heading" className="mb-12">
        <div className="mb-5">
          <h2
            id="study-statistics-heading"
            className="font-display text-3xl tracking-[-0.025em] text-ink-primary"
          >
            Study statistics
          </h2>
        </div>

        <dl className="grid divide-y divide-line-subtle border-y border-line-strong md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="py-5 md:px-5 md:first:pl-0">
            <dt className="flex items-center gap-2 text-sm text-ink-secondary">
              <Clock aria-hidden="true" className="h-4 w-4 text-accent-text" />
              Total study time
            </dt>
            <dd className="dh-data mt-3 text-2xl text-accent-text sm:text-3xl">
              {formatDuration(totalStudySeconds)}
            </dd>
          </div>
          <div className="py-5 md:px-5">
            <dt className="flex items-center gap-2 text-sm text-ink-secondary">
              <BookOpen aria-hidden="true" className="h-4 w-4 text-palette-cobalt" />
              Sessions completed
            </dt>
            <dd className="dh-data mt-3 text-2xl text-ink-primary sm:text-3xl">
              {studySessions.length}
            </dd>
          </div>
          <div className="py-5 md:px-5 md:last:pr-0">
            <dt className="flex items-center gap-2 text-sm text-ink-secondary">
              <CalendarDays aria-hidden="true" className="h-4 w-4 text-status-success" />
              Study time this month
            </dt>
            <dd className="dh-data mt-3 text-2xl text-status-success sm:text-3xl">
              {formatDuration(monthStudySeconds)}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="monthly-study-heading" className="mb-12">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="monthly-study-heading"
              className="font-display text-3xl tracking-[-0.025em] text-ink-primary"
            >
              Monthly study activity
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Daily focus time for the selected month.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
              className="dh-icon-button border border-line-subtle"
            >
              <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            </button>
            <span className="dh-data min-w-36 text-center text-xs text-ink-primary sm:text-sm">
              {calendarMonth.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric'
              })}
            </span>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              disabled={year === new Date().getFullYear() &&
                month === new Date().getMonth()}
              aria-label="Next month"
              className="dh-icon-button border border-line-subtle"
            >
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="grid grid-cols-7 gap-1 border-y border-line-strong py-2 text-center sm:gap-2">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div
              key={day}
              className="py-2 font-mono text-[10px] font-medium uppercase text-ink-secondary sm:text-xs"
            >
              {day}
            </div>
          ))}

          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} aria-hidden="true" />
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
            const seconds = dailyStudy[day] || 0;

            const intensity = seconds === 0
              ? 'bg-[var(--heat-0)]'
              : seconds < 1800
                ? 'bg-[var(--heat-1)]'
                : seconds < 3600
                  ? 'bg-[var(--heat-2)]'
                  : 'bg-[var(--heat-4)]';

            const isMaxIntensity = seconds >= 3600;
            const spokenDate = new Date(year, month, day).toLocaleDateString(
              'en-US',
              { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }
            );

            return (
              <div
                key={day}
                title={`${day}: ${formatDuration(seconds)} studied`}
                role="img"
                aria-label={`${spokenDate}: ${formatDuration(seconds)} studied`}
                className={`flex min-h-12 flex-col items-center justify-center border border-line-subtle/60 ${intensity}`}
              >
                <span className={`font-mono text-xs font-medium tabular-nums sm:text-sm ${isMaxIntensity ? 'text-white dark:text-canvas' : 'text-ink-primary'}`}>
                  {day}
                </span>
                {seconds > 0 && (
                  <span className={`font-mono text-[10px] tabular-nums sm:text-xs ${isMaxIntensity ? 'text-white dark:text-canvas' : 'text-ink-secondary'}`}>
                    {Math.round(seconds / 60)}m
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-secondary">
          Sage intensity shows study time; each date includes a spoken summary.
        </p>
      </section>

      <section aria-labelledby="recent-sessions-heading" className="mb-14">
        <header className="mb-4">
          <h2
            id="recent-sessions-heading"
            className="font-display text-3xl tracking-[-0.025em] text-ink-primary"
          >
            Recent study sessions
          </h2>
        </header>

        {allStudySessions.length === 0 ? (
          <p className="border-y border-line-subtle py-5 text-sm text-ink-secondary">
            No study sessions yet.
          </p>
        ) : (
          <div className="divide-y divide-line-subtle border-y border-line-subtle">
            {[...allStudySessions]
              .sort((a, b) =>
                new Date(b.completed_at || b.completedAt) -
                new Date(a.completed_at || a.completedAt)
              )
              .slice(0, 5)
              .map((session, index) => (
                <div
                  key={session.id || index}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink-primary">
                      {session.session_type || session.type || 'Study Session'}
                    </p>
                    <p className="mt-1 font-mono text-xs text-ink-secondary">
                      {new Date(
                        session.completed_at || session.completedAt
                      ).toLocaleString()}
                    </p>
                  </div>

                  <span className="dh-data shrink-0 text-sm text-accent-text">
                    {formatDuration(
                      session.duration_seconds || session.durationSeconds || 0
                    )}
                  </span>
                </div>
              ))}
          </div>
        )}
      </section>

      <ProductivityStats tasks={tasks} />
      <ProductivityHeatmap completionByDate={completionByDate} />
      <DeadlineCalendar tasks={tasks} />
    </div>
  );
}

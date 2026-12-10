import { useState, useEffect } from 'react';
import ProductivityHeatmap from './ProductivityHeatmap';
import ProductivityStats from './productivitystats';
import DeadlineCalendar from './calendar';
import {
  Clock,
  BookOpen,
  CalendarDays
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

      <ProductivityStats tasks={tasks} studySessions={allStudySessions} />
      <ProductivityHeatmap
        completionByDate={completionByDate}
        studySessions={allStudySessions}
      />
      <DeadlineCalendar tasks={tasks} />
    </div>
  );
}

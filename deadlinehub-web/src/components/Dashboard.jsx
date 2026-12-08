
import { useState, useEffect } from 'react';
import ProductivityHeatmap from './ProductivityHeatmap';
import ProductivityStats from './productivitystats';
import DeadlineCalendar from './Calendar';
import { Clock, BookOpen, CalendarDays } from 'lucide-react';
import { authFetch } from '../api';

export default function Dashboard({ studySessions = [], user }) {
  const [tasks, setTasks] = useState([]);
  const [historicalSessions, setHistoricalSessions] = useState([]);
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  useEffect(() => {
    if (!user) return;

    authFetch('/api/tasks')
      .then(res => {
        if (!res.ok) throw new Error('Could not load tasks');
        return res.json();
      })
      .then(data => setTasks(data))
      .catch(error => console.error('Error loading tasks:', error));
  }, [user]);

  useEffect(() => {
    if (!user) return;

    authFetch('/api/study-sessions')
      .then(res => {
        if (!res.ok) throw new Error('Could not load study sessions');
        return res.json();
      })
      .then(data => setHistoricalSessions(data))
      .catch(error =>
        console.error('Study session loading error:', error)
      );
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

      completionByDate[dateKey] =
        (completionByDate[dateKey] || 0) + 1;
    }
  });

  const totalHours = tasks.reduce(
    (sum, task) => sum + (task.estimated_hours || 0),
    0
  );

  const completedTasks = tasks.filter(
    task => task.is_completed
  ).length;

  const getDuration = session =>
    session.duration_seconds || session.durationSeconds || 0;

  const getCompletedDate = session =>
    session.completed_at || session.completedAt;

  const totalStudySeconds = allStudySessions.reduce(
    (sum, session) => sum + getDuration(session),
    0
  );

  const currentMonthSessions = allStudySessions.filter(session => {
    const date = new Date(getCompletedDate(session));
    const now = new Date();

    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  });

  const monthStudySeconds = currentMonthSessions.reduce(
    (sum, session) => sum + getDuration(session),
    0
  );

  const formatDuration = seconds => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    return hours > 0
      ? `${hours}h ${minutes}m`
      : `${minutes}m`;
  };

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;

  const dailyStudy = {};

  allStudySessions.forEach(session => {
    const date = new Date(getCompletedDate(session));

    if (
      !Number.isNaN(date.getTime()) &&
      date.getFullYear() === year &&
      date.getMonth() === month
    ) {
      const day = date.getDate();

      dailyStudy[day] =
        (dailyStudy[day] || 0) + getDuration(session);
    }
  });

  const changeMonth = amount => {
    setCalendarMonth(new Date(year, month + amount, 1));
  };

  return (
    <div className="w-full max-w-none p-8 lg:p-10">
      <h2 className="mb-6 text-2xl font-bold text-gray-800">
        Dashboard
      </h2>

      {/* Task overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="rounded-lg bg-white p-6 shadow-sm border text-center">
          <h3 className="text-sm font-medium text-gray-500">
            Total Tasks
          </h3>
          <p className="mt-2 text-3xl font-bold text-gray-800">
            {tasks.length}
          </p>
        </div>

        <div className="rounded-lg bg-white p-6 shadow-sm border text-center">
          <h3 className="text-sm font-medium text-gray-500">
            Completed
          </h3>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {completedTasks}
          </p>
        </div>

        <div className="rounded-lg bg-white p-6 shadow-sm border text-center">
          <h3 className="text-sm font-medium text-gray-500">
            Est. Work Hours
          </h3>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {totalHours}h
          </p>
        </div>
      </div>

      {/* Study analytics */}
      <h3 className="text-xl font-bold text-gray-800 mb-4">
        Study Statistics
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="rounded-lg bg-white p-6 shadow-sm border">
          <div className="flex items-center gap-3 text-gray-500">
            <Clock className="w-5 h-5" />
            <span className="text-sm font-medium">
              Total Study Time
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-blue-600">
            {formatDuration(totalStudySeconds)}
          </p>
        </div>

        <div className="rounded-lg bg-white p-6 shadow-sm border">
          <div className="flex items-center gap-3 text-gray-500">
            <BookOpen className="w-5 h-5" />
            <span className="text-sm font-medium">
              Sessions Completed
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-800">
            {allStudySessions.length}
          </p>
        </div>

        <div className="rounded-lg bg-white p-6 shadow-sm border">
          <div className="flex items-center gap-3 text-gray-500">
            <CalendarDays className="w-5 h-5" />
            <span className="text-sm font-medium">
              Study Time This Month
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-green-600">
            {formatDuration(monthStudySeconds)}
          </p>
        </div>
      </div>

      {/* Monthly study activity */}
      <div className="bg-white rounded-xl border shadow-sm p-6 mb-8">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800">
            Monthly Study Activity
          </h3>

          <div className="flex items-center gap-4">
            <button
              onClick={() => changeMonth(-1)}
              className="px-3 py-1 rounded hover:bg-gray-100"
            >
              ‹
            </button>

            <span className="font-medium text-gray-700">
              {calendarMonth.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric'
              })}
            </span>

            <button
              onClick={() => changeMonth(1)}
              disabled={
                year === new Date().getFullYear() &&
                month === new Date().getMonth()
              }
              className="px-3 py-1 rounded hover:bg-gray-100 disabled:opacity-30"
            >
              ›
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div
              key={day}
              className="text-xs font-semibold text-gray-500 py-2"
            >
              {day}
            </div>
          ))}

          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}

          {Array.from(
            { length: daysInMonth },
            (_, i) => i + 1
          ).map(day => {
            const seconds = dailyStudy[day] || 0;

            const intensity = seconds === 0
              ? 'bg-gray-100'
              : seconds < 1800
                ? 'bg-green-200'
                : seconds < 3600
                  ? 'bg-green-400'
                  : 'bg-green-600';

            return (
              <div
                key={day}
                title={`${day}: ${formatDuration(seconds)} studied`}
                className={`rounded-lg min-h-12 flex flex-col items-center justify-center ${intensity}`}
              >
                <span
                  className={`text-sm font-medium ${
                    seconds >= 3600
                      ? 'text-white'
                      : 'text-gray-700'
                  }`}
                >
                  {day}
                </span>

                {seconds > 0 && (
                  <span
                    className={`text-xs ${
                      seconds >= 3600
                        ? 'text-white'
                        : 'text-gray-600'
                    }`}
                  >
                    {Math.round(seconds / 60)}m
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-xs text-gray-500 mt-4">
          Darker green indicates more study time. Hover over a day for details.
        </p>
      </div>

      {/* Recent study sessions */}
      <div className="bg-white rounded-xl border shadow-sm p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-800 mb-5">
          Recent Study Sessions
        </h3>

        {allStudySessions.length === 0 ? (
          <p className="text-gray-500 text-sm">
            No study sessions yet.
          </p>
        ) : (
          <div className="space-y-3">
            {[...allStudySessions]
              .sort((a, b) =>
                new Date(getCompletedDate(b)) -
                new Date(getCompletedDate(a))
              )
              .slice(0, 5)
              .map((session, index) => (
                <div
                  key={session.id || index}
                  className="flex items-center justify-between gap-4 border-b last:border-0 pb-3 last:pb-0"
                >
                  <div>
                    <p className="font-medium text-gray-800">
                      {session.session_type ||
                        session.type ||
                        'Study Session'}
                    </p>

                    <p className="text-xs text-gray-500">
                      {new Date(
                        getCompletedDate(session)
                      ).toLocaleString()}
                    </p>
                  </div>

                  <span className="text-sm font-semibold text-blue-600">
                    {formatDuration(getDuration(session))}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Existing productivity components */}
      <ProductivityStats tasks={tasks} />
      <ProductivityHeatmap completionByDate={completionByDate} />
      <DeadlineCalendar tasks={tasks} />
    </div>
  );
}

import { useMemo, useState } from 'react';

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getStudyDurationSeconds(session) {
  const duration = Number(
    session.duration_seconds ?? session.durationSeconds ?? 0
  );
  return Number.isFinite(duration) && duration > 0 ? duration : 0;
}

function formatStudyDuration(hours) {
  const totalMinutes = Math.round(hours * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (wholeHours === 0) return `${minutes} min`;
  if (minutes === 0) return `${wholeHours} hr`;
  return `${wholeHours} hr ${minutes} min`;
}

export default function ProductivityHeatmap({
  completionByDate = {},
  studySessions = []
}) {
  const [selectedDate, setSelectedDate] = useState(null);
  const [activeDate, setActiveDate] = useState(null);
  const [showTasks, setShowTasks] = useState(true);
  const [showStudy, setShowStudy] = useState(true);

  const dailyData = useMemo(() => {
    const studySecondsByDate = {};

    studySessions.forEach(session => {
      const completedAt = session.completed_at || session.completedAt;
      if (!completedAt) return;

      const date = new Date(completedAt);
      if (!Number.isFinite(date.getTime())) return;

      const dateKey = getDateKey(date);
      studySecondsByDate[dateKey] =
        (studySecondsByDate[dateKey] || 0) + getStudyDurationSeconds(session);
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = [];

    for (let i = 83; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateKey = getDateKey(date);

      days.push({
        dateKey,
        date,
        completed: Number(completionByDate[dateKey]) || 0,
        studyHours: (studySecondsByDate[dateKey] || 0) / 3600
      });
    }

    return days;
  }, [completionByDate, studySessions]);

  const totalCompleted = dailyData.reduce(
    (sum, item) => sum + item.completed,
    0
  );
  const totalStudyHours = dailyData.reduce(
    (sum, item) => sum + item.studyHours,
    0
  );
  const maxCompleted = Math.max(1, ...dailyData.map(item => item.completed));
  const maxStudyHours = Math.max(1, ...dailyData.map(item => item.studyHours));

  const chartWidth = 900;
  const chartHeight = 260;
  const paddingLeft = 45;
  const paddingRight = 45;
  const paddingTop = 25;
  const paddingBottom = 35;
  const graphWidth = chartWidth - paddingLeft - paddingRight;
  const graphHeight = chartHeight - paddingTop - paddingBottom;

  const points = dailyData.map((item, index) => ({
    ...item,
    x: paddingLeft + (index / (dailyData.length - 1)) * graphWidth,
    taskY: paddingTop + graphHeight -
      (item.completed / maxCompleted) * graphHeight,
    studyY: paddingTop + graphHeight -
      (item.studyHours / maxStudyHours) * graphHeight
  }));

  const selectedPoint = points.find(
    point => point.dateKey === selectedDate
  );
  const highlightedPoint = points.find(
    point => point.dateKey === activeDate
  ) || selectedPoint;
  const tooltipWidth = 220;
  const tooltipX = highlightedPoint
    ? Math.max(
      paddingLeft,
      Math.min(
        highlightedPoint.x - tooltipWidth / 2,
        chartWidth - paddingRight - tooltipWidth
      )
    )
    : 0;
  const tooltipY = paddingTop + 8;

  const formatDate = date =>
    date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

  const selectDate = (event, dateKey) => {
    if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    if (event.type === 'keydown') event.preventDefault();
    setSelectedDate(dateKey);
  };

  return (
    <section className="mb-8 border-y border-line-strong py-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-[-0.025em] text-ink-primary">
            Productivity Activity
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Daily task completions and study time over the last 12 weeks.
          </p>
        </div>

        <dl className="flex flex-wrap gap-x-6 gap-y-3">
          <div>
            <dt className="text-xs text-ink-secondary">Tasks completed</dt>
            <dd className="dh-data text-2xl text-status-success">
              {totalCompleted}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-secondary">
              Study hours · 12 weeks
            </dt>
            <dd className="dh-data text-2xl text-palette-cobalt">
              {totalStudyHours.toFixed(1)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-xs text-ink-secondary">Show:</span>
        <button
          type="button"
          aria-pressed={showTasks}
          onClick={() => setShowTasks(visible => !visible)}
          className={`inline-flex items-center gap-2 text-xs ${
            showTasks ? 'text-ink-primary' : 'text-ink-muted'
          } focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text`}
        >
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: 'var(--status-success)' }}
          />
          Tasks completed
        </button>
        <button
          type="button"
          aria-pressed={showStudy}
          onClick={() => setShowStudy(visible => !visible)}
          className={`inline-flex items-center gap-2 text-xs ${
            showStudy ? 'text-ink-primary' : 'text-ink-muted'
          } focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text`}
        >
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: 'var(--palette-cobalt)' }}
          />
          Study hours
        </button>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full min-w-[600px]"
          role="group"
          aria-label="Interactive daily activity line graph. Task counts use the left axis and study hours use the right axis."
          onPointerLeave={() => setActiveDate(null)}
        >
          {showTasks && (
            <text
              x={paddingLeft}
              y={paddingTop - 10}
              fontSize="10"
              fill="var(--status-success)"
            >
              Tasks
            </text>
          )}
          {showStudy && (
            <text
              x={chartWidth - paddingRight}
              y={paddingTop - 10}
              textAnchor="end"
              fontSize="10"
              fill="var(--palette-cobalt)"
            >
              Study hours
            </text>
          )}

          {[0, 1, 2, 3, 4].map(level => {
            const y = paddingTop + (graphHeight / 4) * level;

            return (
              <g key={level}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={chartWidth - paddingRight}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeDasharray="4 4"
                />
                {showTasks && (
                  <text
                    x={paddingLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--text-secondary)"
                  >
                    {Math.round(maxCompleted * (4 - level) / 4)}
                  </text>
                )}
                {showStudy && (
                  <text
                    x={chartWidth - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--text-secondary)"
                  >
                    {(maxStudyHours * (4 - level) / 4).toFixed(1)}
                  </text>
                )}
              </g>
            );
          })}

          {showTasks && (
            <>
              <polyline
                points={points.map(point =>
                  `${point.x},${point.taskY}`
                ).join(' ')}
                fill="none"
                stroke="var(--status-success)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
              {points.map(point => (
                <circle
                  key={`tasks-${point.dateKey}`}
                  cx={point.x}
                  cy={point.taskY}
                  r={selectedDate === point.dateKey ? 5.5 : 3.5}
                  fill="var(--status-success)"
                  stroke="var(--bg-canvas)"
                  strokeWidth="1.5"
                  className="pointer-events-none"
                />
              ))}
            </>
          )}

          {showStudy && (
            <>
              <polyline
                points={points.map(point =>
                  `${point.x},${point.studyY}`
                ).join(' ')}
                fill="none"
                stroke="var(--palette-cobalt)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
              {points.map(point => (
                <circle
                  key={`study-${point.dateKey}`}
                  cx={point.x}
                  cy={point.studyY}
                  r={selectedDate === point.dateKey ? 5.5 : 3.5}
                  fill="var(--palette-cobalt)"
                  stroke="var(--bg-canvas)"
                  strokeWidth="1.5"
                  className="pointer-events-none"
                />
              ))}
            </>
          )}

          {highlightedPoint && (
            <line
              x1={highlightedPoint.x}
              y1={paddingTop}
              x2={highlightedPoint.x}
              y2={paddingTop + graphHeight}
              stroke="var(--text-muted)"
              strokeDasharray="3 4"
              strokeWidth="1.5"
              pointerEvents="none"
            />
          )}

          {points.map((point, index) => {
            const columnLeft = index === 0
              ? paddingLeft
              : (points[index - 1].x + point.x) / 2;
            const columnRight = index === points.length - 1
              ? chartWidth - paddingRight
              : (point.x + points[index + 1].x) / 2;

            return (
            <g
              key={`select-${point.dateKey}`}
              role="button"
              tabIndex="0"
              aria-label={`${formatDate(point.date)}: ${point.completed} tasks completed, ${formatStudyDuration(point.studyHours)} studied`}
              aria-pressed={selectedDate === point.dateKey}
              className="cursor-pointer"
              onPointerEnter={() => setActiveDate(point.dateKey)}
              onPointerMove={() => setActiveDate(point.dateKey)}
              onPointerDown={event => {
                setActiveDate(point.dateKey);
                if (event.pointerType === 'touch') {
                  setSelectedDate(point.dateKey);
                }
              }}
              onClick={event => selectDate(event, point.dateKey)}
              onKeyDown={event => selectDate(event, point.dateKey)}
              onFocus={() => setActiveDate(point.dateKey)}
              onBlur={() => setActiveDate(null)}
            >
              <rect
                x={columnLeft}
                y={paddingTop}
                width={columnRight - columnLeft}
                height={graphHeight}
                fill="transparent"
              />
            </g>
            );
          })}

          {highlightedPoint && (
            <g
              transform={`translate(${tooltipX}, ${tooltipY})`}
              pointerEvents="none"
            >
              <rect
                width={tooltipWidth}
                height="54"
                rx="5"
                fill="var(--bg-elevated)"
                stroke="var(--border-strong)"
              />
              <text
                x="10"
                y="18"
                fontSize="11"
                fontWeight="600"
                fill="var(--text-primary)"
              >
                {formatDate(highlightedPoint.date)}
              </text>
              <text
                x="10"
                y="38"
                fontSize="10"
                fill="var(--text-secondary)"
              >
                {`${highlightedPoint.completed} tasks · ${formatStudyDuration(highlightedPoint.studyHours)} studied`}
              </text>
            </g>
          )}

          <text
            x={paddingLeft}
            y={chartHeight - 8}
            fontSize="11"
            fill="var(--text-secondary)"
          >
            12 weeks ago
          </text>

          <text
            x={chartWidth - paddingRight}
            y={chartHeight - 8}
            fontSize="11"
            textAnchor="end"
            fill="var(--text-secondary)"
          >
            Today
          </text>
        </svg>
      </div>

      <div className="mt-5 border-t border-line-subtle pt-4">
        {selectedPoint ? (
          <>
            <p className="text-sm text-ink-secondary">Selected date</p>
            <p className="font-medium text-ink-primary">
              {formatDate(selectedPoint.date)}
            </p>
            <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
              <div>
                <dt className="text-xs text-ink-secondary">Tasks completed</dt>
                <dd className="dh-data text-xl text-status-success">
                  {selectedPoint.completed}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-secondary">Study duration</dt>
                <dd className="dh-data text-xl text-palette-cobalt">
                  {formatStudyDuration(selectedPoint.studyHours)}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-sm text-ink-secondary">
            Select a date on the graph to see its task and study details.
          </p>
        )}
      </div>
    </section>
  );
}

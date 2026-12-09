
import { useMemo, useState } from 'react';
import './ProductivityHeatmap.css';

export default function ProductivityHeatmap({
  completionByDate = {}
}) {
  const [selectedDate, setSelectedDate] = useState(null);

  const dailyData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days = [];

    for (let i = 83; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');

      const dateKey = `${year}-${month}-${day}`;

      days.push({
        dateKey,
        date,
        completed: completionByDate[dateKey] || 0
      });
    }

    return days;
  }, [completionByDate]);

  const totalCompleted = dailyData.reduce(
    (sum, item) => sum + item.completed,
    0
  );

  const maxCompleted = Math.max(
    1,
    ...dailyData.map(item => item.completed)
  );

  const chartWidth = 900;
  const chartHeight = 260;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 35;

  const graphWidth = chartWidth - paddingLeft - paddingRight;
  const graphHeight = chartHeight - paddingTop - paddingBottom;

  const points = dailyData.map((item, index) => ({
    ...item,
    x: paddingLeft + (index / (dailyData.length - 1)) * graphWidth,
    y: paddingTop + graphHeight -
      (item.completed / maxCompleted) * graphHeight
  }));

  const selectedPoint = points.find(
    point => point.dateKey === selectedDate
  );

  const formatDate = date =>
    date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

  return (
    <section className="heatmap-container" aria-labelledby="heatmap-heading">
      <header className="heatmap-heading">
        <h2 id="heatmap-heading">Productivity activity</h2>
        <p className="heatmap-subtitle">
          Your daily task completion over the last 12 weeks.
        </p>
      </header>

      <div className="heatmap-summary">
        <strong>{totalCompleted}</strong>
        <span>recorded completed tasks</span>
      </div>

      <div
        className="heatmap-scroll"
        role="region"
        aria-label="12-week task completion heatmap. Scroll horizontally to explore."
        tabIndex={0}
      >
        <div className="heatmap-grid">
          <div className="heatmap-days" aria-hidden="true">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="heatmap-weeks">
            {weeks.map((week, weekIndex) => (
              <div className="heatmap-week" key={weekIndex}>
                {week.map((item, dayIndex) => (
                  <div
                    key={dayIndex}
                    className={
                      item
                        ? `heatmap-square ${getLevel(item.completed)}`
                        : 'heatmap-square heatmap-empty'
                    }
                    role={item ? 'img' : undefined}
                    aria-label={
                      item
                        ? `${item.completed} completed ${item.completed === 1 ? 'task' : 'tasks'} on ${item.date.toLocaleDateString('en-IN')}`
                        : undefined
                    }
                    aria-hidden={item ? undefined : 'true'}
                    title={
                      item
                        ? `${item.completed} completed tasks on ${item.date.toLocaleDateString('en-IN')}`
                        : ''
                    }
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        className="heatmap-legend"
        role="group"
        aria-label="Activity intensity scale"
      >
        <span>Less</span>
        {[0, 1, 2, 3, 4].map(level => (
          <div
            key={level}
            className={`heatmap-square level-${level}`}
            aria-hidden="true"
          />

          {points.map(point => (
            <g key={point.dateKey}>
              <circle
                cx={point.x}
                cy={point.y}
                r="11"
                fill="transparent"
                className="cursor-pointer"
                onClick={() => setSelectedDate(point.dateKey)}
              />
              <circle
                cx={point.x}
                cy={point.y}
                r={selectedDate === point.dateKey ? 7 : 3}
                fill={
                  selectedDate === point.dateKey
                    ? '#15803d'
                    : '#16a34a'
                }
                stroke="white"
                strokeWidth="1.5"
                className="pointer-events-none"
              />
            </g>
          ))}

          <text
            x={paddingLeft}
            y={chartHeight - 8}
            fontSize="11"
            fill="#6b7280"
          >
            12 weeks ago
          </text>

          <text
            x={chartWidth - paddingRight}
            y={chartHeight - 8}
            fontSize="11"
            textAnchor="end"
            fill="#6b7280"
          >
            Today
          </text>
        </svg>
      </div>

      <div className="mt-5 rounded-lg bg-gray-50 border p-4">
        {selectedPoint ? (
          <>
            <p className="text-sm text-gray-500">
              Selected date
            </p>
            <p className="font-semibold text-gray-800">
              {formatDate(selectedPoint.date)}
            </p>
            <p className="mt-2 text-2xl font-bold text-green-600">
              {selectedPoint.completed}
            </p>
            <p className="text-sm text-gray-500">
              {selectedPoint.completed === 1
                ? 'Task completed'
                : 'Tasks completed'}
            </p>
          </>
        ) : (
          <p className="text-sm text-gray-500">
            Click a point on the graph to see that day's productivity details.
          </p>
        )}
      </div>
    </section>
  );
}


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
    <section className="bg-white rounded-xl border shadow-sm p-6 mb-8">
      <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Productivity Activity
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Daily task completions over the last 12 weeks.
          </p>
        </div>

        <div className="text-right">
          <p className="text-3xl font-bold text-green-600">
            {totalCompleted}
          </p>
          <p className="text-xs text-gray-500">
            Total completed tasks
          </p>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full min-w-[600px]"
          role="group"
          aria-label="Interactive daily task completion line graph"
        >
          {[0, 1, 2, 3, 4].map(level => {
            const y = paddingTop + (graphHeight / 4) * level;

            return (
              <g key={level}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={chartWidth - paddingRight}
                  y2={y}
                  stroke="#e5e7eb"
                  strokeDasharray="4 4"
                />
                <text
                  x={paddingLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#6b7280"
                >
                  {Math.round(maxCompleted * (4 - level) / 4)}
                </text>
              </g>
            );
          })}

          <polyline
            points={points.map(point =>
              `${point.x},${point.y}`
            ).join(' ')}
            fill="none"
            stroke="#16a34a"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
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

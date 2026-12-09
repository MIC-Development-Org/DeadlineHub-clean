import { useMemo } from 'react';
import './ProductivityHeatmap.css';

export default function ProductivityHeatmap({
  completionByDate = {}
}) {
  const weeks = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Display the last 12 weeks, starting on Sunday.
    const start = new Date(today);
    start.setDate(today.getDate() - 83);
    start.setDate(start.getDate() - start.getDay());

    const result = [];
    const current = new Date(start);

    while (current <= today) {
      const week = [];

      for (let i = 0; i < 7; i++) {
        const date = new Date(current);

        if (date <= today) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          const dateKey = `${year}-${month}-${day}`;

          week.push({
            dateKey,
            completed: completionByDate[dateKey] || 0,
            date: new Date(date)
          });
        } else {
          week.push(null);
        }

        current.setDate(current.getDate() + 1);
      }

      result.push(week);
    }

    return result;
  }, [completionByDate]);

  const getLevel = (count) => {
    if (count === 0) return 'level-0';
    if (count === 1) return 'level-1';
    if (count <= 3) return 'level-2';
    if (count <= 5) return 'level-3';
    return 'level-4';
  };

  const totalCompleted = Object.values(completionByDate)
    .reduce((sum, count) => sum + count, 0);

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
        ))}
        <span>More</span>
      </div>
    </section>
  );
}


import { useState } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import './calendar.css';

export default function DeadlineCalendar({ tasks = [] }) {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  const selectedDateString = formatDate(selectedDate);

  const selectedTasks = tasks.filter(
    (task) => task.due_date === selectedDateString
  );

  const getDateClass = ({ date, view }) => {
    if (view !== 'month') return null;

    const dateString = formatDate(date);

    const dayTasks = tasks.filter(
      (task) => task.due_date === dateString
    );

    if (dayTasks.length === 0) return null;

    if (dayTasks.every((task) => task.is_completed)) {
      return 'calendar-completed';
    }

    const today = formatDate(new Date());

    if (dateString < today) {
      return 'calendar-overdue';
    }

    return 'calendar-upcoming';
  };

  return (
    <section
      className="deadline-calendar-container"
      aria-labelledby="deadline-calendar-heading"
    >
      <header className="calendar-heading">
        <div>
          <h2 id="deadline-calendar-heading">Deadline calendar</h2>
          <p className="calendar-subtitle">
            Keep track of your upcoming deadlines.
          </p>
        </div>

        <div className="calendar-legend" role="group" aria-label="Deadline status">
          <span>
            <i className="calendar-legend-mark overdue" aria-hidden="true" />
            Overdue
          </span>
          <span>
            <i className="calendar-legend-mark upcoming" aria-hidden="true" />
            Upcoming
          </span>
          <span>
            <i className="calendar-legend-mark completed" aria-hidden="true" />
            Completed
          </span>
        </div>
      </header>

      <div className="calendar-layout">
        <div className="calendar-card">
          <Calendar
            onChange={setSelectedDate}
            value={selectedDate}
            tileClassName={getDateClass}
          />
        </div>

        <aside
          className="calendar-tasks"
          aria-label="Tasks for the selected date"
          aria-live="polite"
        >
          <h3>Tasks for this day</h3>

          <p className="selected-date">
            <time dateTime={selectedDateString}>
              {selectedDate.toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}
            </time>
          </p>

          {selectedTasks.length > 0 ? (
            <div className="calendar-task-list">
              {selectedTasks.map((task) => (
                <article className="calendar-task" key={task.id}>
                  <strong>{task.title}</strong>
                  <p>{task.category}</p>
                  <span
                    className={`calendar-task-status ${task.is_completed ? 'completed' : 'pending'}`}
                  >
                    {task.is_completed ? 'Completed' : 'Pending'}
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <p className="no-calendar-tasks">
              No tasks due on this date.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}

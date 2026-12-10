import { useState, useEffect } from 'react';
import {
  ExternalLink,
  CheckCircle,
  Circle,
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Clock,
  ClipboardList,
} from 'lucide-react';
import TaskModal from './TaskModal';
import { authFetch } from '../api';

const categories = ['All', 'Academic', 'Club', 'Personal'];

const categoryStyles = {
  Academic: 'text-cat-academic',
  Club: 'text-cat-club',
  Personal: 'text-cat-personal',
};

const priorityStyles = {
  High: 'text-status-danger',
  Medium: 'text-status-warning',
  Low: 'text-status-success',
};

function getDueDateDetails(dueDate, isCompleted) {
  if (!dueDate) return null;

  const date = new Date(`${dueDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysUntil = Math.round((date - today) / 86400000);
  const formattedDate = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (isCompleted || daysUntil > 7) {
    return { label: `Due ${formattedDate}`, tone: 'default' };
  }

  if (daysUntil < 0) {
    return { label: `Overdue · ${formattedDate}`, tone: 'overdue' };
  }

  if (daysUntil === 0) {
    return { label: 'Due today', tone: 'upcoming' };
  }

  if (daysUntil === 1) {
    return { label: 'Due tomorrow', tone: 'upcoming' };
  }

  return { label: `Due in ${daysUntil} days`, tone: 'upcoming' };
}

export default function TaskList({ user }) {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  // Load this user's tasks from the backend.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    authFetch('/api/tasks')
      .then(res => {
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (!cancelled) setTasks(data);
      })
      .catch(err => console.error('Could not load tasks:', err));

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Toggle completion (optimistic update, rolled back on failure).
  const toggleTaskCompletion = async (taskId) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const next = !task.is_completed;

    const setCompleted = (value) =>
      setTasks(prev =>
        prev.map(t => (t.id === taskId ? { ...t, is_completed: value } : t))
      );

    setCompleted(next);
    try {
      const res = await authFetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_completed: next }),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    } catch (err) {
      console.error(err);
      setCompleted(!next);
      alert('Could not update the task. Please try again.');
    }
  };

  // Request confirmation before deleting an individual task.
  const deleteTask = (taskId) => {
    setConfirmAction({ type: 'single', taskId });
  };

  // Request confirmation before clearing all tasks.
  const clearAllTasks = () => {
    if (tasks.length === 0) return;
    setConfirmAction({ type: 'all' });
  };

  // Perform the confirmed deletion on the backend, then update the UI.
  const handleConfirmDelete = async () => {
    const action = confirmAction;
    setConfirmAction(null);
    if (!action) return;

    try {
      if (action.type === 'single') {
        const res = await authFetch(`/api/tasks/${action.taskId}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        setTasks(prev => prev.filter(t => t.id !== action.taskId));
      } else {
        const res = await authFetch('/api/tasks', {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        setTasks([]);
      }
    } catch (err) {
      console.error(err);
      alert('Could not delete. Please try again.');
    }
  };

  // Open modal for creating a task.
  const openAddModal = () => {
    setTaskToEdit(null);
    setIsModalOpen(true);
  };

  // Open modal for editing a task.
  const openEditModal = (task) => {
    setTaskToEdit(task);
    setIsModalOpen(true);
  };

  // Create or update on the backend. Any id the modal generates
  // locally is ignored for new tasks.
  const handleTaskSaved = async (formTask) => {
    const { id, ...fields } = formTask;
    const isEdit = id !== undefined && tasks.some(t => t.id === id);

    const payload = {
      title: fields.title,
      category: fields.category || 'Academic',
      priority: fields.priority || 'Medium',
      due_date: fields.due_date || null,
      estimated_hours: Number(fields.estimated_hours) || 1,
      submission_link: fields.submission_link || null,
      is_completed: Boolean(fields.is_completed),
    };

    try {
      const res = await authFetch(
        isEdit ? `/api/tasks/${id}` : '/api/tasks',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const saved = await res.json();

      setTasks(prev =>
        isEdit
          ? prev.map(t => (t.id === saved.id ? saved : t))
          : [...prev, saved]
      );
    } catch (err) {
      console.error(err);
      alert('Could not save the task. Please try again.');
    }
  };
  
  // Close modal.
  const closeModal = () => {
    setIsModalOpen(false);
    setTaskToEdit(null);
  };

  // Sort by priority, then earliest due date.
  const priorityOrder = {
    High: 1,
    Medium: 2,
    Low: 3
  };

  const filteredTasks = (
    filter === 'All'
      ? tasks
      : tasks.filter(task => task.category === filter)
  ).slice().sort((a, b) => {
    const priorityDifference =
      (priorityOrder[a.priority] || 4) -
      (priorityOrder[b.priority] || 4);

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    if (!a.due_date) return 1;
    if (!b.due_date) return -1;

    return new Date(a.due_date) - new Date(b.due_date);
  });

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="mb-8 flex flex-col gap-6 border-b border-line-strong pb-7 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="dh-display text-5xl text-ink-primary sm:text-6xl">
            Tasks
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-ink-secondary sm:text-base">
            Keep coursework, club plans and personal deadlines moving forward.
          </p>
        </div>

        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={clearAllTasks}
            disabled={tasks.length === 0}
            className="dh-button dh-button--secondary border-status-danger text-status-danger hover:bg-status-danger-bg"
          >
            Clear All Tasks
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="dh-button dh-button--primary"
          >
            <Plus aria-hidden="true" className="h-5 w-5" />
            Add Task
          </button>
        </div>
      </header>

      <section aria-label="Task categories" className="mb-7">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink-primary">
            Filter by category
          </h2>
          <p className="font-mono text-[11px] text-ink-secondary">
            Sorted by priority, then earliest deadline
          </p>
        </div>
        <div
          role="group"
          aria-label="Filter tasks by category"
          className="flex w-full gap-3 overflow-x-auto border-b border-line-strong sm:w-fit sm:gap-5"
        >
          {categories.map(category => (
            <button
              key={category}
              type="button"
              onClick={() => setFilter(category)}
              aria-pressed={filter === category}
              className={`min-h-11 shrink-0 border-b-2 px-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent-text ${
                filter === category
                  ? 'border-accent text-accent-text'
                  : 'border-transparent text-ink-secondary hover:text-ink-primary'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Tasks">
        {filteredTasks.length > 0 ? (
          <div>
            <div
              aria-hidden="true"
              className="hidden grid-cols-[8.5rem_minmax(0,1fr)_auto] gap-x-6 border-y border-line-subtle py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted lg:grid"
            >
              <span>Deadline</span>
              <span>Task</span>
              <span className="pr-5">Actions</span>
            </div>
            <div className="border-b border-line-subtle">
              {filteredTasks.map(task => {
                const dueDate = getDueDateDetails(
                  task.due_date,
                  task.is_completed
                );
                const dueDateStyles = {
                  overdue: 'text-status-danger',
                  upcoming: 'text-status-warning',
                  default: 'text-ink-secondary',
                };
                const dueDateStyle = task.is_completed
                  ? 'text-ink-muted'
                  : dueDateStyles[dueDate?.tone || 'default'];

                return (
                  <article
                    key={task.id}
                    className="grid gap-x-6 gap-y-3 border-t border-line-subtle py-5 lg:grid-cols-[8.5rem_minmax(0,1fr)_auto] lg:items-start lg:py-6"
                  >
                    <div className="flex items-center justify-between gap-3 lg:row-span-2 lg:block">
                      <span
                        className={`inline-flex items-center gap-2 font-mono text-xs leading-relaxed tabular-nums ${dueDateStyle}`}
                      >
                        <CalendarDays
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0"
                        />
                        {dueDate?.label || 'No deadline'}
                      </span>
                      {task.is_completed && (
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-status-success lg:mt-2 lg:block">
                          Completed
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 items-start gap-3 lg:col-start-2">
                      <button
                        type="button"
                        onClick={() => toggleTaskCompletion(task.id)}
                        aria-pressed={Boolean(task.is_completed)}
                        className="dh-icon-button h-11 min-w-11 w-11 shrink-0 text-ink-muted hover:bg-status-success-bg hover:text-status-success"
                        aria-label={
                          task.is_completed
                            ? `Mark ${task.title} incomplete`
                            : `Mark ${task.title} complete`
                        }
                      >
                        {task.is_completed ? (
                          <CheckCircle
                            aria-hidden="true"
                            className="h-6 w-6 text-status-success"
                          />
                        ) : (
                          <Circle aria-hidden="true" className="h-6 w-6" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 pt-1">
                        <h3
                          className={`break-words text-base font-semibold leading-6 sm:text-lg ${
                            task.is_completed
                              ? 'text-ink-muted line-through'
                              : 'text-ink-primary'
                          }`}
                        >
                          {task.title}
                        </h3>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                          <span
                            className={`inline-flex items-center gap-2 text-xs font-semibold ${categoryStyles[task.category] || 'text-ink-secondary'}`}
                          >
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 bg-current"
                            />
                            {task.category}
                          </span>
                          <span
                            className={`inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.04em] ${priorityStyles[task.priority] || 'text-ink-secondary'}`}
                          >
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-current"
                            />
                            {task.priority} priority
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-14 lg:col-start-2 lg:pl-0">
                      <span className="inline-flex items-center gap-2 font-mono text-xs tabular-nums text-ink-secondary">
                        <Clock
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0"
                        />
                        {task.estimated_hours || 1} hr
                      </span>
                      {task.submission_link && (
                        <a
                          href={task.submission_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-accent-text underline-offset-4 transition hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                          aria-label={`Open submission link for ${task.title}`}
                        >
                          <ExternalLink
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0"
                          />
                          Submission link
                        </a>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-1 border-t border-line-subtle pt-2 lg:col-start-3 lg:row-span-2 lg:border-t-0 lg:pt-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        className="dh-icon-button h-11 min-w-11 w-11 hover:bg-accent-soft hover:text-accent-text"
                        aria-label={`Edit ${task.title}`}
                        title="Edit task"
                      >
                        <Pencil aria-hidden="true" className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="dh-icon-button h-11 min-w-11 w-11 hover:bg-status-danger-bg hover:text-status-danger"
                        aria-label={`Delete ${task.title}`}
                        title="Delete task"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="dh-surface-gradient border-y border-line-strong px-4 py-12 sm:py-16">
            <div className="flex items-start gap-4">
              <ClipboardList
                aria-hidden="true"
                className="mt-1 h-7 w-7 shrink-0 text-accent-text"
              />
              <div>
                <h3 className="dh-display text-3xl text-ink-primary">
                  {tasks.length === 0
                    ? 'No tasks yet'
                    : `No ${filter.toLowerCase()} tasks`}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-6 text-ink-secondary">
                  {tasks.length === 0
                    ? 'Add your next deadline or to-do and keep everything in one place.'
                    : 'Try another category to see more of your tasks.'}
                </p>
                {tasks.length === 0 ? (
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="dh-button dh-button--primary mt-5"
                  >
                    <Plus aria-hidden="true" className="h-5 w-5" />
                    Add your first task
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFilter('All')}
                    className="dh-button dh-button--quiet mt-5"
                  >
                    View all tasks
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {confirmAction && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setConfirmAction(null);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
            className="w-full max-w-md border border-line-strong bg-surface p-6 sm:p-8"
          >
            <Trash2
              aria-hidden="true"
              className="mb-5 h-6 w-6 text-status-danger"
            />

            <h3
              id="delete-dialog-title"
              className="dh-display text-3xl text-ink-primary"
            >
              {confirmAction.type === 'all'
                ? 'Clear All Tasks?'
                : 'Delete Task?'}
            </h3>

            <p
              id="delete-dialog-description"
              className="mt-3 max-w-prose text-sm leading-relaxed text-ink-secondary"
            >
              {confirmAction.type === 'all'
                ? 'Are you sure you want to delete all your tasks? This action cannot be undone.'
                : 'Are you sure you want to delete this task? This action cannot be undone.'}
            </p>

            <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="dh-button dh-button--quiet"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                className="dh-button dh-button--primary bg-status-danger text-accent-fg hover:opacity-90"
              >
                {confirmAction.type === 'all'
                  ? 'Clear All Tasks'
                  : 'Delete Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <TaskModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onTaskSaved={handleTaskSaved}
          taskToEdit={taskToEdit}
        />
      )}
    </div>
  );
}
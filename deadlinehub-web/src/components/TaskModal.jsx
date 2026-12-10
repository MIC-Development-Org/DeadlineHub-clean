import { authFetch } from '../api';
import { useState } from 'react';
import {
  Sparkles,
  X,
  CalendarDays,
  Clock,
  Link as LinkIcon,
  BookOpen,
  Flag
} from 'lucide-react';

const emptyForm = {
  title: '',
  category: 'Academic',
  priority: 'Medium',
  due_date: '',
  estimated_hours: 1,
  submission_link: ''
};

export default function TaskModal({
  isOpen,
  onClose,
  onTaskSaved,
  taskToEdit
}) {
  const [error, setError] = useState(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [formData, setFormData] = useState(() =>
    taskToEdit
      ? {
        title: taskToEdit.title || '',
        category: taskToEdit.category || 'Academic',
        priority: taskToEdit.priority || 'Medium',
        due_date: taskToEdit.due_date || '',
        estimated_hours: taskToEdit.estimated_hours || 1,
        submission_link: taskToEdit.submission_link || ''
      }
      : { ...emptyForm }
  );

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setFormData(previous => ({
      ...previous,
      [field]: value
    }));
  };

  const handleMagicFill = async () => {
    if (!aiPrompt.trim() || isGenerating) return;
    setError(null);

    try {
      setIsGenerating(true);
      const response = await authFetch('/api/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt.trim() }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || 'Could not generate task details.');
      }

      const parsed = await response.json();
      setFormData((previous) => ({
        ...previous,
        title: parsed.title || previous.title,
        category: parsed.category || previous.category,
        priority: parsed.priority || previous.priority,
        due_date: typeof parsed.due_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.due_date)
            ? parsed.due_date
            : previous.due_date,
        estimated_hours: parsed.estimated_hours || previous.estimated_hours,
      }));
    } catch (err) {
      setError({
        field: 'ai',
        message: err.message,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.title.trim()) {
      setError({
        field: 'title',
        message: 'Enter a task title to save this task.',
      });
      return;
    }

    if (Number(formData.estimated_hours) < 1) {
      setError({
        field: 'estimated_hours',
        message: 'Estimated hours must be at least 1.',
      });
      return;
    }

    const savedTask = {
      ...formData,
      title: formData.title.trim(),
      estimated_hours: Number(formData.estimated_hours),
      id: taskToEdit ? taskToEdit.id : Date.now(),
      is_completed: taskToEdit
        ? taskToEdit.is_completed
        : false
    };

    onTaskSaved(savedTask);
    onClose();
  };

  const inputClass = 'dh-field w-full transition focus:ring-2 focus:ring-accent-soft';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-2 sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="flex max-h-[min(92dvh,56rem)] w-full max-w-3xl flex-col overflow-hidden border border-line-strong bg-canvas"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line-strong px-5 py-5 sm:px-8 sm:py-6">
          <div className="min-w-0">
            <h2
              id="task-modal-title"
              className="dh-display text-4xl text-ink-primary sm:text-5xl"
            >
              {taskToEdit ? 'Edit Task' : 'Create a Task'}
            </h2>
            <p className="mt-3 max-w-prose text-sm leading-6 text-ink-secondary">
              {taskToEdit
                ? 'Make changes to your task details.'
                : 'Add the details you need to keep your next deadline in view.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="dh-icon-button h-11 min-w-11 w-11 shrink-0"
            aria-label="Close modal"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 space-y-6 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
            <section className="border-y border-line-subtle py-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
                <Sparkles aria-hidden="true" size={16} className="text-accent-text" />
                Generate with AI
              </p>
              <p className="mb-3 mt-1 text-xs leading-5 text-ink-secondary">
                Describe a task and let AI fill in the details.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  placeholder="e.g. Finish CS201 lab by Friday..."
                  aria-label="Describe a task to generate with AI"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleMagicFill();
                    }
                  }}
                  disabled={isGenerating}
                  className="dh-field min-w-0 flex-1 text-sm"
                />
                <button
                  type="button"
                  onClick={handleMagicFill}
                  disabled={isGenerating || !aiPrompt.trim()}
                  className="dh-button dh-button--secondary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles aria-hidden="true" size={14} />
                  {isGenerating ? 'Filling...' : 'Magic Fill'}
                </button>
              </div>
              {error?.field === 'ai' && (
                <p role="alert" className="mt-2 text-xs text-status-danger">
                  {error.message}
                </p>
              )}
            </section>

            <fieldset className="min-w-0 space-y-5 border-t border-line-subtle pt-5">
              <legend className="pr-3 font-display text-xl font-semibold text-ink-primary">
                Task details
              </legend>
              <div>
                <label
                  htmlFor="task-title"
                  className="dh-field-label"
                >
                  Task title <span className="text-status-danger">*</span>
                </label>
                <input
                  id="task-title"
                  type="text"
                  placeholder="What do you need to get done?"
                  required
                  maxLength={200}
                  autoFocus
                  aria-invalid={error?.field === 'title'}
                  aria-describedby={
                    error?.field === 'title' ? 'task-form-error' : undefined
                  }
                  className={`${inputClass} ${
                    error?.field === 'title'
                      ? 'border-status-danger focus:border-status-danger'
                      : ''
                  }`}
                  value={formData.title}
                  onChange={(e) => updateField('title', e.target.value)}
                />
                {error?.field === 'title' && (
                  <p
                    id="task-form-error"
                    role="alert"
                    className="mt-2 text-sm text-status-danger"
                  >
                    {error.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="task-category"
                    className="dh-field-label flex items-center gap-2"
                  >
                    <BookOpen aria-hidden="true" size={15} className="text-accent-text" />
                    Category
                  </label>
                  <select
                    id="task-category"
                    className={inputClass}
                    value={formData.category}
                    onChange={(e) => updateField('category', e.target.value)}
                  >
                    <option value="Academic">Academic</option>
                    <option value="Club">Club</option>
                    <option value="Personal">Personal</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-priority"
                    className="dh-field-label flex items-center gap-2"
                  >
                    <Flag aria-hidden="true" size={15} className="text-accent-text" />
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    className={inputClass}
                    value={formData.priority}
                    onChange={(e) => updateField('priority', e.target.value)}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
            </fieldset>

            <fieldset className="min-w-0 space-y-5 border-t border-line-subtle pt-5">
              <legend className="pr-3 font-display text-xl font-semibold text-ink-primary">
                Deadline and submission
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="task-due-date"
                    className="dh-field-label flex items-center gap-2"
                  >
                    <CalendarDays aria-hidden="true" size={15} className="text-accent-text" />
                    Due date
                  </label>
                  <input
                    id="task-due-date"
                    type="date"
                    className={`${inputClass} font-mono text-sm tabular-nums`}
                    value={formData.due_date || ''}
                    onChange={(e) => updateField('due_date', e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="task-estimated-hours"
                    className="dh-field-label flex items-center gap-2"
                  >
                    <Clock aria-hidden="true" size={15} className="text-accent-text" />
                    Estimated hours
                  </label>
                  <input
                    id="task-estimated-hours"
                    type="number"
                    min="1"
                    max="1000"
                    required
                    aria-invalid={error?.field === 'estimated_hours'}
                    aria-describedby={
                      error?.field === 'estimated_hours'
                        ? 'task-form-error'
                        : undefined
                    }
                    className={`${inputClass} font-mono tabular-nums ${
                      error?.field === 'estimated_hours'
                        ? 'border-status-danger focus:border-status-danger'
                        : ''
                    }`}
                    value={formData.estimated_hours}
                    onChange={(e) =>
                      updateField('estimated_hours', e.target.value)
                    }
                  />
                  {error?.field === 'estimated_hours' && (
                    <p
                      id="task-form-error"
                      role="alert"
                      className="mt-2 text-sm text-status-danger"
                    >
                      {error.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="task-submission-link"
                  className="dh-field-label flex items-center gap-2"
                >
                  <LinkIcon aria-hidden="true" size={15} className="text-accent-text" />
                  Submission link
                  <span className="font-normal text-ink-muted">(optional)</span>
                </label>
                <input
                  id="task-submission-link"
                  type="url"
                  placeholder="https://..."
                  className={inputClass}
                  value={formData.submission_link || ''}
                  onChange={(e) =>
                    updateField('submission_link', e.target.value)
                  }
                />
              </div>
            </fieldset>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-line-strong bg-canvas px-5 py-4 sm:flex-row sm:justify-end sm:px-8">
            <button
              type="button"
              onClick={onClose}
              className="dh-button dh-button--quiet"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="dh-button dh-button--primary"
            >
              {taskToEdit ? 'Update Task' : 'Save Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

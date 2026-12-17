import { useEffect, useRef, useState } from 'react';
import { CloseInkIcon } from './SpiderIcons';
import { toDateInputValue } from '../utils/date';

const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['pending', 'completed'];

export function TaskDrawer({ isOpen, task, categories, onClose, onSave }) {
  const isEditing = Boolean(task?.id);
  const titleRef = useRef(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'pending',
    category: '',
    due_date: '',
  });
  const [titleError, setTitleError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'medium',
        status: task.status || 'pending',
        category: task.category || '',
        due_date: toDateInputValue(task.due_date),
      });
    } else {
      setForm({
        title: '',
        description: '',
        priority: 'medium',
        status: 'pending',
        category: '',
        due_date: '',
      });
    }
    setTitleError('');
    setTimeout(() => titleRef.current?.focus(), 40);
  }, [isOpen, task]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setTitleError('Task title is required');
      titleRef.current?.focus();
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        status: form.status,
        category: form.category.trim() || null,
        due_date: form.due_date || null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            {isEditing ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close drawer"
          >
            <CloseInkIcon size={15} />
          </button>
        </div>

        <form className="drawer-form" onSubmit={handleSubmit}>
          <div className="drawer-body">
            <div className="field">
              <label className="field-label" htmlFor="task-title">
                Title
              </label>
              <input
                ref={titleRef}
                id="task-title"
                type="text"
                className={`input ${titleError ? 'has-error' : ''}`}
                placeholder="What needs to be done?"
                value={form.title}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, title: e.target.value }));
                  if (titleError) setTitleError('');
                }}
              />
              {titleError && <span className="field-error">{titleError}</span>}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="task-desc">
                Description
              </label>
              <textarea
                id="task-desc"
                className="textarea"
                placeholder="Add notes, links, or context..."
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    handleSubmit(e);
                  }
                }}
              />
            </div>

            <div className="field">
              <span className="field-label">Priority</span>
              <div className="segmented-control" role="radiogroup" aria-label="Priority">
                {PRIORITIES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`segment-btn ${form.priority === p ? 'active' : ''}`}
                    onClick={() => setForm((prev) => ({ ...prev, priority: p }))}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Status</span>
              <div className="segmented-control cols-2" role="radiogroup" aria-label="Status">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`segment-btn ${form.status === s ? 'active' : ''}`}
                    onClick={() => setForm((prev) => ({ ...prev, status: s }))}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="task-category">
                Category / Tag
              </label>
              <input
                id="task-category"
                type="text"
                list="category-suggestions"
                className="input"
                placeholder="e.g. Work, Personal, Design"
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              />
              {categories.length > 0 && (
                <datalist id="category-suggestions">
                  {categories.map(([name]) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              )}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="task-due">
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                className="input"
                value={form.due_date}
                onChange={(e) => setForm((prev) => ({ ...prev, due_date: e.target.value }))}
              />
            </div>
          </div>

          <div className="drawer-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

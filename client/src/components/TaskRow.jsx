import { Calendar, Check, Pencil, Trash2 } from 'lucide-react';
import { formatDueDate, isOverdue } from '../utils/date';

export function TaskRow({ task, onToggle, onEdit, onDelete }) {
  const completed = task.status === 'completed';
  const overdue = isOverdue(task.due_date, task.status);
  const formattedDate = formatDueDate(task.due_date);

  return (
    <div className={`task-row ${completed ? 'completed' : ''}`}>
      <button
        type="button"
        className={`task-checkbox ${completed ? 'checked' : ''}`}
        onClick={() => onToggle(task)}
        aria-label={completed ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`}
      >
        {completed && <Check size={11} strokeWidth={3} />}
      </button>

      <div className="task-body" onClick={() => onEdit(task)}>
        <div className="task-title">{task.title}</div>
        {task.description && <div className="task-desc">{task.description}</div>}

        <div className="task-meta">
          {task.priority && (
            <span className={`priority-badge ${task.priority}`}>
              <span className="priority-dot" />
              {task.priority}
            </span>
          )}

          {task.category && <span className="category-pill">{task.category}</span>}

          {formattedDate && (
            <span className={`due-date ${overdue ? 'overdue' : ''}`}>
              <Calendar size={11} />
              <span>{overdue ? `Overdue · ${formattedDate}` : formattedDate}</span>
            </span>
          )}
        </div>
      </div>

      <div className="task-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(task)}
          aria-label={`Edit "${task.title}"`}
          title="Edit task"
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          className="icon-btn danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete "${task.title}"`}
          title="Delete task"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

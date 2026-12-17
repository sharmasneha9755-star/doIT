import { CheckCircle2, Plus } from 'lucide-react';

export function EmptyState({ hasFilters, onClearFilters, onNewTask }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <CheckCircle2 size={22} />
      </div>
      <h3 className="empty-title">
        {hasFilters ? 'No matching tasks' : 'All clear'}
      </h3>
      <p className="empty-desc">
        {hasFilters
          ? 'Try adjusting your search or active filters to see more tasks.'
          : 'You have no tasks here yet. Create one to get started.'}
      </p>
      {hasFilters ? (
        <button type="button" className="btn-secondary" onClick={onClearFilters}>
          Clear filters
        </button>
      ) : (
        <button type="button" className="btn-primary" onClick={onNewTask}>
          <Plus size={15} />
          <span>New Task</span>
        </button>
      )}
    </div>
  );
}

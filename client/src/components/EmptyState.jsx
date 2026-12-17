import { PlusInkIcon, ResetInkIcon } from './SpiderIcons';

export function EmptyState({ hasFilters, onClearFilters, onNewTask }) {
  return (
    <div className="empty-state">
      <div className="empty-art-frame">
        <img
          src="/assets/theme/spider-sketch.jpg"
          alt="Spider sketch illustration"
          className="empty-art-img"
        />
      </div>
      <h3 className="empty-title">
        {hasFilters ? 'Nothing matches that filter' : 'Radar is completely clear'}
      </h3>
      <p className="empty-desc">
        {hasFilters
          ? 'Try clearing your search or switching filters to bring tasks back.'
          : 'No tasks on the board yet. Drop your next mission and get moving.'}
      </p>
      {hasFilters ? (
        <button type="button" className="btn-secondary" onClick={onClearFilters}>
          <ResetInkIcon size={14} />
          <span>Reset filters</span>
        </button>
      ) : (
        <button type="button" className="btn-primary" onClick={onNewTask}>
          <PlusInkIcon size={15} />
          <span>New Task</span>
        </button>
      )}
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { CloseInkIcon, MenuInkIcon, PlusInkIcon, SearchInkIcon } from './SpiderIcons';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'completed', label: 'Completed' },
];

const PRIORITY_FILTERS = [
  { id: 'all', label: 'Any' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

export function TopBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  onNewTask,
  onOpenSidebar,
}) {
  const searchRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        onSearchChange('');
        searchRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSearchChange]);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <MenuInkIcon size={18} />
        </button>

        <div className="search-box">
          <SearchInkIcon size={14} className="search-icon" />
          <input
            ref={searchRef}
            type="text"
            className="search-input"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search tasks"
          />
          {search ? (
            <button
              type="button"
              className="icon-btn"
              style={{ position: 'absolute', right: 4, width: 24, height: 24 }}
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <CloseInkIcon size={13} />
            </button>
          ) : (
            <span className="search-kbd">/</span>
          )}
        </div>
      </div>

      <div className="topbar-right">
        <div className="filter-group" role="group" aria-label="Status filter">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-pill ${statusFilter === f.id ? 'active' : ''}`}
              onClick={() => onStatusFilterChange(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="filter-group priority-filters" role="group" aria-label="Priority filter">
          {PRIORITY_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-pill ${priorityFilter === f.id ? 'active' : ''}`}
              onClick={() => onPriorityFilterChange(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button type="button" className="btn-primary" onClick={onNewTask}>
          <PlusInkIcon size={15} />
          <span>New Task</span>
        </button>
      </div>
    </header>
  );
}

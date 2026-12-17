import {
  AllTasksIcon,
  CategoryIcon,
  CloseInkIcon,
  CompletedIcon,
  HighPriorityIcon,
  LogoutInkIcon,
  MoonInkIcon,
  SpiderLogoIcon,
  SunInkIcon,
  TodayIcon,
} from './SpiderIcons';
import { useTheme } from '../context/ThemeContext';

const SMART_VIEWS = [
  { id: 'all', label: 'All Tasks', icon: AllTasksIcon },
  { id: 'today', label: 'Today', icon: TodayIcon },
  { id: 'completed', label: 'Completed', icon: CompletedIcon },
  { id: 'high', label: 'High Priority', icon: HighPriorityIcon },
];

function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Sidebar({
  user,
  activeView,
  onSelectView,
  counts,
  categories,
  isOpen,
  onClose,
  onLogout,
}) {
  const { theme, toggleTheme } = useTheme();
  const totalTasks = counts.all ?? 0;
  const completedTasks = counts.completed ?? 0;
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const handleSelect = (view) => {
    onSelectView(view);
    onClose();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Sidebar navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <span className="brand-icon">
              <SpiderLogoIcon size={15} />
            </span>
            <span className="brand-wordmark">doIT</span>
          </div>
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <CloseInkIcon size={15} />
          </button>
        </div>

        <div className="sidebar-zine-card" aria-label="Daily progress">
          <div className="sidebar-zine-banner">
            <img src="/assets/theme/spider-eyes.jpg" alt="" />
            <span className="sidebar-zine-issue">OPS // {progressPct}%</span>
          </div>
          <div className="sidebar-zine-body">
            <div className="sidebar-zine-stats">
              <span>Cleared</span>
              <strong>
                {completedTasks}/{totalTasks}
              </strong>
            </div>
            <div className="sidebar-progress-track">
              <div
                className="sidebar-progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-label">Views</div>
          <nav className="nav-list">
            {SMART_VIEWS.map((view) => {
              const Icon = view.icon;
              const active = activeView === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  className={`nav-item ${active ? 'active' : ''}`}
                  onClick={() => handleSelect(view.id)}
                >
                  <span className="nav-item-left">
                    <Icon size={15} />
                    <span className="nav-item-label">{view.label}</span>
                  </span>
                  <span className="nav-count">{counts[view.id] ?? 0}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-section sidebar-categories">
          <div className="sidebar-section-label">Categories</div>
          {categories.length === 0 ? (
            <div style={{ padding: '4px 8px', fontSize: 12, color: 'var(--text-muted)' }}>
              No categories yet
            </div>
          ) : (
            <nav className="nav-list">
              {categories.map(([name, count]) => {
                const viewKey = `category:${name}`;
                const active = activeView === viewKey;
                return (
                  <button
                    key={name}
                    type="button"
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => handleSelect(viewKey)}
                  >
                    <span className="nav-item-left">
                      <CategoryIcon size={15} />
                      <span className="nav-item-label">{name}</span>
                    </span>
                    <span className="nav-count">{count}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        <div className="sidebar-footer">
          <button type="button" className="theme-toggle-btn" onClick={toggleTheme}>
            <span className="nav-item-left">
              {theme === 'dark' ? <SunInkIcon size={15} /> : <MoonInkIcon size={15} />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </span>
          </button>

          <div className="user-card">
            <div className="user-info">
              <div className="user-avatar">{getInitials(user?.name, user?.email)}</div>
              <div className="user-meta">
                <div className="user-name">{user?.name || 'User'}</div>
                <div className="user-email">{user?.email || ''}</div>
              </div>
            </div>
            <button
              type="button"
              className="icon-btn danger"
              onClick={onLogout}
              title="Log out"
              aria-label="Log out"
            >
              <LogoutInkIcon size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

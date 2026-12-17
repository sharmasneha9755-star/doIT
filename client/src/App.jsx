import { useCallback, useEffect, useMemo, useState } from 'react';
import { authApi, tasksApi } from './api/client';
import { AuthView } from './components/AuthView';
import { EmptyState } from './components/EmptyState';
import { Sidebar } from './components/Sidebar';
import { SkeletonList } from './components/SkeletonList';
import { SpiderBackdrop } from './components/SpiderBackdrop';
import { TaskDrawer } from './components/TaskDrawer';
import { TaskRow } from './components/TaskRow';
import { TopBar } from './components/TopBar';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { isToday } from './utils/date';

const VIEW_TITLES = {
  all: 'All Tasks',
  today: 'Today',
  completed: 'Completed',
  high: 'High Priority',
};

function WorkspaceApp() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const [activeView, setActiveView] = useState('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const { showToast } = useToast();

  const loadTasks = useCallback(async () => {
    setLoadingTasks(true);
    try {
      const data = await tasksApi.list();
      setTasks(Array.isArray(data?.tasks) ? data.tasks : []);
    } catch (err) {
      showToast({ message: err.message || 'Failed to load tasks', type: 'error' });
    } finally {
      setLoadingTasks(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await authApi.me();
        if (active && data?.user) {
          setUser(data.user);
        }
      } catch {
        // Not authenticated yet
      } finally {
        if (active) setAuthChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadTasks();
    } else {
      setTasks([]);
    }
  }, [user, loadTasks]);

  const counts = useMemo(() => {
    let todayCount = 0;
    let completedCount = 0;
    let highCount = 0;

    for (const t of tasks) {
      if (isToday(t.due_date) && t.status !== 'completed') todayCount += 1;
      if (t.status === 'completed') completedCount += 1;
      if (t.priority === 'high' && t.status !== 'completed') highCount += 1;
    }

    return {
      all: tasks.length,
      today: todayCount,
      completed: completedCount,
      high: highCount,
    };
  }, [tasks]);

  const categories = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      const cat = t.category?.trim();
      if (cat) {
        map.set(cat, (map.get(cat) || 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();

    return tasks
      .filter((t) => {
        if (activeView === 'today' && !isToday(t.due_date)) return false;
        if (activeView === 'completed' && t.status !== 'completed') return false;
        if (activeView === 'high' && t.priority !== 'high') return false;
        if (activeView.startsWith('category:')) {
          const targetCat = activeView.slice('category:'.length);
          if ((t.category || '').trim() !== targetCat) return false;
        }

        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;

        if (q) {
          const haystack = `${t.title || ''} ${t.description || ''} ${t.category || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      });
  }, [tasks, activeView, statusFilter, priorityFilter, search]);

  const handleToggleTask = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );

    try {
      const data = await tasksApi.update(task.id, { status: nextStatus });
      if (data?.task) {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task : t)));
      }
      showToast({
        message: nextStatus === 'completed' ? 'Task completed' : 'Task reopened',
      });
    } catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      showToast({ message: err.message || 'Could not update task', type: 'error' });
    }
  };

  const handleSaveTask = async (payload) => {
    if (editingTask?.id) {
      try {
        const data = await tasksApi.update(editingTask.id, payload);
        if (data?.task) {
          setTasks((prev) => prev.map((t) => (t.id === editingTask.id ? data.task : t)));
        }
        showToast({ message: 'Task updated' });
      } catch (err) {
        showToast({ message: err.message || 'Failed to update task', type: 'error' });
        throw err;
      }
    } else {
      try {
        const data = await tasksApi.create(payload);
        if (data?.task) {
          setTasks((prev) => [data.task, ...prev]);
        }
        showToast({ message: 'Task created' });
      } catch (err) {
        showToast({ message: err.message || 'Failed to create task', type: 'error' });
        throw err;
      }
    }
  };

  const handleDeleteTask = async (task) => {
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    try {
      await tasksApi.remove(task.id);
      showToast({
        message: `Deleted "${task.title}"`,
        actionLabel: 'Undo',
        onAction: async () => {
          try {
            const restored = await tasksApi.create({
              title: task.title,
              description: task.description,
              priority: task.priority,
              status: task.status,
              category: task.category,
              due_date: task.due_date ? String(task.due_date).slice(0, 10) : null,
            });
            if (restored?.task) {
              setTasks((prev) => [restored.task, ...prev]);
              showToast({ message: 'Task restored' });
            }
          } catch (err) {
            showToast({ message: err.message || 'Could not restore task', type: 'error' });
          }
        },
      });
    } catch (err) {
      setTasks((prev) => [task, ...prev]);
      showToast({ message: err.message || 'Failed to delete task', type: 'error' });
    }
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless
    }
    setUser(null);
    setActiveView('all');
    showToast({ message: 'Signed out' });
  };

  const openNewTask = () => {
    setEditingTask(null);
    setDrawerOpen(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setDrawerOpen(true);
  };

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    activeView !== 'all';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setActiveView('all');
  };

  if (authChecking) {
    return (
      <div className="auth-page">
        <div style={{ width: 280 }}>
          <SkeletonList count={3} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthSuccess={setUser} />;
  }

  const viewTitle = activeView.startsWith('category:')
    ? activeView.slice('category:'.length)
    : VIEW_TITLES[activeView] || 'Tasks';

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        activeView={activeView}
        onSelectView={setActiveView}
        counts={counts}
        categories={categories}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <main className="app-main">
        <SpiderBackdrop />

        <TopBar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          priorityFilter={priorityFilter}
          onPriorityFilterChange={setPriorityFilter}
          onNewTask={openNewTask}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <div className="workspace-scroll">
          <div className="workspace-container">
            <div className="view-header">
              <div className="view-title-wrap">
                <span className="view-eyebrow">// ACTIVE DISPATCH</span>
                <h1 className="view-title">{viewTitle}</h1>
              </div>
              <span className="view-subtitle">
                {filteredTasks.length} {filteredTasks.length === 1 ? 'TASK' : 'TASKS'}
              </span>
            </div>

            {loadingTasks ? (
              <SkeletonList count={5} />
            ) : filteredTasks.length === 0 ? (
              <EmptyState
                hasFilters={hasFilters}
                onClearFilters={clearFilters}
                onNewTask={openNewTask}
              />
            ) : (
              <div className="task-list">
                {filteredTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onToggle={handleToggleTask}
                    onEdit={openEditTask}
                    onDelete={handleDeleteTask}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <TaskDrawer
        isOpen={drawerOpen}
        task={editingTask}
        categories={categories}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSaveTask}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <WorkspaceApp />
      </ToastProvider>
    </ThemeProvider>
  );
}

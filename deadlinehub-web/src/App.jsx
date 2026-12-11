import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ListTodo,
  Timer as TimerIcon,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import AuthMock from './components/AuthMock';
import TaskList from './components/TaskList';
import Dashboard from './components/Dashboard';
import Timer from './components/Timer';
import Logo from './components/Logo';
import ThemeSelector from './components/ThemeSelector';
import { ThemeProvider } from './context/ThemeContext';
import { TimerProvider } from './context/TimerContext';
import { authFetch } from './api';

const NAV_ITEMS = {
  dashboard: {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    icon: LayoutDashboard,
  },
  tasks: { id: 'tasks', label: 'Tasks', shortLabel: 'Tasks', icon: ListTodo },
  timer: {
    id: 'timer',
    label: 'Study Timer',
    shortLabel: 'Timer',
    icon: TimerIcon,
  },
};
const SIDEBAR_NAV_ITEMS = [
  NAV_ITEMS.dashboard,
  NAV_ITEMS.tasks,
  NAV_ITEMS.timer,
];
const MOBILE_NAV_ITEMS = [
  NAV_ITEMS.tasks,
  NAV_ITEMS.dashboard,
  NAV_ITEMS.timer,
];

const SIDEBAR_STORAGE_KEY = 'deadlinehub-sidebar-collapsed';

function getInitialSidebarCollapsed() {
  if (typeof window === 'undefined') return false;

  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function AppShell() {
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const savedTab = localStorage.getItem('deadlinehub-active-tab');

      return ['dashboard', 'tasks', 'timer'].includes(savedTab)
        ? savedTab
        : 'tasks';
    } catch {
      return 'tasks';
    }
  });
  const [studySessions, setStudySessions] = useState([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    getInitialSidebarCollapsed
  );
  const [isFocusMode, setIsFocusMode] = useState(false);
  const user = authUser ? authUser.uid : null;
  const displayName =
    authUser?.displayName || authUser?.email?.split('@')[0] || 'there';

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getAuth(), (firebaseUser) => {
      setAuthUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('deadlinehub-active-tab', activeTab);
    } catch {
      // Tab persistence is unavailable, but navigation still works.
    }
  }, [activeTab]);

  const handleLogout = async () => {
    await signOut(getAuth());
    setStudySessions([]);
    localStorage.removeItem('deadlinehub-active-tab');
  };

  const updateSidebarCollapsed = (collapsed) => {
    setIsSidebarCollapsed(collapsed);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // The sidebar preference still applies for this session.
    }
  };

  const handleTimerSessionStart = () => {
    updateSidebarCollapsed(true);
  };

  const handleSessionComplete = async (session) => {
    try {
      const response = await authFetch('/api/study-sessions', {
        method: 'POST',
        body: JSON.stringify({
          session_type: session.type,
          duration_seconds: session.durationSeconds,
          started_at: session.startedAt,
          completed_at: session.completedAt,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save study session');
      }

      const savedSession = await response.json();

      setStudySessions((prev) => [
        ...prev,
        {
          ...session,
          id: savedSession.id,
        },
      ]);

      console.log('Study session saved successfully:', savedSession);
    } catch (error) {
      console.error('Error saving study session:', error);
      alert('Could not save your study session. Please try again.');
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-canvas text-ink-secondary">
        <span className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink-primary">
          Deadline<span className="text-accent-text">Hub</span>
        </span>
        <span className="font-mono text-xs">Loading...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthMock />;
  }

  return (
    <div
      className={
        isFocusMode
          ? 'fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col overflow-hidden bg-canvas text-ink-primary'
          : `flex min-h-[100dvh] flex-col bg-canvas text-ink-primary md:h-screen md:flex-row md:overflow-hidden ${
              activeTab === 'timer' ? 'h-[100dvh] overflow-hidden' : ''
            }`
      }
    >
      {!isFocusMode && (
        <a
          href="#main-content"
          className="dh-button dh-button--primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
        >
          Skip to content
        </a>
      )}

      {!isFocusMode && (
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line-strong bg-rail px-4 py-3 md:hidden">
          <div className="flex min-w-0 flex-col gap-1">
            <Logo size="sm" />
            <span className="max-w-[12rem] truncate font-mono text-[10px] text-ink-secondary">
              {displayName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <ThemeSelector compact />
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              title="Logout"
              className="dh-icon-button hover:bg-status-danger-bg hover:text-status-danger"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>
      )}

      {!isFocusMode && (
        <aside
          aria-label="Primary navigation"
          className={`workspace-sidebar hidden shrink-0 flex-col border-r border-line-subtle md:flex md:transition-[width] md:duration-300 md:ease-[var(--ease-out-expo)] motion-reduce:transition-none ${
            isSidebarCollapsed ? 'md:w-16 lg:w-16' : 'md:w-64 lg:w-72'
          }`}
        >
          <div
            className={`border-b border-line-strong ${
              isSidebarCollapsed ? 'px-2 py-4' : 'px-3 py-5 lg:px-6 lg:py-7'
            }`}
          >
            <div
              className={`flex items-center ${
                isSidebarCollapsed
                  ? 'flex-col justify-center gap-2'
                  : 'justify-between gap-2'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                aria-label="DeadlineHub dashboard"
                title="Go to Dashboard"
                className={`flex shrink-0 items-center rounded-control transition-colors hover:bg-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text motion-reduce:transition-none ${
                  isSidebarCollapsed
                    ? 'h-11 w-11 justify-center'
                    : 'min-h-11 min-w-0 flex-1 justify-start px-1 py-1'
                }`}
              >
                {isSidebarCollapsed ? <Logo size="icon" /> : <Logo size="md" />}
              </button>
              <button
                type="button"
                onClick={() => updateSidebarCollapsed(!isSidebarCollapsed)}
                aria-label={
                  isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
                }
                aria-expanded={!isSidebarCollapsed}
                aria-controls="workspace-sections"
                title={
                  isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
                }
                className="dh-icon-button shrink-0 border border-line-strong bg-surface hover:bg-subtle"
              >
                {isSidebarCollapsed ? (
                  <ChevronRight className="h-5 w-5" />
                ) : (
                  <ChevronLeft className="h-5 w-5" />
                )}
              </button>
            </div>
            {!isSidebarCollapsed && (
              <p className="mt-4 truncate font-mono text-[11px] text-ink-secondary">
                {displayName}
              </p>
            )}
          </div>

          <nav
            id="workspace-sections"
            aria-label="Workspace sections"
            className={`flex-1 space-y-1 py-5 lg:py-7 ${
              isSidebarCollapsed ? 'px-2' : 'px-3 lg:px-4'
            }`}
          >
            {SIDEBAR_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-label={label}
                  aria-current={isActive ? 'page' : undefined}
                  title={isSidebarCollapsed ? label : undefined}
                  className={`flex min-h-[52px] w-full items-center border-b border-line-subtle transition-colors md:border-b-0 motion-reduce:transition-none ${
                    isSidebarCollapsed
                      ? 'justify-center px-2'
                      : 'justify-start gap-3 px-3 text-left'
                  } ${
                    isActive
                      ? 'bg-accent font-semibold text-accent-fg'
                      : 'font-medium text-ink-secondary hover:bg-subtle hover:text-ink-primary'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span
                    aria-hidden={isSidebarCollapsed}
                    className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,transform] duration-200 motion-reduce:transition-none ${
                      isSidebarCollapsed
                        ? 'pointer-events-none max-w-0 -translate-x-2 opacity-0'
                        : 'max-w-[12rem] translate-x-0 opacity-100'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>

          <div
            className={`space-y-1 border-t border-line-strong p-2 ${
              isSidebarCollapsed ? '' : 'lg:p-4'
            }`}
          >
            {isSidebarCollapsed ? <ThemeSelector iconOnly /> : <ThemeSelector />}

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              title={isSidebarCollapsed ? 'Logout' : undefined}
              className={`flex min-h-11 w-full items-center text-ink-secondary transition-colors hover:bg-status-danger-bg hover:text-status-danger motion-reduce:transition-none ${
                isSidebarCollapsed
                  ? 'justify-center px-2'
                  : 'justify-start gap-3 px-3'
              }`}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span
                aria-hidden={isSidebarCollapsed}
                className={
                  isSidebarCollapsed ? 'sr-only' : 'text-sm font-medium'
                }
              >
                Logout
              </span>
            </button>
          </div>
        </aside>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className={
          isFocusMode
            ? 'h-full min-h-0 min-w-0 flex-1 overflow-hidden p-0 focus:outline-none'
            : 'dh-page-gradient min-h-0 min-w-0 flex-1 overflow-y-auto pb-[calc(4.75rem+env(safe-area-inset-bottom))] focus:outline-none md:pb-0'
        }
      >
        <TimerProvider
          key={user}
          onSessionComplete={handleSessionComplete}
          onSessionStart={handleTimerSessionStart}
        >
          {activeTab === 'tasks' && <TaskList user={user} />}
          {activeTab === 'dashboard' && (
            <Dashboard user={user} studySessions={studySessions} />
          )}
          {activeTab === 'timer' && (
            <Timer
              isFocusMode={isFocusMode}
              onFocusModeChange={setIsFocusMode}
            />
          )}
        </TimerProvider>
      </main>

      {!isFocusMode && (
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-rail px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <div className="grid grid-cols-3 gap-1">
            {MOBILE_NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[52px] flex-col items-center justify-center gap-1 border-t-2 px-2 py-1.5 text-xs transition-colors ${
                    isActive
                      ? 'border-accent bg-subtle font-semibold text-accent-text'
                      : 'border-transparent font-medium text-ink-secondary hover:bg-subtle hover:text-ink-primary'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}

export default App;

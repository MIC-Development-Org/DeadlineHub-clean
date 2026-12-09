import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ListTodo,
  Timer as TimerIcon,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import AuthMock from './components/AuthMock';
import TaskList from './components/TaskList';
import Dashboard from './components/Dashboard';
import Timer from './components/Timer';
import Logo from './components/Logo';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { TimerProvider } from './context/TimerContext';
import { authFetch } from './api';

const NAV_ITEMS = [
  { id: 'tasks', label: 'Tasks', shortLabel: 'Tasks', icon: ListTodo },
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
  { id: 'timer', label: 'Study Timer', shortLabel: 'Timer', icon: TimerIcon },
];

function AppShell() {
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState('tasks');
  const [studySessions, setStudySessions] = useState([]);
  const { theme, toggleTheme } = useTheme();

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

  const handleLogout = async () => {
    await signOut(getAuth());
    setStudySessions([]);
    setActiveTab('tasks');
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

  const isDark = theme === 'dark';
  const themeLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas text-ink-primary md:h-screen md:flex-row md:overflow-hidden">
      <a
        href="#main-content"
        className="dh-button dh-button--primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line-strong bg-rail px-4 py-3 md:hidden">
        <div className="flex min-w-0 flex-col gap-1">
          <Logo size="sm" />
          <span className="max-w-[12rem] truncate font-mono text-[10px] text-ink-secondary">
            {displayName}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeLabel}
            aria-pressed={isDark}
            title={themeLabel}
            className="dh-icon-button"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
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

      <aside
        aria-label="Primary navigation"
        className="hidden shrink-0 flex-col border-r border-line-strong bg-rail md:flex md:w-20 lg:w-72"
      >
        <div className="border-b border-line-strong px-3 py-5 lg:px-6 lg:py-7">
          <div className="flex justify-center lg:justify-start">
            <Logo size="md" />
          </div>
          <p className="mt-4 hidden truncate font-mono text-[11px] text-ink-secondary lg:block">
            {displayName}
          </p>
        </div>

        <nav
          aria-label="Workspace sections"
          className="flex-1 space-y-1 px-2 py-5 lg:px-4 lg:py-7"
        >
          {NAV_ITEMS.map(({ id, label, shortLabel, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full flex-col items-center justify-center gap-1 border-b border-line-subtle px-2 py-3 text-center transition-colors lg:min-h-[52px] lg:flex-row lg:justify-start lg:gap-3 lg:border-b-0 lg:px-3 ${
                  isActive
                    ? 'bg-accent font-semibold text-accent-fg'
                    : 'font-medium text-ink-secondary hover:bg-subtle hover:text-ink-primary'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="text-[11px] leading-tight lg:hidden">
                  {shortLabel}
                </span>
                <span className="hidden text-sm lg:inline">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-line-strong p-2 lg:p-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeLabel}
            aria-pressed={isDark}
            className="flex min-h-11 w-full flex-col items-center justify-center gap-1 px-2 py-2 text-ink-secondary transition-colors hover:bg-subtle hover:text-ink-primary lg:flex-row lg:justify-start lg:gap-3 lg:px-3"
          >
            {isDark ? (
              <Sun className="h-5 w-5 shrink-0" />
            ) : (
              <Moon className="h-5 w-5 shrink-0" />
            )}
            <span className="text-[10px] font-mono leading-tight lg:hidden">
              Theme
            </span>
            <span className="hidden text-sm font-medium lg:inline">
              {isDark ? 'Light mode' : 'Dark mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-11 w-full flex-col items-center justify-center gap-1 px-2 py-2 text-ink-secondary transition-colors hover:bg-status-danger-bg hover:text-status-danger lg:flex-row lg:justify-start lg:gap-3 lg:px-3"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span className="text-[10px] font-mono leading-tight lg:hidden">
              Logout
            </span>
            <span className="hidden text-sm font-medium lg:inline">Logout</span>
          </button>
        </div>
      </aside>

      <main
        id="main-content"
        tabIndex={-1}
        className="min-w-0 flex-1 overflow-y-auto pb-[calc(4.75rem+env(safe-area-inset-bottom))] focus:outline-none md:pb-0"
      >
        <TimerProvider key={user} onSessionComplete={handleSessionComplete}>
          {activeTab === 'tasks' && <TaskList user={user} />}
          {activeTab === 'dashboard' && (
            <Dashboard user={user} studySessions={studySessions} />
          )}
          {activeTab === 'timer' && <Timer />}
        </TimerProvider>
      </main>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-rail px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="grid grid-cols-3 gap-1">
          {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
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

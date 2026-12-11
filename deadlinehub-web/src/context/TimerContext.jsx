import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_TIMER_BACKGROUNDS,
  TIMER_BACKGROUNDS,
} from './timerBackgrounds';

const TimerContext = createContext(null);
const ENVIRONMENT_STORAGE_KEY = 'deadlinehub-timer-environment';
const AMBIENT_BACKGROUND_STORAGE_KEY = 'deadlinehub-timer-background-ambient';
const ANIME_BACKGROUND_STORAGE_KEY = 'deadlinehub-timer-background-anime';
const ENVIRONMENTS = ['minimal', 'ambient', 'anime'];

function getInitialEnvironment() {
  if (typeof window === 'undefined') return 'minimal';

  try {
    const saved = window.localStorage.getItem(ENVIRONMENT_STORAGE_KEY);
    if (ENVIRONMENTS.includes(saved)) return saved;
  } catch {
    // Keep the default when browser storage is unavailable.
  }

  return 'minimal';
}

function getInitialBackground(environment, storageKey) {
  if (typeof window === 'undefined') {
    return DEFAULT_TIMER_BACKGROUNDS[environment];
  }

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (TIMER_BACKGROUNDS[environment].some(({ id }) => id === saved)) {
      return saved;
    }
  } catch {
    // Keep the environment default when browser storage is unavailable.
  }

  return DEFAULT_TIMER_BACKGROUNDS[environment];
}

export function TimerProvider({
  children,
  onSessionComplete,
  onSessionStart,
}) {
  const [mode, setMode] = useState('pomodoro');
  const [duration, setDuration] = useState(25);
  const [customDuration, setCustomDuration] = useState('');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [environment, setEnvironmentState] = useState(getInitialEnvironment);
  const [ambientBackground, setAmbientBackgroundState] = useState(() =>
    getInitialBackground('ambient', AMBIENT_BACKGROUND_STORAGE_KEY)
  );
  const [animeBackground, setAnimeBackgroundState] = useState(() =>
    getInitialBackground('anime', ANIME_BACKGROUND_STORAGE_KEY)
  );

  const startedAt = useRef(null);
  const activeSince = useRef(null);
  const stopwatchElapsed = useRef(0);
  const pomodoroDeadline = useRef(null);
  const completed = useRef(false);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const onSessionStartRef = useRef(onSessionStart);

  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  useEffect(() => {
    onSessionStartRef.current = onSessionStart;
  }, [onSessionStart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ENVIRONMENT_STORAGE_KEY, environment);
    } catch {
      // The selected environment still works for this session.
    }
  }, [environment]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        AMBIENT_BACKGROUND_STORAGE_KEY,
        ambientBackground
      );
    } catch {
      // The selected background still works for this session.
    }
  }, [ambientBackground]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ANIME_BACKGROUND_STORAGE_KEY, animeBackground);
    } catch {
      // The selected background still works for this session.
    }
  }, [animeBackground]);

  const completePomodoro = useCallback(() => {
    if (completed.current || !startedAt.current) return;

    const sessionStartedAt = startedAt.current;
    completed.current = true;
    pomodoroDeadline.current = null;
    startedAt.current = null;
    setTimeLeft(0);
    setIsActive(false);
    setHasStarted(false);

    onSessionCompleteRef.current?.({
      id: crypto.randomUUID(),
      type: 'pomodoro',
      durationMinutes: duration,
      durationSeconds: duration * 60,
      startedAt: sessionStartedAt,
      completedAt: new Date().toISOString(),
    });

    alert('Pomodoro session completed!');
  }, [duration]);

  useEffect(() => {
    if (!isActive || mode !== 'pomodoro') return undefined;

    const updateCountdown = () => {
      if (!pomodoroDeadline.current) return;

      const remaining = Math.max(
        0,
        Math.ceil((pomodoroDeadline.current - Date.now()) / 1000)
      );

      setTimeLeft(remaining);
      if (remaining === 0) completePomodoro();
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 250);
    return () => clearInterval(interval);
  }, [completePomodoro, isActive, mode]);

  useEffect(() => {
    if (!isActive || mode !== 'stopwatch') return undefined;

    const interval = setInterval(() => {
      if (!activeSince.current) return;

      setStopwatchTime(
        stopwatchElapsed.current +
          Math.floor((Date.now() - activeSince.current) / 1000)
      );
    }, 250);

    return () => clearInterval(interval);
  }, [isActive, mode]);

  const startTimer = () => {
    if (mode === 'pomodoro') {
      if (timeLeft === 0) return;

      if (!startedAt.current) {
        startedAt.current = new Date().toISOString();
        setHasStarted(true);
        onSessionStartRef.current?.();
      }

      pomodoroDeadline.current = Date.now() + timeLeft * 1000;
    } else {
      activeSince.current = Date.now();

      if (!startedAt.current) {
        startedAt.current = new Date().toISOString();
        setHasStarted(true);
        onSessionStartRef.current?.();
      }
    }

    setIsActive(true);
  };

  const pauseTimer = () => {
    if (mode === 'pomodoro' && pomodoroDeadline.current) {
      const remaining = Math.max(
        0,
        Math.ceil((pomodoroDeadline.current - Date.now()) / 1000)
      );

      setTimeLeft(remaining);
      if (remaining === 0) {
        completePomodoro();
        return;
      }

      pomodoroDeadline.current = null;
    }

    if (mode === 'stopwatch' && activeSince.current) {
      stopwatchElapsed.current += Math.floor(
        (Date.now() - activeSince.current) / 1000
      );

      setStopwatchTime(stopwatchElapsed.current);
      activeSince.current = null;
    }

    setIsActive(false);
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(duration * 60);
    setStopwatchTime(0);

    startedAt.current = null;
    activeSince.current = null;
    stopwatchElapsed.current = 0;
    pomodoroDeadline.current = null;
    completed.current = false;
    setHasStarted(false);
  };

  const changeDuration = (minutes) => {
    if (isActive || startedAt.current) return;

    const value = Number(minutes);
    if (!Number.isInteger(value) || value < 1 || value > 180) {
      alert('Choose a duration between 1 and 180 minutes.');
      return;
    }

    setDuration(value);
    setTimeLeft(value * 60);
    completed.current = false;
  };

  const stopStopwatch = () => {
    if (isActive) pauseTimer();

    const seconds = stopwatchElapsed.current;
    if (seconds <= 0) return;

    onSessionCompleteRef.current?.({
      id: crypto.randomUUID(),
      type: 'stopwatch',
      durationSeconds: seconds,
      durationMinutes: Math.round((seconds / 60) * 100) / 100,
      startedAt: startedAt.current,
      completedAt: new Date().toISOString(),
    });

    resetTimer();
  };

  const switchMode = (newMode) => {
    if (isActive || newMode === mode) return;

    setMode(newMode);
    resetTimer();
  };

  const setEnvironment = (nextEnvironment) => {
    if (ENVIRONMENTS.includes(nextEnvironment)) {
      setEnvironmentState(nextEnvironment);
    }
  };

  const setAmbientBackground = (nextBackground) => {
    if (TIMER_BACKGROUNDS.ambient.some(({ id }) => id === nextBackground)) {
      setAmbientBackgroundState(nextBackground);
    }
  };

  const setAnimeBackground = (nextBackground) => {
    if (TIMER_BACKGROUNDS.anime.some(({ id }) => id === nextBackground)) {
      setAnimeBackgroundState(nextBackground);
    }
  };

  return (
    <TimerContext.Provider
      value={{
        mode,
        duration,
        customDuration,
        setCustomDuration,
        timeLeft,
        stopwatchTime,
        isActive,
        hasStarted,
        environment,
        setEnvironment,
        ambientBackground,
        setAmbientBackground,
        animeBackground,
        setAnimeBackground,
        startTimer,
        pauseTimer,
        resetTimer,
        changeDuration,
        stopStopwatch,
        switchMode,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return context;
}
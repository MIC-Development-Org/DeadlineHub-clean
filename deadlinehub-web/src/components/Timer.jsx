import { useCallback, useEffect, useRef } from 'react';
import {
  Check,
  Clock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer as TimerIcon,
} from 'lucide-react';
import { useTimer } from '../context/TimerContext';
import { TIMER_BACKGROUNDS } from '../context/timerBackgrounds';
import './Timer.css';

const environments = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'ambient', label: 'Ambient' },
  { id: 'anime', label: 'Anime' },
];

const noop = () => {};

function formatTime(seconds, mode) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (mode === 'stopwatch') {
    return [
      String(hours).padStart(2, '0'),
      String(minutes).padStart(2, '0'),
      String(secs).padStart(2, '0'),
    ].join(':');
  }

  return [
    String(minutes).padStart(2, '0'),
    String(secs).padStart(2, '0'),
  ].join(':');
}

export default function Timer({
  isFocusMode = false,
  onFocusModeChange = noop,
}) {
  const {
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
  } = useTimer();

  const focusExitButtonRef = useRef(null);
  const fullscreenRequestIdRef = useRef(0);
  const previousFocusModeRef = useRef(isFocusMode);
  const displayTime = mode === 'pomodoro' ? timeLeft : stopwatchTime;
  const canResume = hasStarted && !(mode === 'pomodoro' && timeLeft === 0);
  const backgroundOptions =
    environment === 'ambient'
      ? TIMER_BACKGROUNDS.ambient
      : environment === 'anime'
        ? TIMER_BACKGROUNDS.anime
        : [];
  const selectedBackgroundId =
    environment === 'ambient' ? ambientBackground : animeBackground;
  const setSelectedBackground =
    environment === 'ambient' ? setAmbientBackground : setAnimeBackground;
  const selectedBackground = backgroundOptions.find(
    ({ id }) => id === selectedBackgroundId
  );
  const backgroundStyle = selectedBackground
    ? { '--timer-background-image': `url("${selectedBackground.src}")` }
    : undefined;
  const statusText = isActive
    ? 'Stay focused. Keep going!'
    : mode === 'pomodoro' && timeLeft === 0
      ? 'Session completed!'
      : hasStarted
        ? 'Paused. Ready to resume when you are.'
        : 'Ready when you are.';

  const enterFocusMode = useCallback(async () => {
    const requestId = fullscreenRequestIdRef.current + 1;
    fullscreenRequestIdRef.current = requestId;
    onFocusModeChange(true);

    if (!document.documentElement.requestFullscreen) return;

    try {
      await document.documentElement.requestFullscreen();
      if (
        requestId !== fullscreenRequestIdRef.current &&
        document.fullscreenElement
      ) {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.warn(
        'Browser fullscreen is unavailable; continuing in focus mode.',
        error
      );
    }
  }, [onFocusModeChange]);

  const exitFocusMode = useCallback(async () => {
    fullscreenRequestIdRef.current += 1;
    onFocusModeChange(false);

    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch (error) {
        console.warn('Could not exit browser fullscreen.', error);
      }
    }
  }, [onFocusModeChange]);

  useEffect(() => {
    if (!isFocusMode) return undefined;

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        if (!document.fullscreenElement) event.preventDefault();
        exitFocusMode();
      }
    };
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        fullscreenRequestIdRef.current += 1;
        onFocusModeChange(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener(
        'fullscreenchange',
        handleFullscreenChange
      );
    };
  }, [exitFocusMode, isFocusMode, onFocusModeChange]);

  useEffect(() => {
    if (isFocusMode) {
      focusExitButtonRef.current?.focus();
    } else if (previousFocusModeRef.current) {
      document.getElementById('timer-focus-launch')?.focus();
    }
    previousFocusModeRef.current = isFocusMode;
  }, [isFocusMode]);

  const timerReadout = (
    <div className="timer-readout">
      <p className="timer-readout__label">
        {mode === 'pomodoro' ? 'Focus time' : 'Elapsed study time'}
      </p>
      <div
        role="timer"
        aria-label={
          mode === 'pomodoro'
            ? `${formatTime(displayTime, mode)} remaining`
            : `${formatTime(displayTime, mode)} elapsed`
        }
        className="timer-readout__time"
      >
        {formatTime(displayTime, mode)}
      </div>
    </div>
  );

  const timerControls = (
    <div className="timer-controls">
      <button
        type="button"
        onClick={isActive ? pauseTimer : startTimer}
        disabled={!isActive && mode === 'pomodoro' && timeLeft === 0}
        className={`timer-control timer-control--primary ${
          isActive ? 'timer-control--pause' : ''
        }`}
      >
        {isActive ? (
          <>
            <Pause aria-hidden="true" className="h-5 w-5" />
            Pause
          </>
        ) : (
          <>
            <Play aria-hidden="true" className="h-5 w-5" />
            {canResume ? 'Resume' : 'Start'}
          </>
        )}
      </button>

      <button
        type="button"
        onClick={resetTimer}
        className="timer-control timer-control--secondary"
      >
        <RotateCcw aria-hidden="true" className="h-5 w-5" />
        Reset
      </button>

      {mode === 'stopwatch' && (
        <button
          type="button"
          onClick={stopStopwatch}
          disabled={stopwatchTime === 0 && !isActive}
          className="timer-control timer-control--stop"
        >
          <Square aria-hidden="true" className="h-4 w-4" />
          Stop &amp; Save
        </button>
      )}
    </div>
  );

  return (
    <div
      style={backgroundStyle}
      className={`timer-screen timer-screen--${environment}${
        isFocusMode ? ' timer-screen--focus' : ''
      }`}
    >
      {isFocusMode ? (
        <section className="timer-focus-view" aria-label="Timer focus mode">
          <button
            ref={focusExitButtonRef}
            type="button"
            onClick={exitFocusMode}
            aria-label="Exit focus mode"
            title="Exit focus mode"
            className="timer-focus-exit"
          >
            <Minimize2 aria-hidden="true" className="h-5 w-5" />
          </button>
          <div className="timer-focus-view__content">
            {timerReadout}
            {timerControls}
          </div>
        </section>
      ) : (
        <>
          <header className="timer-screen__header">
            <div className="timer-screen__intro">
              <h2 className="timer-screen__title">Study Timer</h2>
              <p className="timer-screen__description">
                Set a focus block or track your own study rhythm.
              </p>
              <button
                id="timer-focus-launch"
                type="button"
                onClick={enterFocusMode}
                aria-label="Enter fullscreen focus mode"
                title="Enter fullscreen focus mode"
                className="timer-focus-launch"
              >
                <Maximize2 aria-hidden="true" className="h-4 w-4" />
                Focus mode
              </button>
            </div>

            <div className="timer-screen__selectors">
              <fieldset className="timer-environment-picker">
                <legend className="timer-environment-picker__label">
                  Timer environment
                </legend>
                <div
                  role="group"
                  aria-label="Timer environment"
                  className="timer-environment-picker__options"
                >
                  {environments.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setEnvironment(id)}
                      aria-label={`${label} timer environment`}
                      aria-pressed={environment === id}
                      className={`timer-environment-picker__option ${
                        environment === id
                          ? 'timer-environment-picker__option--active'
                          : ''
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              {environment !== 'minimal' && (
                <fieldset className="timer-background-picker">
                  <legend className="timer-environment-picker__label">
                    {environment === 'ambient'
                      ? 'Ambient background'
                      : 'Anime background'}
                  </legend>
                  <div
                    role="group"
                    aria-label={
                      environment === 'ambient'
                        ? 'Ambient backgrounds'
                        : 'Anime backgrounds'
                    }
                    className="timer-background-picker__options"
                  >
                    {backgroundOptions.map(({ id, label, src }) => {
                      const isSelected = selectedBackgroundId === id;

                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setSelectedBackground(id)}
                          aria-label={`${label} background`}
                          aria-pressed={isSelected}
                          title={label}
                          className={`timer-background-picker__option ${
                            isSelected
                              ? 'timer-background-picker__option--active'
                              : ''
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="timer-background-picker__preview"
                            style={{
                              backgroundImage: `linear-gradient(180deg, rgba(0, 0, 0, 0.02), rgba(0, 0, 0, 0.42)), url("${src}")`,
                            }}
                          />
                          <span className="timer-background-picker__name">
                            {label}
                          </span>
                          {isSelected && (
                            <Check
                              aria-hidden="true"
                              className="timer-background-picker__check"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}
            </div>
          </header>

          <section className="timer-stage" aria-label="Study timer">
            <span className="timer-atmosphere" aria-hidden="true" />
            <div className="timer-stage__content">
              <div
                role="group"
                aria-label="Timer mode"
                className="timer-mode-switcher"
              >
                <button
                  type="button"
                  onClick={() => switchMode('pomodoro')}
                  disabled={isActive || hasStarted}
                  aria-pressed={mode === 'pomodoro'}
                  className={`timer-mode-switcher__option ${
                    mode === 'pomodoro'
                      ? 'timer-mode-switcher__option--active'
                      : ''
                  }`}
                >
                  <TimerIcon aria-hidden="true" className="h-4 w-4" />
                  Pomodoro
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('stopwatch')}
                  disabled={isActive || hasStarted}
                  aria-pressed={mode === 'stopwatch'}
                  className={`timer-mode-switcher__option ${
                    mode === 'stopwatch'
                      ? 'timer-mode-switcher__option--active'
                      : ''
                  }`}
                >
                  <Clock aria-hidden="true" className="h-4 w-4" />
                  Stopwatch
                </button>
              </div>

              {mode === 'pomodoro' && (
                <section
                  aria-label="Pomodoro duration"
                  className="timer-duration"
                >
                  <p className="timer-duration__label">Focus duration</p>
                  <div className="timer-duration__presets">
                    {[15, 25, 30, 45, 60].map((minutes) => (
                      <button
                        key={minutes}
                        type="button"
                        onClick={() => changeDuration(minutes)}
                        disabled={isActive || hasStarted}
                        aria-pressed={duration === minutes}
                        className={`timer-duration__preset ${
                          duration === minutes
                            ? 'timer-duration__preset--active'
                            : ''
                        }`}
                      >
                        {minutes} min
                      </button>
                    ))}
                  </div>

                  <div className="timer-duration__custom">
                    <div className="timer-duration__input-wrap">
                      <label
                        htmlFor="custom-timer-duration"
                        className="timer-duration__input-label"
                      >
                        Custom minutes
                      </label>
                      <input
                        id="custom-timer-duration"
                        type="number"
                        min="1"
                        max="180"
                        step="1"
                        value={customDuration}
                        onChange={(event) =>
                          setCustomDuration(event.target.value)
                        }
                        placeholder="1–180 minutes"
                        disabled={isActive || hasStarted}
                        className="timer-duration__input"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        changeDuration(customDuration);
                        setCustomDuration('');
                      }}
                      disabled={
                        isActive || hasStarted || !customDuration
                      }
                      className="timer-duration__apply"
                    >
                      Apply duration
                    </button>
                  </div>
                </section>
              )}

              {timerReadout}

              <p aria-live="polite" className="timer-status">
                {statusText}
              </p>

              {timerControls}

              <p className="timer-session-note">
                {mode === 'pomodoro'
                  ? 'Your session is recorded when the countdown finishes.'
                  : 'Use Stop & Save to record your study time.'}
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

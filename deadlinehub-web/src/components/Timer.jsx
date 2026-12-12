import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  ImagePlus,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer as TimerIcon,
  X,
} from 'lucide-react';
import { useTimer } from '../context/TimerContext';
import {
  TIMER_BACKGROUNDS,
  getImageBrightness,
  loadCustomBackground,
  processUploadedImage,
  saveCustomBackground,
} from '../context/timerBackgrounds';
import './Timer.css';

const environments = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'ambient', label: 'Ambient' },
  { id: 'custom', label: 'Custom' },
];

const noop = () => {};

function formatTime(seconds, mode) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (mode === 'stopwatch' || hours > 0) {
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
    startTimer,
    pauseTimer,
    resetTimer,
    changeDuration,
    stopStopwatch,
    switchMode,
  } = useTimer();

  const [customBackground, setCustomBackground] = useState(() =>
    loadCustomBackground()
  );
  const customFileInputRef = useRef(null);
  const focusExitButtonRef = useRef(null);
  const fullscreenRequestIdRef = useRef(0);
  const previousFocusModeRef = useRef(isFocusMode);

  useEffect(() => {
    if (!customBackground.src || customBackground.tone) return undefined;

    let cancelled = false;
    getImageBrightness(customBackground.src).then((tone) => {
      if (cancelled) return;
      const next = { src: customBackground.src, tone };
      setCustomBackground(next);
      saveCustomBackground(next);
    });

    return () => {
      cancelled = true;
    };
  }, [customBackground.src, customBackground.tone]);

  const displayTime = mode === 'pomodoro' ? timeLeft : stopwatchTime;
  const canResume = hasStarted && !(mode === 'pomodoro' && timeLeft === 0);

  const selectedAmbient = TIMER_BACKGROUNDS.ambient.find(
    ({ id }) => id === ambientBackground
  );
  const activeBackgroundSrc =
    environment === 'ambient'
      ? selectedAmbient?.src
      : environment === 'custom'
        ? customBackground.src
        : '';
  const backgroundStyle = activeBackgroundSrc
    ? { '--timer-background-image': `url("${activeBackgroundSrc}")` }
    : undefined;
  const customToneClass =
    environment === 'custom' && customBackground.tone === 'light'
      ? ' timer-screen--custom-light'
      : '';

  const statusText = isActive
    ? 'Stay focused. Keep going!'
    : mode === 'pomodoro' && timeLeft === 0
      ? 'Session completed!'
      : hasStarted
        ? 'Paused. Ready to resume when you are.'
        : 'Ready when you are.';

  const handleCustomUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const uploaded = await processUploadedImage(file);
      setCustomBackground(uploaded);
      saveCustomBackground(uploaded);
    } catch (error) {
      console.warn('Could not load custom background image.', error);
    } finally {
      event.target.value = '';
    }
  };

  const handleClearCustomBackground = () => {
    const empty = { src: '', tone: 'dark' };
    setCustomBackground(empty);
    saveCustomBackground(empty);
  };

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

    const handleKeyDown = (event) => {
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
      className={`timer-screen timer-screen--${environment}${customToneClass}${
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

              {environment === 'ambient' && (
                <fieldset className="timer-background-picker">
                  <legend className="timer-environment-picker__label">
                    Ambient background
                  </legend>
                  <div
                    role="group"
                    aria-label="Ambient backgrounds"
                    className="timer-background-picker__options"
                  >
                    {TIMER_BACKGROUNDS.ambient.map(({ id, label, src }) => {
                      const isSelected = ambientBackground === id;

                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setAmbientBackground(id)}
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

              {environment === 'custom' && (
                <fieldset className="timer-custom-upload">
                  <legend className="timer-environment-picker__label">
                    Custom background
                  </legend>
                  <div className="timer-custom-upload__actions">
                    <input
                      ref={customFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCustomUpload}
                      className="timer-custom-upload__input"
                    />
                    <button
                      type="button"
                      onClick={() => customFileInputRef.current?.click()}
                      className="timer-custom-upload__button"
                    >
                      <ImagePlus aria-hidden="true" className="h-4 w-4" />
                      {customBackground.src ? 'Change image' : 'Upload image'}
                    </button>
                    {customBackground.src && (
                      <button
                        type="button"
                        onClick={handleClearCustomBackground}
                        aria-label="Remove custom background"
                        title="Remove custom background"
                        className="timer-custom-upload__clear"
                      >
                        <X aria-hidden="true" className="h-4 w-4" />
                      </button>
                    )}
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
                  disabled={isActive}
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
                  disabled={isActive}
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
                  <div className="timer-duration__row">
                    <div className="timer-duration__presets">
                      {[5, 15, 30, 60].map((minutes) => (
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

                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        changeDuration(customDuration);
                        setCustomDuration('');
                      }}
                      className="timer-duration__custom"
                    >
                      <input
                        id="custom-timer-duration"
                        type="number"
                        min="1"
                        max="600"
                        step="1"
                        aria-label="Custom minutes"
                        value={customDuration}
                        onChange={(event) =>
                          setCustomDuration(event.target.value)
                        }
                        placeholder="Custom min (1–600)"
                        disabled={isActive || hasStarted}
                        className="timer-duration__input"
                      />
                      <button
                        type="submit"
                        disabled={
                          isActive || hasStarted || !customDuration
                        }
                        className="timer-duration__apply"
                      >
                        Apply
                      </button>
                    </form>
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
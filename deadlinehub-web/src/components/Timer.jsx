import {
  Clock,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer as TimerIcon,
} from 'lucide-react';
import { useTimer } from '../context/TimerContext';
import './Timer.css';

const environments = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'ambient', label: 'Ambient' },
  { id: 'anime', label: 'Anime / Lo-fi' },
];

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

export default function Timer() {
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
    startTimer,
    pauseTimer,
    resetTimer,
    changeDuration,
    stopStopwatch,
    switchMode,
  } = useTimer();

  const displayTime = mode === 'pomodoro' ? timeLeft : stopwatchTime;
  const canResume = hasStarted && !(mode === 'pomodoro' && timeLeft === 0);
  const statusText = isActive
    ? 'Stay focused. Keep going!'
    : mode === 'pomodoro' && timeLeft === 0
      ? 'Session completed!'
      : hasStarted
        ? 'Paused. Ready to resume when you are.'
        : 'Ready when you are.';

  return (
    <main className={`timer-screen timer-screen--${environment}`}>
      <header className="timer-screen__header">
        <div className="timer-screen__intro">
          <h2 className="timer-screen__title">
            Study Timer
          </h2>
          <p className="timer-screen__description">
            Set a focus block or track your own study rhythm.
          </p>
        </div>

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
            <section aria-label="Pomodoro duration" className="timer-duration">
              <p className="timer-duration__label">
                Focus duration
              </p>
              <div className="timer-duration__presets">
                {[15, 25, 30, 45, 60].map(minutes => (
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
                    onChange={event => setCustomDuration(event.target.value)}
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
                  disabled={isActive || hasStarted || !customDuration}
                  className="timer-duration__apply"
                >
                  Apply duration
                </button>
              </div>
            </section>
          )}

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

          <p aria-live="polite" className="timer-status">
            {statusText}
          </p>

          <div className="timer-controls">
            <button
              type="button"
              onClick={isActive ? pauseTimer : startTimer}
              disabled={!isActive && mode === 'pomodoro' && timeLeft === 0}
              className={`timer-control timer-control--primary ${
                isActive
                  ? 'timer-control--pause'
                  : ''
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

          <p className="timer-session-note">
            {mode === 'pomodoro'
              ? 'Your session is recorded when the countdown finishes.'
              : 'Use Stop & Save to record your study time.'}
          </p>
        </div>
      </section>
    </main>
  );
}

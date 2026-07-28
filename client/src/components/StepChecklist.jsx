import { useEffect, useRef, useState } from "react";

function StepTimer({ minutes }) {
  const [remaining, setRemaining] = useState(minutes * 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const done = remaining === 0;

  return (
    <button
      type="button"
      className={`timer-chip ${running ? "timer-chip--running" : ""} ${done ? "timer-chip--done" : ""}`}
      onClick={() => {
        if (done) {
          setRemaining(minutes * 60);
          setRunning(true);
        } else {
          setRunning((r) => !r);
        }
      }}
    >
      {done ? "done ✓" : `${mm}:${ss}`}
    </button>
  );
}

export default function StepChecklist({ steps, doneSteps, onToggleStep }) {
  const completedCount = steps.filter((s) => doneSteps[s.id]).length;

  return (
    <div className="steps">
      <div className="steps__progress">
        <div
          className="steps__progress-bar"
          style={{ width: `${(completedCount / steps.length) * 100}%` }}
        />
      </div>
      <ol className="steps__list">
        {steps.map((step, i) => (
          <li key={step.id} className={`step ${doneSteps[step.id] ? "step--done" : ""}`}>
            <button
              type="button"
              className="step__number"
              onClick={() => onToggleStep(step.id)}
              aria-label={doneSteps[step.id] ? "Mark step not done" : "Mark step done"}
            >
              {doneSteps[step.id] ? "✓" : i + 1}
            </button>
            <span className="step__text">{step.text}</span>
            {step.timerMinutes > 0 && <StepTimer minutes={step.timerMinutes} />}
          </li>
        ))}
      </ol>
    </div>
  );
}

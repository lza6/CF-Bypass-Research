"use client";

import { Fragment, useState } from "react";

type Stage = { name: string; body: string };

export default function PipelineStepper({
  stages,
  currentLabel,
  hint,
  label,
}: {
  stages: Stage[];
  currentLabel: string;
  hint: string;
  label: string;
}) {
  const [active, setActive] = useState(0);

  return (
    <div className="pipeline">
      <div className="pipeline__row" role="group" aria-label={label}>
        {stages.map((stage, index) => (
          <Fragment key={stage.name}>
            <button
              type="button"
              className="pipeline__node"
              aria-pressed={index === active}
              onClick={() => setActive(index)}
            >
              {stage.name}
            </button>
            {index < stages.length - 1 && (
              <span className="pipeline__arrow" aria-hidden="true">
                →
              </span>
            )}
          </Fragment>
        ))}
      </div>
      <p className="pipeline__note" aria-live="polite">
        {currentLabel}
        {stages[active].name}
      </p>
      <div className="pipeline__list">
        {stages.map((stage, index) => (
          <div
            key={stage.name}
            className={
              index === active ? "pipeline__item is-active" : "pipeline__item"
            }
          >
            <strong>{stage.name}</strong>
            <span>{stage.body}</span>
          </div>
        ))}
      </div>
      <p className="pipeline__hint">{hint}</p>
    </div>
  );
}

import type { ReactNode } from "react";
import { cn } from "cn";
import type { ResolvedIngredientLine, Step } from "@/lib/content/schema";
import {
  formatDuration,
  describeTimer,
  formatTarget,
  renderStepText,
  type DisplayOptions,
} from "@/lib/recipe/format";

/** Steps with a timer, brew target or pour time get a chip. */
export function StepList({
  steps,
  ingredients,
  options = { scale: 1 },
  className,
}: {
  steps: Step[];
  ingredients: ResolvedIngredientLine[];
  options?: DisplayOptions;
  className?: string;
}) {
  return (
    <ol className={cn("space-y-4", className)}>
      {steps.map((step, i) => (
        <li key={i} className="grid grid-cols-[2rem_1fr] gap-3">
          <span className="measure flex size-7 items-center justify-center rounded-full bg-ink text-xs text-paper">
            {i + 1}
          </span>
          <p className="pt-1 leading-relaxed">
            {renderStepText(step.text, ingredients, options)}
            {step.timer && (
              <Chip icon={<TimerGlyph />} label={describeTimer(step.timer)}>
                {formatDuration(step.timer.seconds)}
              </Chip>
            )}
            {step.startsClock && (
              <Chip icon={<TimerGlyph />} label="Starts the brew timer">
                Start brew timer
              </Chip>
            )}
            {step.atSeconds !== undefined && (
              <Chip
                icon={<TimerGlyph />}
                label={`Target time ${formatDuration(step.atSeconds)}`}
              >
                {formatDuration(step.atSeconds)}
              </Chip>
            )}
            {step.target && (
              <Chip>{formatTarget(step.target, ingredients, options)}</Chip>
            )}
          </p>
        </li>
      ))}
    </ol>
  );
}

function Chip({
  icon,
  children,
  label,
}: {
  icon?: ReactNode;
  children: ReactNode;
  label?: string;
}) {
  return (
    <span
      aria-label={label}
      title={label}
      className="measure ml-2 inline-flex h-5 items-center gap-1 rounded-full bg-brand-wash px-2 align-[1px] text-xs text-ink"
    >
      {icon}
      {children}
    </span>
  );
}

function TimerGlyph() {
  return (
    <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
      <circle
        cx="6"
        cy="6.5"
        r="4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M6 4v2.5l1.5 1M4.5 1h3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

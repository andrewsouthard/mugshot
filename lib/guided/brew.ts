import type { ResolvedRecipe, Step } from "../content/schema";

/** One scheduled stage on a pour-over brew clock. */
export type BrewStage = {
  stepIndex: number;
  /** Seconds after the brew clock starts. The bloom starts at 0. */
  atSeconds: number;
  step: Step;
};

/** The timed stages of a recipe, in the order they happen. */
export function brewStages(
  recipe: Pick<ResolvedRecipe, "steps">,
): BrewStage[] {
  return recipe.steps.flatMap((step, stepIndex) => {
    if (step.startsClock) return [{ stepIndex, atSeconds: 0, step }];
    if (step.atSeconds !== undefined) {
      return [{ stepIndex, atSeconds: step.atSeconds, step }];
    }
    return [];
  });
}

/** Index of the most recent stage at an elapsed time, or -1 without stages. */
export function brewStageIndex(
  stages: BrewStage[],
  elapsedSeconds: number,
): number {
  if (stages.length === 0) return -1;
  let index = 0;
  for (let i = 0; i < stages.length; i++) {
    if (stages[i].atSeconds <= elapsedSeconds) index = i;
    else break;
  }
  return index;
}

/**
 * The latest scheduled pour that is due but hasn't beeped yet. The bloom only
 * starts the clock, so it never alerts.
 */
export function dueBrewStage(
  stages: BrewStage[],
  elapsedSeconds: number,
  alertedThroughStep: number,
): BrewStage | undefined {
  let due: BrewStage | undefined;
  for (const stage of stages) {
    if (stage.step.startsClock) continue;
    if (stage.atSeconds > elapsedSeconds) break;
    if (stage.stepIndex > alertedThroughStep) due = stage;
  }
  return due;
}

export type BrewFinishStatus = "early" | "in-window" | "late";

/** Compares elapsed brew time with a finish target or [min, max] window. */
export function brewFinishStatus(
  finishSeconds: number | [number, number],
  elapsedSeconds: number,
): BrewFinishStatus {
  const [start, end] =
    typeof finishSeconds === "number"
      ? [finishSeconds, finishSeconds]
      : finishSeconds;
  if (elapsedSeconds < start) return "early";
  if (elapsedSeconds <= end) return "in-window";
  return "late";
}

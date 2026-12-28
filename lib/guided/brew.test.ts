import { describe, expect, it } from "vitest";
import { loadRecipeBundle } from "../content/load";
import {
  brewFinishStatus,
  brewStageIndex,
  brewStages,
  dueBrewStage,
} from "./brew";

const { recipes } = loadRecipeBundle();
const chemex = recipes.find((recipe) => recipe.id === "chemex")!;
const kalita = recipes.find((recipe) => recipe.id === "kalita-wave")!;

describe("brewStages", () => {
  it("puts the bloom first at 0:00 and timed pours after it", () => {
    const stages = brewStages(chemex);
    expect(stages.map((stage) => stage.atSeconds)).toEqual([
      0, 30, 60, 90, 120, 150, 180, 210,
    ]);
    expect(stages.map((stage) => stage.stepIndex)).toEqual([
      3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(stages[0].step.startsClock).toBe(true);
    expect(stages[1].step.atSeconds).toBe(30);
  });

  it("builds the Kalita schedule too", () => {
    expect(brewStages(kalita).map((stage) => stage.atSeconds)).toEqual([
      0, 35, 65, 98, 125,
    ]);
  });
});

describe("brewStageIndex", () => {
  const stages = brewStages(chemex);

  it("finds the active stage as time passes", () => {
    expect(brewStageIndex(stages, 0)).toBe(0);
    expect(brewStageIndex(stages, 29)).toBe(0);
    expect(brewStageIndex(stages, 30)).toBe(1);
    expect(brewStageIndex(stages, 119)).toBe(3);
    expect(brewStageIndex(stages, 500)).toBe(stages.length - 1);
  });

  it("returns -1 when there are no timed stages", () => {
    expect(brewStageIndex([], 0)).toBe(-1);
  });
});

describe("dueBrewStage", () => {
  const stages = brewStages(chemex);

  it("never alerts for the bloom and alerts each pour once", () => {
    expect(dueBrewStage(stages, 0, 3)).toBeUndefined();
    expect(dueBrewStage(stages, 29, 3)).toBeUndefined();
    expect(dueBrewStage(stages, 30, 3)?.stepIndex).toBe(4);
    expect(dueBrewStage(stages, 45, 4)).toBeUndefined();
    expect(dueBrewStage(stages, 65, 4)?.stepIndex).toBe(5);
  });

  it("collapses several missed pours into the latest one", () => {
    expect(dueBrewStage(stages, 200, 3)?.stepIndex).toBe(9);
  });
});

describe("brewFinishStatus", () => {
  it("tracks a finish window", () => {
    expect(brewFinishStatus([240, 300], 239)).toBe("early");
    expect(brewFinishStatus([240, 300], 240)).toBe("in-window");
    expect(brewFinishStatus([240, 300], 300)).toBe("in-window");
    expect(brewFinishStatus([240, 300], 301)).toBe("late");
  });

  it("tracks a single finish target", () => {
    expect(brewFinishStatus(240, 239)).toBe("early");
    expect(brewFinishStatus(240, 240)).toBe("in-window");
    expect(brewFinishStatus(240, 241)).toBe("late");
  });
});

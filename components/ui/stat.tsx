import type { ReactNode } from "react";
import { cn } from "cn";
import type { ResolvedRecipe } from "@/lib/content/schema";
import {
  brewRatio,
  formatTemperature,
  type TemperatureUnit,
} from "@/lib/recipe/format";

/** A single dial-in number. Pass `onClick` to make it a button. */
export function Stat({
  label,
  value,
  unit,
  emphasis,
  className,
  onClick,
  ariaLabel,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  emphasis?: boolean;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const classes = cn(
    "rounded-control border px-4 py-3",
    emphasis ? "border-brand bg-brand-wash" : "border-line bg-surface",
    onClick &&
      "w-full cursor-pointer text-left transition-colors hover:border-line-strong active:bg-sunken",
    className,
  );
  const content = (
    <>
      <div className="eyebrow">{label}</div>
      <div className="measure mt-1 text-2xl font-medium">
        {value}
        {unit && <span className="ml-1 text-sm opacity-60">{unit}</span>}
      </div>
    </>
  );
  return onClick ? (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {content}
    </button>
  ) : (
    <div className={classes}>{content}</div>
  );
}

/** Barista parameters: dose, water, ratio, temperature, grind. */
export function BrewSpecGrid({
  recipe,
  temperature = "F",
  onTemperatureChange,
  scale = 1,
  className,
}: {
  recipe: Pick<ResolvedRecipe, "brew" | "ingredients">;
  temperature?: TemperatureUnit;
  onTemperatureChange?: (unit: TemperatureUnit) => void;
  scale?: number;
  className?: string;
}) {
  const { brew, ingredients } = recipe;
  if (!brew) return null;
  const grams = (category: string) =>
    ingredients.find((line) => line.category === category && line.unit === "g")
      ?.amount;
  const dose = grams("coffee");
  const water = grams("water");
  const ratio = brewRatio(recipe);
  return (
    <div className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3", className)}>
      {dose !== undefined && (
        <Stat
          label="Dose"
          value={Math.round(dose * scale * 10) / 10}
          unit="g"
        />
      )}
      {water !== undefined && (
        <Stat
          label="Water"
          value={Math.round(water * scale * 10) / 10}
          unit="g"
        />
      )}
      {ratio && <Stat label="Ratio" value={ratio} emphasis />}
      <Stat
        label="Temp"
        value={formatTemperature(brew.waterTempC, temperature)}
        onClick={
          onTemperatureChange
            ? () => onTemperatureChange(temperature === "F" ? "C" : "F")
            : undefined
        }
        ariaLabel={`Water temperature ${formatTemperature(
          brew.waterTempC,
          temperature,
        )}. Switch to °${temperature === "F" ? "C" : "F"}`}
      />
      <Stat
        label="Grind"
        value={
          <span className="inline-block font-sans text-base first-letter:uppercase">
            {brew.grind}
          </span>
        }
      />
    </div>
  );
}

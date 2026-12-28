"use client";

import { ArrowRightIcon, ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RecipeWorkbench } from "@/components/ui/recipe-workbench";
import { StepList } from "@/components/ui/step-list";
import { RatioBar } from "@/components/ui/ratio-bar";
import type { ResolvedRecipe } from "@/lib/content/schema";
import { usePreference } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import {
  partSizeMl,
  VOLUME_DISPLAYS,
  type DisplayOptions,
  type VolumeDisplay,
} from "@/lib/recipe/format";
import { volumeDisplays, volumeFor } from "@/lib/recipe/types";

export function RecipeView({ recipe }: { recipe: ResolvedRecipe }) {
  const [servings, setServings] = useState(recipe.serves);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [volume, setVolume] = usePreference<VolumeDisplay>(
    "volume-unit",
    VOLUME_DISPLAYS,
    "oz",
  );
  const options: DisplayOptions = {
    scale: servings / recipe.serves,
    volume: volumeFor(recipe.type, volume),
    partMl: partSizeMl(recipe.ingredients),
  };
  const ingredients = recipe.ingredients.map((line) =>
    recipe.brew?.grind && line.category === "coffee"
      ? {
          ...line,
          note: [line.note, recipe.brew.grind].filter(Boolean).join(", "),
        }
      : line,
  );

  return (
    <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12">
      <div className="min-w-0 space-y-6">
        <section
          aria-labelledby="ingredients"
          className="rounded-card border border-line bg-surface p-5 sm:p-6"
        >
          <h2 id="ingredients" className="eyebrow mb-5">
            Ingredients
          </h2>
          <RecipeWorkbench
            ingredients={ingredients}
            serves={recipe.serves}
            servings={servings}
            onServingsChange={setServings}
            volume={volume}
            onVolumeChange={setVolume}
            displays={volumeDisplays(recipe.type)}
            noun={["serving", "servings"]}
          />
          {recipe.type === "cocktail" && (
            <RatioBar
              ingredients={recipe.ingredients}
              className="mt-6 border-t border-line pt-5"
            />
          )}
        </section>
      </div>
      <div className="min-w-0 space-y-8">
        <section aria-labelledby="steps">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 id="steps" className="eyebrow">
              The method
            </h2>
            <Button
              variant="ghost"
              size="sm"
              className="-mr-2 text-ink-muted"
              aria-expanded={stepsOpen}
              aria-controls={`steps-${recipe.id}`}
              onClick={() => setStepsOpen((open) => !open)}
            >
              {stepsOpen ? "Hide" : "Show"} {recipe.steps.length} steps
              <ChevronDownIcon
                data-icon="inline-end"
                className={cn("transition-transform", stepsOpen && "rotate-180")}
              />
            </Button>
          </div>
          <div
            id={`steps-${recipe.id}`}
            hidden={!stepsOpen}
            className={stepsOpen ? "mb-8" : undefined}
          >
            <StepList
              steps={recipe.steps}
              ingredients={recipe.ingredients}
              options={options}
            />
          </div>
          <Button
            size="lg"
            className="h-12 w-full"
            nativeButton={false}
            render={
              <Link href={`/recipes/${recipe.id}/make?servings=${servings}`} />
            }
          >
            Make it <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <p className="mt-2 text-center text-xs text-ink-muted">
            One step at a time, with timers along the way.
          </p>
        </section>
      </div>
    </div>
  );
}

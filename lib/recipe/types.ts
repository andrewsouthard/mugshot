import type { Recipe } from "../content/schema";
import type { VolumeDisplay } from "./format";

export type RecipeType = Recipe["type"];

/** Human label for the recipe's type, shown as the page eyebrow. */
export const TYPE_EYEBROW: Record<RecipeType, string> = {
  cocktail: "From the bar",
  coffee: "From the café",
  mixer: "House-made",
};

/** schema.org recipeCategory value for each type. */
export const TYPE_CATEGORY: Record<RecipeType, string> = {
  cocktail: "Cocktail",
  coffee: "Coffee",
  mixer: "Mixer",
};

/** Types whose ingredients are measured by volume, with an oz/ml toggle. */
export function isVolumeType(type: RecipeType): boolean {
  return type === "cocktail" || type === "mixer";
}

/** Volume displays offered for a type. Only cocktails get the jigger parts view. */
export function volumeDisplays(type: RecipeType): readonly VolumeDisplay[] {
  return type === "cocktail" ? ["oz", "ml", "parts"] : ["oz", "ml"];
}

/** The recipe's active volume display, falling back to oz for types without it. */
export function volumeFor(
  type: RecipeType,
  volume: VolumeDisplay,
): VolumeDisplay | undefined {
  if (!isVolumeType(type)) return undefined;
  const allowed = volumeDisplays(type);
  return allowed.includes(volume) ? volume : allowed[0];
}

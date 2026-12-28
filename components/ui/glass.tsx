import { useId } from "react";
import { cn } from "cn";
import type { ResolvedIngredientLine, ResolvedRecipe } from "@/lib/content/schema";
import { ML_PER_OZ } from "@/lib/recipe/format";
import { liquidColor } from "./swatch";

export type GlassName =
  | "coupe"
  | "nick-and-nora"
  | "martini"
  | "rocks"
  | "highball"
  | "mug"
  | "cup"
  | "latte"
  | "jar";

export type Ice = "cubed" | "large cube" | "crushed" | "none";

export const glassLabel: Record<GlassName, string> = {
  coupe: "Coupe",
  "nick-and-nora": "Nick & Nora",
  martini: "Martini",
  rocks: "Rocks",
  highball: "Highball",
  mug: "Mug",
  cup: "Cup & saucer",
  latte: "Latte glass",
  jar: "Mason jar",
};

function isGlassName(glass: string | undefined): glass is GlassName {
  return glass !== undefined && glass in glassLabel;
}

/**
 * Glassware drawn on a 64×80 grid. `outline` is stroked; `bowl` is the
 * interior used to clip liquid; liquid fills from `bottom` up toward `top`.
 */
type Geometry = { outline: string; bowl: string; top: number; bottom: number };

const GLASSES: Record<GlassName, Geometry> = {
  coupe: {
    outline: "M8 18 H56 Q56 40 32 42 Q8 40 8 18 Z M32 42 V69 M21 70 H43",
    bowl: "M10 20 H54 Q54 38 32 40 Q10 38 10 20 Z",
    top: 21,
    bottom: 40,
  },
  "nick-and-nora": {
    outline: "M16 12 H48 Q48 40 32 42 Q16 40 16 12 Z M32 42 V69 M22 70 H42",
    bowl: "M18 14 H46 Q46 38 32 40 Q18 38 18 14 Z",
    top: 17,
    bottom: 40,
  },
  martini: {
    outline: "M6 12 H58 L32 44 Z M32 44 V69 M21 70 H43",
    bowl: "M10 14 H54 L32 41 Z",
    top: 15,
    bottom: 41,
  },
  rocks: {
    outline: "M13 24 H51 L49 70 Q49 72 47 72 H17 Q15 72 15 70 Z",
    bowl: "M15.2 26 H48.8 L47.3 65 H16.7 Z",
    top: 30,
    bottom: 65,
  },
  highball: {
    outline: "M19 6 H45 L43.5 72 H20.5 Z",
    bowl: "M21 8 H43 L41.7 66 H22.3 Z",
    top: 12,
    bottom: 66,
  },
  latte: {
    outline: "M16 14 H48 L45 72 H19 Z",
    bowl: "M18 16 H46 L43.4 66 H20.6 Z",
    top: 19,
    bottom: 66,
  },
  mug: {
    outline:
      "M11 22 H47 V64 Q47 72 39 72 H19 Q11 72 11 64 Z M47 31 Q59 31 59 43 Q59 55 47 55",
    bowl: "M13 24 H45 V63.5 Q45 70 38.5 70 H19.5 Q13 70 13 63.5 Z",
    top: 29,
    bottom: 70,
  },
  cup: {
    outline:
      "M15 34 H49 L47 57 Q46 64 38 64 H26 Q18 64 17 57 Z M48.4 40 Q57 40 57 47 Q57 54 47 54 M7 68 H57",
    bowl: "M17.2 36 H46.8 L45 56.5 Q44.3 62 38 62 H26 Q19.7 62 19 56.5 Z",
    top: 38,
    bottom: 62,
  },
  jar: {
    outline:
      "M16 10 H48 V19 H16 Z M19 19 V70 Q19 72 21 72 H43 Q45 72 45 70 V19",
    bowl: "M20.5 21 H43.5 V69.5 Q43.5 70.5 42.5 70.5 H21.5 Q20.5 70.5 20.5 69.5 Z",
    top: 22,
    bottom: 70,
  },
};

export type Layer = { color: string; ml: number; label?: string };

/** Approximate liquid volume. Dashes and pieces are seasoning, not volume. */
function volumeMl({ amount = 0, unit, category }: ResolvedIngredientLine) {
  if (category === "garnish") return 0;
  switch (unit) {
    case "oz":
      return amount * ML_PER_OZ;
    case "ml":
    case "g":
      return amount;
    case "barspoon":
      return amount * 5;
    default:
      return 0;
  }
}

/** Layers from an ingredient list, bottom of the glass first. */
export function layersFor(ingredients: ResolvedIngredientLine[]): Layer[] {
  return ingredients
    .map((line) => ({
      color: liquidColor(line.category),
      ml: volumeMl(line),
      label: line.name,
    }))
    .filter((l) => l.ml > 0);
}

/**
 * The house illustration: a glass silhouette with each ingredient stacked
 * as a band proportional to its volume. Works at 24px (icon) up to hero size.
 */
export function GlassFill({
  glass,
  layers = [],
  level = 0.85,
  ice,
  size = 96,
  title,
  className,
}: {
  glass: GlassName;
  layers?: Layer[];
  /** 0–1, how far from bottom to top the liquid reaches */
  level?: number;
  ice?: Ice;
  size?: number;
  title?: string;
  className?: string;
}) {
  const id = useId();
  const g = GLASSES[glass];
  const total = layers.reduce((sum, l) => sum + l.ml, 0);
  const span = (g.bottom - g.top) * Math.min(1, Math.max(0, level));

  const heights = layers.map((l) => (total ? (l.ml / total) * span : 0));
  const bands = layers.map((l, i) => {
    const below = heights.slice(0, i + 1).reduce((a, b) => a + b, 0);
    return (
      <rect
        key={i}
        x={0}
        y={g.bottom - below}
        width={64}
        height={heights[i] + 0.4}
        fill={l.color}
      />
    );
  });
  const surface = g.bottom - span;

  return (
    <svg
      viewBox="0 0 64 80"
      width={size}
      height={(size * 80) / 64}
      role="img"
      aria-label={title ?? `${glassLabel[glass]} glass`}
      className={cn("shrink-0 overflow-visible", className)}
    >
      <defs>
        <clipPath id={`${id}-bowl`}>
          <path d={g.bowl} />
        </clipPath>
      </defs>
      <path d={g.bowl} fill="var(--sunken)" opacity={0.55} />
      <g clipPath={`url(#${id}-bowl)`}>
        {bands}
        {total > 0 && (
          <rect
            x={0}
            y={surface}
            width={64}
            height={0.9}
            fill="white"
            opacity={0.45}
          />
        )}
        {ice && ice !== "none" && <Ice kind={ice} g={g} surface={surface} />}
      </g>
      <path
        d={g.outline}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Ice({
  kind,
  g,
  surface,
}: {
  kind: Ice;
  g: Geometry;
  surface: number;
}) {
  const props = {
    fill: "white",
    fillOpacity: 0.18,
    stroke: "white",
    strokeOpacity: 0.7,
    strokeWidth: 1,
  };
  if (kind === "large cube") {
    const s = Math.min(26, g.bottom - g.top - 4);
    return (
      <rect x={32 - s / 2} y={surface - 4} width={s} height={s} rx={3} {...props} />
    );
  }
  if (kind === "crushed") {
    return (
      <g {...props}>
        {Array.from({ length: 14 }, (_, i) => (
          <circle
            key={i}
            cx={20 + ((i * 7) % 24)}
            cy={surface + 2 + ((i * 5) % 22)}
            r={2.2}
          />
        ))}
      </g>
    );
  }
  return (
    <g {...props}>
      <rect x={23} y={surface - 3} width={10} height={10} rx={2} transform={`rotate(-8 28 ${surface + 2})`} />
      <rect x={32} y={surface + 6} width={10} height={10} rx={2} transform={`rotate(10 37 ${surface + 11})`} />
      <rect x={24} y={surface + 15} width={10} height={10} rx={2} transform={`rotate(4 29 ${surface + 20})`} />
    </g>
  );
}

type CoffeeBrewerName =
  | "french-press"
  | "chemex"
  | "kalita-wave"
  | "aeropress"
  | "cold-brew"
  | "pour-over";

const BREWER_LABELS: Record<CoffeeBrewerName, string> = {
  "french-press": "a French press",
  chemex: "a Chemex",
  "kalita-wave": "a Kalita Wave",
  aeropress: "an AeroPress",
  "cold-brew": "a cold-brew jar",
  "pour-over": "a pour-over dripper",
};

function coffeeBrewer(recipe: {
  name: string;
  method?: string;
}): CoffeeBrewerName {
  const name = recipe.name.toLowerCase();
  if (name.includes("cold brew")) return "cold-brew";
  if (name.includes("chemex")) return "chemex";
  if (name.includes("kalita")) return "kalita-wave";
  if (name.includes("aeropress") || name.includes("aero press")) {
    return "aeropress";
  }
  if (name.includes("french press") || recipe.method === "immersion") {
    return "french-press";
  }
  return "pour-over";
}

/** Coffee is shown as the brewer used, not as a finished cup. */
function CoffeeBrewer({
  brewer,
  size = 96,
  title,
  className,
}: {
  brewer: CoffeeBrewerName;
  size?: number;
  title?: string;
  className?: string;
}) {
  const id = useId();
  const coffee = liquidColor("coffee");
  const stroke = {
    stroke: "var(--ink)",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  if (brewer === "french-press") {
    const inner =
      "M18 26 H46 V63 Q46 70 39 70 H25 Q18 70 18 63 Z";
    return (
      <svg
        viewBox="0 0 64 80"
        width={size}
        height={(size * 80) / 64}
        role="img"
        aria-label={title ?? "French press"}
        className={cn("shrink-0 overflow-visible", className)}
      >
        <defs>
          <clipPath id={`${id}-press`}>
            <path d={inner} />
          </clipPath>
        </defs>
        <path d={inner} fill="var(--sunken)" opacity={0.55} />
        <g clipPath={`url(#${id}-press)`}>
          <rect x={0} y={42} width={64} height={30} fill={coffee} />
          <rect
            x={0}
            y={42}
            width={64}
            height={0.9}
            fill="white"
            opacity={0.45}
          />
        </g>
        <path
          d="M46 29 H52 Q58 29 58 35 V49 Q58 55 52 55 H46"
          fill="none"
          {...stroke}
        />
        <path
          d="M16 25 H48 V63 Q48 72 39 72 H25 Q16 72 16 63 Z"
          fill="none"
          {...stroke}
        />
        <path d="M32 7 V43" fill="none" {...stroke} />
        <path d="M23 7 H41" fill="none" {...stroke} />
        <path d="M14 19 H50 V25 H14 Z" fill="var(--surface)" {...stroke} />
        <path d="M21 43 H43" fill="none" {...stroke} />
        <path d="M24 45 H40" fill="none" {...stroke} />
      </svg>
    );
  }

  if (brewer === "chemex") {
    const inner =
      "M17 12 H47 L34 35 Q31 39 34 44 L43 63 Q45 70 37 71 H27 Q19 70 21 63 L30 44 Q33 39 30 35 Z";
    return (
      <svg
        viewBox="0 0 64 80"
        width={size}
        height={(size * 80) / 64}
        role="img"
        aria-label={title ?? "Chemex"}
        className={cn("shrink-0 overflow-visible", className)}
      >
        <defs>
          <clipPath id={`${id}-chemex`}>
            <path d={inner} />
          </clipPath>
        </defs>
        <path d={inner} fill="var(--sunken)" opacity={0.55} />
        <g clipPath={`url(#${id}-chemex)`}>
          <rect x={0} y={49} width={64} height={24} fill={coffee} />
          <rect
            x={0}
            y={49}
            width={64}
            height={0.9}
            fill="white"
            opacity={0.45}
          />
        </g>
        <path
          d="M14 10 H50 L36 35 Q33 39 36 44 L45 63 Q48 72 38 73 H26 Q16 72 19 63 L28 44 Q31 39 28 35 Z"
          fill="none"
          {...stroke}
        />
        <path d="M20 13 H44 L33 33 H31 Z" fill="var(--surface)" {...stroke} strokeWidth={1.2} />
        <path d="M35 38 q4 2 3 6" fill="none" stroke="var(--brand)" strokeWidth={1.4} strokeLinecap="round" />
        <rect x={24} y={35} width={16} height={7} rx={1.5} fill="var(--surface)" {...stroke} />
      </svg>
    );
  }

  if (brewer === "kalita-wave") {
    const serverInner =
      "M24 45 H40 L44 65 Q45 70 38 70 H26 Q19 70 20 65 Z";
    return (
      <svg
        viewBox="0 0 64 80"
        width={size}
        height={(size * 80) / 64}
        role="img"
        aria-label={title ?? "Kalita Wave"}
        className={cn("shrink-0 overflow-visible", className)}
      >
        <defs>
          <clipPath id={`${id}-kalita`}>
            <path d={serverInner} />
          </clipPath>
        </defs>
        <path d={serverInner} fill="var(--sunken)" opacity={0.55} />
        <g clipPath={`url(#${id}-kalita)`}>
          <rect x={0} y={53} width={64} height={18} fill={coffee} />
          <rect
            x={0}
            y={53}
            width={64}
            height={0.9}
            fill="white"
            opacity={0.45}
          />
        </g>
        <path d={serverInner} fill="none" {...stroke} />
        <path
          d="M16 20 H48 L43 38 Q42 43 36 43 H28 Q22 43 21 38 Z"
          fill="var(--surface)"
          {...stroke}
        />
        <path
          d="M19 22 q2 5 0 10 q-2 5 0 8 M45 22 q-2 5 0 10 q2 5 0 8"
          fill="none"
          {...stroke}
          strokeWidth={1.2}
        />
        <path d="M21 32 H43" fill="none" {...stroke} strokeWidth={1.2} />
        <path d="M32 43 V49" fill="none" {...stroke} />
        <path d="M12 20 H52" fill="none" {...stroke} />
      </svg>
    );
  }

  if (brewer === "aeropress") {
    const inner =
      "M19 26 H45 V58 Q45 63 38 63 H26 Q19 63 19 58 Z";
    return (
      <svg
        viewBox="0 0 64 80"
        width={size}
        height={(size * 80) / 64}
        role="img"
        aria-label={title ?? "AeroPress"}
        className={cn("shrink-0 overflow-visible", className)}
      >
        <defs>
          <clipPath id={`${id}-aeropress`}>
            <path d={inner} />
          </clipPath>
        </defs>
        <path d={inner} fill="var(--sunken)" opacity={0.55} />
        <g clipPath={`url(#${id}-aeropress)`}>
          <rect x={0} y={42} width={64} height={24} fill={coffee} />
          <rect
            x={0}
            y={42}
            width={64}
            height={0.9}
            fill="white"
            opacity={0.45}
          />
        </g>
        <path
          d="M16 22 H48 V58 Q48 65 40 65 H24 Q16 65 16 58 Z"
          fill="none"
          {...stroke}
        />
        <path
          d="M18 65 H46 L43 72 Q42 74 39 74 H25 Q22 74 21 72 Z"
          fill="var(--surface)"
          {...stroke}
        />
        <path
          d="M25 68 V72 M32 68 V73 M39 68 V72"
          fill="none"
          {...stroke}
          strokeWidth={1.1}
        />
        <path d="M32 4 V28" fill="none" {...stroke} />
        <path d="M21 4 H43" fill="none" {...stroke} />
        <rect
          x={20}
          y={28}
          width={24}
          height={6}
          rx={1.5}
          fill="var(--surface)"
          {...stroke}
        />
      </svg>
    );
  }

  if (brewer === "cold-brew") {
    const inner = "M19 22 H45 V66 Q45 72 38 72 H26 Q19 72 19 66 Z";
    return (
      <svg
        viewBox="0 0 64 80"
        width={size}
        height={(size * 80) / 64}
        role="img"
        aria-label={title ?? "Cold brew jar"}
        className={cn("shrink-0 overflow-visible", className)}
      >
        <defs>
          <clipPath id={`${id}-cold-brew`}>
            <path d={inner} />
          </clipPath>
        </defs>
        <path d={inner} fill="var(--sunken)" opacity={0.55} />
        <g clipPath={`url(#${id}-cold-brew)`}>
          <rect x={0} y={34} width={64} height={38} fill={coffee} />
          <rect
            x={0}
            y={34}
            width={64}
            height={0.9}
            fill="white"
            opacity={0.45}
          />
        </g>
        <path d={inner} fill="none" {...stroke} />
        <rect
          x={16}
          y={12}
          width={32}
          height={9}
          rx={1.5}
          fill="var(--surface)"
          {...stroke}
        />
        <path
          d="M26 40 H38 L36 60 H28 Z"
          fill="var(--surface)"
          opacity={0.75}
          {...stroke}
          strokeWidth={1.1}
        />
      </svg>
    );
  }

  const serverInner =
    "M24 43 H40 L44 65 Q45 70 38 70 H26 Q19 70 20 65 Z";
  return (
    <svg
      viewBox="0 0 64 80"
      width={size}
      height={(size * 80) / 64}
      role="img"
      aria-label={title ?? "Pour-over dripper"}
      className={cn("shrink-0 overflow-visible", className)}
    >
      <defs>
        <clipPath id={`${id}-pour-over`}>
          <path d={serverInner} />
        </clipPath>
      </defs>
      <path d={serverInner} fill="var(--sunken)" opacity={0.55} />
      <g clipPath={`url(#${id}-pour-over)`}>
        <rect x={0} y={52} width={64} height={19} fill={coffee} />
        <rect
          x={0}
          y={52}
          width={64}
          height={0.9}
          fill="white"
          opacity={0.45}
        />
      </g>
      <path d={serverInner} fill="none" {...stroke} />
      <path d="M18 41 H46 L36 17 H28 Z" fill="var(--surface)" {...stroke} />
      <path d="M22 30 H42" fill="none" {...stroke} />
      <path d="M32 41 V47" fill="none" {...stroke} />
    </svg>
  );
}

/**
 * A recipe's illustration. Cocktails use their glass with ingredients
 * layered by volume; coffee shows the brew method instead of a finished cup.
 * Unknown or missing cocktail glasses fall back to rocks.
 */
export function RecipeGlass({
  recipe,
  size,
  className,
}: {
  recipe: Pick<ResolvedRecipe, "name" | "type" | "glass" | "ingredients" | "method">;
  size?: number;
  className?: string;
}) {
  if (recipe.type === "coffee") {
    const brewer = coffeeBrewer(recipe);
    return (
      <CoffeeBrewer
        brewer={brewer}
        size={size}
        title={`${recipe.name} brewed in ${BREWER_LABELS[brewer]}`}
        className={className}
      />
    );
  }
  const glass = isGlassName(recipe.glass)
    ? recipe.glass
    : recipe.type === "mixer"
      ? "jar"
      : "rocks";
  return (
    <GlassFill
      glass={glass}
      layers={layersFor(recipe.ingredients)}
      size={size}
      title={`${recipe.name} in a ${glassLabel[glass].toLowerCase()} glass`}
      className={className}
    />
  );
}

export const glassNames = Object.keys(GLASSES) as GlassName[];

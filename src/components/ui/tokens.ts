/**
 * JS mirror of the colour tokens in app/theme/color.css, for places that
 * can't use Tailwind classes: icon `color` props (rendered as SVG
 * attributes, which don't resolve CSS variables), Recharts series, and the
 * Mantine theme. Keep the two files in sync.
 */
export const brand = {
  25: "#f6fbf9",
  50: "#eff8f5",
  100: "#d7efe7",
  200: "#b0decf",
  300: "#7fc5af",
  400: "#4da68c",
  500: "#2a8a70",
  600: "#17705a",
  700: "#125b4a",
  800: "#10493c",
  900: "#0d3b31",
  950: "#06241e",
} as const;

export const gray = {
  25: "#fcfcfb",
  50: "#f7f8f7",
  100: "#eff1f0",
  200: "#e3e6e4",
  300: "#cdd2cf",
  400: "#9ca59f",
  500: "#6b756f",
  600: "#4f5853",
  700: "#39413c",
  800: "#232a26",
  900: "#151a17",
  950: "#0b0f0d",
} as const;

export const gold = {
  50: "#fbf6ea",
  100: "#f5e8c7",
  400: "#d9a84a",
  500: "#c48f2c",
  600: "#a2731e",
} as const;

export const financed = {
  50: "#f4f0fb",
  500: "#8150c8",
  700: "#6b3fb0",
} as const;

export const semantic = {
  success: { 50: "#ecfdf3", 200: "#abefc6", 500: "#12b76a", 700: "#067647" },
  warning: { 50: "#fffaeb", 200: "#fedf89", 500: "#f79009", 700: "#b54708" },
  danger: { 50: "#fef3f2", 200: "#fecdca", 500: "#f04438", 700: "#b42318" },
  info: { 50: "#eff8ff", 200: "#b2ddff", 500: "#2e90fa", 700: "#175cd3" },
} as const;

/**
 * Categorical chart palette — fixed order, never cycled. Validated with the
 * dataviz palette checker on the light surface (lightness band, chroma
 * floor, CVD + normal-vision separation all pass). Slot 2 (gold) sits just
 * under 3:1 against white, so charts using it keep a legend with values.
 * A 7th series folds into "Other" rather than inventing a hue.
 */
export const chartPalette = [
  "#0f8466", // pine
  "#c9901a", // harvest gold
  "#3a6fd0", // blue
  "#d45f3a", // clay
  "#8150c8", // violet
  "#c4508f", // magenta
] as const;

/** Light tints paired index-for-index with `chartPalette` (legend chips). */
export const chartTints = [
  "#e8f5f0",
  "#fbf3e1",
  "#eaf0fb",
  "#fbece7",
  "#f1ebfa",
  "#faeaf3",
] as const;

/** Sequential (magnitude) ramp — one hue, light → dark. */
export const sequential = [
  brand[100],
  brand[200],
  brand[300],
  brand[500],
  brand[700],
] as const;

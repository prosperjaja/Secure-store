import { MantineColorsTuple } from "@mantine/core";

import { brand, gray } from "./tokens";

const tuple = (r: Record<number, string>): MantineColorsTuple => [
  r[50],
  r[100],
  r[200],
  r[300],
  r[400],
  r[500],
  r[600],
  r[700],
  r[800],
  r[900],
];

/** Mantine palettes backed by the design tokens. `gray` overrides
 *  Mantine's default so borders, placeholders and dividers match. */
export const colors: Record<string, MantineColorsTuple> = {
  brand: tuple(brand),
  gray: tuple(gray),
};

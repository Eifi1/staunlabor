/**
 * The text below the charcoal's play: `ActivecarbonModel`, `ActivecarbonComputed`, `ActivecarbonTrick`. The page holds the state
 * and the play, `activecarbon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LayerChart } from "./activecarbon-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The three exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["lung", "to_lung"],
    ["surface", "to_surface"],
    ["oilfilm", "to_oilfilm"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.activecarbon.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ActivecarbonModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.activecarbon.model.${key}`);
  const s = (key: string) => t(`experiments.activecarbon.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`S = \frac{2V}{w}`}
        reads={m("surface")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "m²/g" },
          { tex: "V", meaning: s("V"), unit: "cm³/g" },
          { tex: "w", meaning: s("w"), unit: "nm" },
        ]}
      />
      <p>{m("sticks")}</p>
      <Equation
        tex={String.raw`\theta = \frac{K\,c}{1 + K\,c}`}
        reads={m("langmuir")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta") },
          { tex: "K", meaning: s("K"), unit: "L/mg" },
          { tex: "c", meaning: s("c"), unit: "mg/L" },
        ]}
      />
      <p>{m("front")}</p>
      <p>{m("too_simple")}</p>
      <p>{m("not_all")}</p>
      <Neighbours />
    </>
  );
}

export function ActivecarbonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.activecarbon.computed.${key}`);
  const s = (key: string) => t(`experiments.activecarbon.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\partial y}{\partial t} &= k\,c\,(q - y) - \frac{k}{K}\,y \\[4pt] Q\,\frac{\partial c}{\partial x} &= -\frac{\partial y}{\partial t} \end{aligned}`}
        reads={c("equations")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "mg/g" },
          { tex: "q", meaning: s("q"), unit: "mg/g" },
          { tex: "c", meaning: s("c_here"), unit: "mg/L" },
          { tex: "k", meaning: s("k"), unit: "L/(mg·min)" },
          { tex: "K", meaning: s("K"), unit: "L/mg" },
          { tex: "Q", meaning: s("Q"), unit: "L/min" },
          { tex: "x", meaning: s("x"), unit: "g" },
          { tex: "t", meaning: s("t"), unit: "min" },
        ]}
      />
      <p>{c("solution")}</p>
      <p>{c("values")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ActivecarbonTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.activecarbon.sweet.${key}`);
  const s = (key: string) => t(`experiments.activecarbon.symbols.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("spoon")}</p>
      <p>{w("full")}</p>
      <Equation
        tex={String.raw`q = \frac{S\,M}{a\,N_\text{A}}`}
        reads={w("layer")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "mg/g" },
          { tex: "S", meaning: s("S"), unit: "m²/g" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "a", meaning: s("a"), unit: "nm²" },
          { tex: String.raw`N_\text{A}`, meaning: s("NA"), unit: "1/mol" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LayerChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("measured")}</p>
    </>
  );
}

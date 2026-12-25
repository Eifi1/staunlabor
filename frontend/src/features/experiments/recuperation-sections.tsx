/**
 * The text below the play of the braking that fills the battery: `RecuperationModel`, `RecuperationComputed`,
 * `RecuperationTrick`.
 *
 * Apart from `recuperation-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `recuperation-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { StopChart } from "./recuperation-views";

/** A symbol of the page's equations: how it is set, its words' key and its unit. */
const SYMBOLS = {
  height_energy: { tex: "E_h", key: "Eh", unit: "J" },
  mass: { tex: "m", key: "m", unit: "kg" },
  fall: { tex: "g", key: "g", unit: "m/s²" },
  height: { tex: "h", key: "h", unit: "m" },
  up: { tex: String.raw`E_\uparrow`, key: "Eup", unit: "J" },
  down: { tex: String.raw`E_\downarrow`, key: "Edown", unit: "J" },
  eta: { tex: String.raw`\eta`, key: "eta", unit: undefined },
  held: { tex: "F", key: "F", unit: "N" },
  way: { tex: "s", key: "s", unit: "m" },
  angle: { tex: String.raw`\alpha`, key: "alpha", unit: "°" },
  rolling: { tex: "c_R", key: "cR", unit: undefined },
  density: { tex: String.raw`\rho`, key: "rho", unit: "kg/m³" },
  drag: { tex: "c_w A", key: "cwA", unit: "m²" },
  speed: { tex: "v", key: "v", unit: "m/s" },
  power: { tex: "P", key: "P", unit: "W" },
  most: { tex: String.raw`P_\text{max}`, key: "Pmax", unit: "W" },
  share: { tex: "q", key: "q", unit: undefined },
  motion: { tex: "K", key: "K", unit: "J" },
  apart: { tex: "d", key: "d", unit: "m" },
};

/** The page's words, and an equation's legend from its symbols' names. */
function useWords() {
  const { t } = useTranslation();
  const legend = (...names: (keyof typeof SYMBOLS)[]) =>
    names.map((name) => {
      const { tex, key, unit } = SYMBOLS[name];
      return { tex, meaning: t(`experiments.recuperation.symbols.${key}`), unit };
    });
  return { w: (key: string) => t(`experiments.recuperation.${key}`), t, legend };
}

export function RecuperationModel() {
  const { w, legend } = useWords();
  return (
    <>
      <p>{w("model.intro")}</p>
      <Equation
        tex={String.raw`E_h = m\,g\,h`}
        reads={w("model.height")}
        symbols={legend("height_energy", "mass", "fall", "height")}
      />
      <Equation
        tex={String.raw`\begin{aligned} E_\uparrow &= \frac{E_h + F s}{\eta} \\[4pt] E_\downarrow &= \eta\,(E_h - F s) \end{aligned}`}
        reads={w("model.passes")}
        symbols={legend("up", "down", "height_energy", "held", "way", "eta")}
      />
      <Equation
        tex={String.raw`\begin{aligned} q &= \frac{E_\downarrow}{E_\uparrow} \\[4pt] &= \eta^2\,\frac{m g \sin\alpha - F}{m g \sin\alpha + F} \end{aligned}`}
        reads={w("model.share")}
        symbols={legend("share", "up", "down", "eta", "mass", "fall", "angle", "held")}
      />
      <p>{w("model.answer")}</p>
    </>
  );
}

export function RecuperationComputed() {
  const { w, legend } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} F = {}& c_R\,m g \cos\alpha \\ &+ \tfrac{1}{2}\,\rho\,c_w A\,v^2 \end{aligned}`}
        reads={w("computed.forces")}
        symbols={legend("held", "rolling", "mass", "fall", "angle", "density", "drag", "speed")}
      />
      <Equation
        tex={String.raw`\begin{gathered} P = \eta\,(m g \sin\alpha - F)\,v \\ P \le P_\text{max} \end{gathered}`}
        reads={w("computed.limit")}
        symbols={legend("power", "eta", "mass", "fall", "angle", "held", "speed", "most")}
      />
      <Equation
        tex={String.raw`\begin{gathered} q = \eta^2\,\frac{K}{K + F d} \\[4pt] K = \tfrac{1}{2}\,m v^2 \end{gathered}`}
        reads={w("computed.stops")}
        symbols={legend("share", "eta", "motion", "held", "apart", "mass", "speed")}
      />
      <p>{w("computed.values")}</p>
      <p>{w("computed.real")}</p>
      <p>{w("computed.left_out")}</p>
    </>
  );
}

export function RecuperationTrick() {
  const { w, t } = useWords();
  return (
    <>
      <p>{w("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StopChart />
        <figcaption className="text-center text-caption text-muted">{w("trick.caption")}</figcaption>
      </figure>
      <p>{w("sweet.same")}</p>
      <p>{w("sweet.measured")}</p>
      <p>
        {w("sweet.links")}{" "}
        <TextLink href={exhibitEntry("cruising").path}>{t("experiments.exhibits.cruising.title")}</TextLink>,{" "}
        <TextLink href={exhibitEntry("brakes").path}>{t("experiments.exhibits.brakes.title")}</TextLink>
      </p>
    </>
  );
}

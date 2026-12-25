/**
 * The text below the play of the voices across the lake: `NightsoundModel`, `NightsoundComputed`, `NightsoundTrick`. The
 * page holds the state and the play, `nightsound-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./nightsound-views";
import type { Setup } from "./simulate/nightsound";

/** How fast sound runs, by warmth and wind, and the circle it bends along. */
function BendEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.nightsound.model.${key}`);
  const s = (key: string) => t(`experiments.nightsound.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`c(\vartheta) = 331.3\ \tfrac{\text{m}}{\text{s}}\,\sqrt{1 + \frac{\vartheta}{273.15\,^\circ\text{C}}}`}
        reads={m("speed")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\vartheta`, meaning: s("theta"), unit: "°C" },
        ]}
      />
      <Equation
        tex={String.raw`g = \frac{c(\vartheta_H) - c(\vartheta_0) + w}{H}`}
        reads={m("gradient")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "1/s" },
          { tex: String.raw`\vartheta_H`, meaning: s("thetaH"), unit: "°C" },
          { tex: String.raw`\vartheta_0`, meaning: s("theta0"), unit: "°C" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{\cos\alpha}{c(z)} &= \text{const} \\ \Rightarrow\quad R &= \frac{c_0}{|g|} \end{aligned}`}
        reads={m("snell")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "c_0", meaning: s("c0"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** Where the shadow begins, which rays stay, and what staying gains. */
function ReachEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.nightsound.model.${key}`);
  const s = (key: string) => t(`experiments.nightsound.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`x_{\text{S}} = \sqrt{2Rh_1 - h_1^2} + \sqrt{2Rh_2 - h_2^2}`}
        reads={m("shadow")}
        symbols={[
          { tex: String.raw`x_{\text{S}}`, meaning: s("xS"), unit: "m" },
          { tex: "h_1", meaning: s("h1"), unit: "m" },
          { tex: "h_2", meaning: s("h2"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\cos\alpha_{\text{m}} = \frac{c(h_1)}{c(H)}`}
        reads={m("limit")}
        symbols={[{ tex: String.raw`\alpha_{\text{m}}`, meaning: s("alpham"), unit: "°" }]}
      />
      <Equation
        tex={String.raw`V = \frac{D\,\sin\alpha_{\text{m}}}{H}`}
        reads={m("gain")}
        symbols={[
          { tex: "V", meaning: s("V") },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Where to read on: sound kept by a slow layer of the sea, and by a wall it cannot pass. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["whalesong", "to_whalesong"],
    ["noisewall", "to_noisewall"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.nightsound.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function NightsoundModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.nightsound.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <BendEquations />
      <ReachEquations />
      <p>{m("measured")}</p>
      <Neighbours />
    </>
  );
}

export function NightsoundComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.nightsound.computed.${key}`);
  const s = (key: string) => t(`experiments.nightsound.symbols.${key}`);
  return (
    <>
      <p>{c("arcs")}</p>
      <Equation
        tex={String.raw`\sin\alpha(x) = \sin\alpha_1 - \frac{\cos\alpha_1}{c_1}\,g\,(x - x_1)`}
        reads={c("step")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\alpha_1`, meaning: s("alpha1"), unit: "°" },
          { tex: "c_1", meaning: s("c1"), unit: "m/s" },
          { tex: "x_1", meaning: s("x1"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "1/s" },
        ]}
      />
      <p>{c("search")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function NightsoundTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.nightsound.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.nightsound.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{s("back")}</p>
      <p>{s("clock")}</p>
    </>
  );
}

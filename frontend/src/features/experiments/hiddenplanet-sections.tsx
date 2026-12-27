/**
 * The text below the play of the planet in its star's glare: `HiddenplanetModel`, `HiddenplanetComputed`, `HiddenplanetTrick`.
 *
 * Apart from `hiddenplanet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `hiddenplanet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./hiddenplanet-views";

/** Standing exhibits on planets nobody photographs, and on the mirror with pushers. */
const KIN = ["transit", "wobble", "adaptivemirror"] as const;

/** How faint the planet is, and how far from its star. */
function PlanetEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hiddenplanet.model.${key}`);
  const s = (key: string) => t(`experiments.hiddenplanet.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} C &= \frac{p}{\pi} \left(\frac{r}{a}\right)^{2} \\ &\quad + \frac{B(T)}{B(T_\star)} \left(\frac{r}{R}\right)^{2} \\ B(T) &= \frac{1}{e^{T_\lambda/T} - 1} \end{aligned}`}
        reads={m("contrast")}
        symbols={[
          { tex: "C", meaning: s("C") },
          { tex: "p", meaning: s("p") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "B(T)", meaning: s("B") },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`T_\star`, meaning: s("Ts"), unit: "K" },
          { tex: String.raw`T_\lambda`, meaning: s("Tl"), unit: "K" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \theta &= \frac{a}{d} \\ q &= \frac{\theta\,D}{\lambda} \end{aligned}`}
        reads={m("widths")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "q", meaning: s("q") },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
    </>
  );
}

export function HiddenplanetModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hiddenplanet.model.${key}`);
  const s = (key: string) => t(`experiments.hiddenplanet.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PlanetEquations />
      <Equation
        tex={String.raw`G = \frac{8}{\pi\,(\pi\,q)^{3}}`}
        reads={m("glare")}
        symbols={[
          { tex: "G", meaning: s("G") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <Equation
        tex={String.raw`S = \pi \left(\frac{4\,h}{N\,\lambda}\right)^{2}`}
        reads={m("ripple")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "h", meaning: s("h"), unit: "nm" },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
        ]}
      />
      <Equation
        tex={String.raw`C \ge 10\,\frac{S}{s^{2}}`}
        reads={m("rule")}
        symbols={[
          { tex: "C", meaning: s("C") },
          { tex: "S", meaning: s("S") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>
        {m("kin")}{" "}
        {KIN.map((exhibit) => (
          <span key={exhibit}>
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>{" "}
          </span>
        ))}
      </p>
    </>
  );
}

export function HiddenplanetComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hiddenplanet.computed.${key}`);
  const s = (key: string) => t(`experiments.hiddenplanet.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} m &= 0.82 \left(1 - \frac{\sin u}{u}\right) \\ u &= 0.916\,q \end{aligned}`}
        reads={c("mask")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "u", meaning: s("u") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{c("picture")}</p>
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HiddenplanetTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.hiddenplanet.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("disc")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("even")}</p>
      <p>{w("next")}</p>
    </>
  );
}

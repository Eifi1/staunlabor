/**
 * The text below the falling chimney's play: `ChimneyfallModel`, `ChimneyfallComputed`, `ChimneyfallTrick`. The page
 * holds the state and the play, `chimneyfall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./chimneyfall-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The turn as one piece, and what it asks of each part and of the top. */
function TurnEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chimneyfall.model.${key}`);
  const s = (key: string) => t(`experiments.chimneyfall.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ddot\theta = \frac{3g}{2H}\,\sin\theta`}
        reads={m("turn")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\ddot\theta`, meaning: s("thetadd"), unit: "rad/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`a(x) = x H\,\ddot\theta = \tfrac{3}{2}\,x\;g\sin\theta`}
        reads={m("demand")}
        symbols={[
          { tex: "a(x)", meaning: s("a"), unit: "m/s²" },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <Equation
        tex={String.raw`\frac{a_{\downarrow}}{g} = \tfrac{3}{2}\sin^2\theta + 3\cos\theta\,(\cos\theta_0 - \cos\theta)`}
        reads={m("top")}
        symbols={[
          { tex: String.raw`a_{\downarrow}`, meaning: s("adown"), unit: "m/s²" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "rad" },
        ]}
      />
    </>
  );
}

/** The forces inside: the bending, the push along the axis, and both together at the front edge. */
function StressEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chimneyfall.model.${key}`);
  const s = (key: string) => t(`experiments.chimneyfall.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`M(x) = \tfrac{1}{4}\,m g H \sin\theta\; x\,(1 - x)^2`}
        reads={m("bending")}
        symbols={[
          { tex: "M(x)", meaning: s("M"), unit: "N·m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} &\frac{N(x)}{mg} = (1 - x) \\ &\quad \cdot \big[\tfrac{3}{2}(1 + x)(\cos\theta_0 - \cos\theta) \\ &\qquad - \cos\theta\big] \end{aligned}`}
        reads={m("along")}
        symbols={[{ tex: "N(x)", meaning: s("N"), unit: "N" }]}
      />
      <Equation
        tex={String.raw`\sigma(x) = \varrho\, g H \left(\frac{N(x)}{mg} + 6\,n\,\frac{M(x)}{mgH}\right)`}
        reads={m("edge")}
        symbols={[
          { tex: String.raw`\sigma(x)`, meaning: s("sigma"), unit: "Pa" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "n", meaning: s("n") },
        ]}
      />
    </>
  );
}

/** Where to read on: the point of the rod that needs no help, and why size alone breaks things. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["sweetspot", "to_sweetspot"],
    ["scaling", "to_scaling"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.chimneyfall.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ChimneyfallModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chimneyfall.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <TurnEquations />
      <p>{m("inside")}</p>
      <StressEquations />
      <p>{m("where")}</p>
      <p>{m("size")}</p>
      <Neighbours />
    </>
  );
}

export function ChimneyfallComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.chimneyfall.computed.${key}`);
  const s = (key: string) => t(`experiments.chimneyfall.symbols.${key}`);
  return (
    <>
      <p>{c("whole")}</p>
      <Equation
        tex={String.raw`\begin{aligned} &a^2\!\left(\tfrac{a}{3} + b\right)\ddot\theta_1 + \tfrac{ab^2}{2}\cos\delta\;\ddot\theta_2 \\ &\quad = g a\!\left(\tfrac{a}{2} + b\right)\sin\theta_1 - \tfrac{ab^2}{2}\sin\delta\;\dot\theta_2^2 \\[4pt] &\tfrac{ab^2}{2}\cos\delta\;\ddot\theta_1 + \tfrac{b^3}{3}\,\ddot\theta_2 \\ &\quad = g\,\tfrac{b^2}{2}\sin\theta_2 + \tfrac{ab^2}{2}\sin\delta\;\dot\theta_1^2 \end{aligned}`}
        reads={c("pieces")}
        symbols={[
          { tex: String.raw`\theta_1,\ \theta_2`, meaning: s("theta12"), unit: "rad" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: "a,\\ b", meaning: s("ab"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChimneyfallTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.chimneyfall.sweet.trick")}</p>
      <p>{t("experiments.chimneyfall.sweet.bend")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.chimneyfall.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.chimneyfall.sweet.size")}</p>
    </>
  );
}

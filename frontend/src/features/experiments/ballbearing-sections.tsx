/**
 * The text below the play of the ball bearing: `BallbearingModel`, `BallbearingComputed`, `BallbearingTrick`.
 *
 * Apart from `ballbearing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `ballbearing-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./ballbearing-views";
import { exhibitEntry } from "./exhibits";

/** A part's words by key, and the symbols' meanings. */
function useWords(part: "model" | "computed" | "sweet") {
  const { t } = useTranslation();
  return {
    w: (key: string) => t(`experiments.ballbearing.${part}.${key}`),
    s: (key: string) => t(`experiments.ballbearing.symbols.${key}`),
  };
}

/** The rolling: the ball's middle, the cage's turns, a ball's own. */
function RollingEquations() {
  const { w, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`v_M = \frac{v}{2} = \frac{\pi\,n\,(D - d)}{2}`}
        reads={w("middle")}
        symbols={[
          { tex: "v_M", meaning: s("vM"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} n_K &= \frac{v_M}{\pi D} = \frac{n}{2} \left(1 - \frac{d}{D}\right) \\ n_K' &= \frac{n}{2} \left(1 + \frac{d}{D}\right) \end{aligned}`}
        reads={w("cage")}
        symbols={[
          { tex: "n_K", meaning: s("nK"), unit: "1/s" },
          { tex: "n_K'", meaning: s("nKo"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`n_B = \frac{n\,D}{2\,d} \left(1 - \frac{d^2}{D^2}\right)`}
        reads={w("spin")}
        symbols={[{ tex: "n_B", meaning: s("nB"), unit: "1/s" }]}
      />
    </>
  );
}

export function BallbearingModel() {
  const { t } = useTranslation();
  const { w, s } = useWords("model");
  return (
    <>
      <p>{w("intro")}</p>
      <RollingEquations />
      <Equation
        tex={String.raw`\begin{aligned} Q &= Q_0 \cos^{3/2}\psi \\ F &= \textstyle\sum Q \cos\psi \end{aligned}`}
        reads={w("load")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "N" },
          { tex: "Q_0", meaning: s("Q0"), unit: "N" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: "F", meaning: s("F"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`M = \mu\,F\,r`}
        reads={w("moment")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "N·m" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} M\,t &= \tfrac{1}{2}\,m\,R^2 \cdot 2\pi n \\ t &= \frac{\pi\,n\,R^2}{\mu\,g\,r} \end{aligned}`}
        reads={w("coast")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>
        {w("kin")}{" "}
        <TextLink href={exhibitEntry("planetary").path}>{t("experiments.exhibits.planetary.title")}</TextLink>{" "}
        <TextLink href={exhibitEntry("flywheel").path}>{t("experiments.exhibits.flywheel.title")}</TextLink>
      </p>
    </>
  );
}

export function BallbearingComputed() {
  const { w } = useWords("computed");
  return (
    <>
      <p>{w("bearing")}</p>
      <p>{w("direct")}</p>
      <p>{w("friction")}</p>
      <p>{w("left_out")}</p>
    </>
  );
}

export function BallbearingTrick() {
  const { w } = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("circle")}</p>
      <p>{w("sliding")}</p>
    </>
  );
}

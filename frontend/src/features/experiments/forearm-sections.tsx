/**
 * The text below the forearm's play: `ForearmModel`, `ForearmComputed`, `ForearmTrick`.
 *
 * Apart from `forearm-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `forearm-views.tsx` the drawings.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.forearm.${part}.${key}`),
    s: (key: string) => t(`experiments.forearm.symbols.${key}`),
  };
}

/** Other exhibits this one leans on: the muscle's own speed, and force for way with ropes. */
const NEAR: readonly Exhibit[] = ["muscle", "pulleys"];

/** The law of the lever, and the muscle's lever arm. */
function LeverEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`F\,r = (m\,L + m_\mathrm{A}\,c)\,g\,\sin\theta`}
        reads={m("lever")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`m_\mathrm{A}`, meaning: s("mA"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} r &= \frac{a\,h\,\sin\theta}{\ell} \\[4pt] \ell &= \sqrt{a^2 + h^2 - 2\,a\,h\cos\theta} \end{aligned}`}
        reads={m("arm")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("angle")}</p>
    </>
  );
}

/** What the joint bears, and the work on both sides. */
function JointEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`\vec F_\mathrm{G} + \vec F + (m + m_\mathrm{A})\,\vec g = 0`}
        reads={m("joint")}
        symbols={[
          { tex: String.raw`\vec F_\mathrm{G}`, meaning: s("FG"), unit: "N" },
          { tex: String.raw`\vec F`, meaning: s("F"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`m_\mathrm{A}`, meaning: s("mA"), unit: "kg" },
          { tex: String.raw`\vec g`, meaning: s("gvec"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} W &= \int_{\ell_{30}}^{\ell_{150}} F\,\mathrm{d}\ell \\ &= (m\,L + m_\mathrm{A}\,c)\,g \\ &\quad\cdot (\cos 30° - \cos 150°) \end{aligned}`}
        reads={m("work")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\ell_{30},\ \ell_{150}`, meaning: s("l2"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`m_\mathrm{A}`, meaning: s("mA"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
    </>
  );
}

export function ForearmModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <LeverEquations />
      <JointEquations />
      <p>{m("shares")}</p>
      <p>{m("borelli")}</p>
      <p>
        {m("links")}{" "}
        {NEAR.map((exhibit, i) => (
          <span key={exhibit}>
            {i > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function ForearmComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`F = (m\,L + m_\mathrm{A}\,c)\,g\,\frac{\ell}{a\,h}`}
        reads={m("pull")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`m_\mathrm{A}`, meaning: s("mA"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("assumed")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function ForearmTrick({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.forearm.sweet.bargain")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1" data-no-dock>
        {children}
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.forearm.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.forearm.sweet.farther")}</p>
    </>
  );
}

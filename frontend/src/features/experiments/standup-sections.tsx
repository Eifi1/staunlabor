/**
 * The text below the chair's play: `StandupModel`, `StandupComputed`, `StandupTrick`. The page holds the state and the
 * play, `standup-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/standup";
import { JointChart } from "./standup-views";

/** The centre of mass, where it has to be, and the lean and the speed that bring it there. */
function CentreEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.standup.model.${key}`);
  const s = (key: string) => t(`experiments.standup.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} x = \frac{m_1 x_1 + m_2 x_2 + \dots}{m_1 + m_2 + \dots} \\ 0 \le x \le L_{\text{F}} \end{gathered}`}
        reads={m("centre")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`m_1, m_2`, meaning: s("masses"), unit: "kg" },
          { tex: String.raw`x_1, x_2`, meaning: s("places"), unit: "m" },
          { tex: String.raw`L_{\text{F}}`, meaning: s("foot"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x &= x_0 + b\,\sin\theta \\ \Rightarrow\ \sin\theta_{\min} &= \frac{-x_0}{b} \end{aligned}`}
        reads={m("lean")}
        symbols={[
          { tex: "x_0", meaning: s("x0"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("feet")}</p>
      <Equation
        tex={String.raw`x + v\,\sqrt{\frac{l}{g}} \ge 0`}
        reads={m("swing")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("measured")}</p>
    </>
  );
}

/** The moments that hold hip and knee, and their sum, without the lean in it. */
function JointEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.standup.model.${key}`);
  const s = (key: string) => t(`experiments.standup.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`M_{\text{H}} = \tfrac12\,g\,m_{\text{T}}\,h\,\sin\theta`}
        reads={m("hip")}
        symbols={[
          { tex: String.raw`M_{\text{H}}`, meaning: s("hip"), unit: "N·m" },
          { tex: String.raw`m_{\text{T}}`, meaning: s("trunk"), unit: "kg" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`M_{\text{H}} + M_{\text{K}} = \tfrac12\,g\left(m_{\text{S}}\,k + m_{\text{T}}\,\ell\right)\cos\tau`}
        reads={m("sum")}
        symbols={[
          { tex: String.raw`M_{\text{K}}`, meaning: s("knee"), unit: "N·m" },
          { tex: String.raw`m_{\text{S}}`, meaning: s("thighs"), unit: "kg" },
          { tex: "k", meaning: s("k"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("thigh"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "°" },
        ]}
      />
      <p>{m("searched")}</p>
    </>
  );
}

/** Where to read on: a muscle close to its joint, and another thing that must keep its weight over its foot. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["forearm", "to_forearm"],
    ["crane", "to_crane"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.standup.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function StandupModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.standup.model.intro")}</p>
      <CentreEquations />
      <JointEquations />
      <Neighbours />
    </>
  );
}

export function StandupComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.standup.computed.${key}`);
  const s = (key: string) => t(`experiments.standup.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\ddot x = \frac{g}{l}\,x, \qquad v_{\min} = -x\,\sqrt{\frac{g}{l}}`}
        reads={c("stick")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\ddot x`, meaning: s("acceleration"), unit: "m/s²" },
          { tex: String.raw`v_{\min}`, meaning: s("vmin"), unit: "m/s" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("shares")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StandupTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.standup.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <JointChart start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("load")}</p>
      <p>{w("answer")}</p>
    </>
  );
}

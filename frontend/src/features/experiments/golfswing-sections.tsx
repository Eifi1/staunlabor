/**
 * The text below the play of the club that takes the swing: `GolfswingModel`, `GolfswingComputed`, `GolfswingTrick`.
 *
 * Apart from `golfswing-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `golfswing-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { EnergyChart } from "./golfswing-views";
import { run, type Swing } from "./simulate/golfswing";

/** The exhibits next to this one, each with why. */
const NEAR: readonly Exhibit[] = ["whipcrack", "trebuchet", "chaos"];

/** This page's words of one part. */
function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.golfswing.${part}.${key}`);
}

/** The symbols several formulas name. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    arm: { tex: String.raw`\theta_1`, meaning: s("arm"), unit: "rad" },
    wrist: { tex: String.raw`\theta_2`, meaning: s("wrist"), unit: "rad" },
    armRate: { tex: String.raw`\dot\theta_1`, meaning: s("arm_rate"), unit: "rad/s" },
    armGain: { tex: String.raw`\ddot\theta_1`, meaning: s("arm_gain"), unit: "rad/s²" },
    club: { tex: "J", meaning: s("club"), unit: "kg·m²" },
    coupling: { tex: "k", meaning: s("coupling"), unit: "kg·m²" },
    clubWeight: { tex: "G_2", meaning: s("club_weight"), unit: "N·m" },
    shoulder: { tex: "M_S", meaning: s("shoulder"), unit: "N·m" },
    push: { tex: "M_H", meaning: s("push"), unit: "N·m" },
  };
}

/** What holds the club, and the energy's balance. */
function DrivenEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const of = useSymbols();
  return (
    <>
      <p>{m("hold")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M ={}& (J + k\cos\theta_2)\,\ddot\theta_1 \\ &+ k\sin\theta_2\;\dot\theta_1^{\,2} \\ &+ G_2\cos(\theta_1 + \theta_2) \end{aligned}`}
        reads={m("hold_reads")}
        symbols={[
          { tex: "M", meaning: s("holding"), unit: "N·m" },
          of.club,
          of.coupling,
          of.arm,
          of.wrist,
          of.armRate,
          of.armGain,
          of.clubWeight,
        ]}
      />
      <p>{m("free")}</p>
      <Equation
        tex={String.raw`\begin{aligned} E_1 + E_2 ={}& M_S\,\Delta\theta_1 \\ &+ M_H\,\Delta\theta_2 + W_G \end{aligned}`}
        reads={m("energy_reads")}
        symbols={[
          { tex: "E_1", meaning: s("arm_energy"), unit: "J" },
          { tex: "E_2", meaning: s("club_energy"), unit: "J" },
          of.shoulder,
          of.push,
          { tex: String.raw`\Delta\theta_1`, meaning: s("arm_turned"), unit: "rad" },
          { tex: String.raw`\Delta\theta_2`, meaning: s("wrist_turned"), unit: "rad" },
          { tex: "W_G", meaning: s("gravity"), unit: "J" },
        ]}
      />
      <p>{m("push")}</p>
    </>
  );
}

/** White's swing that nothing drives. */
function CoastEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const lengths = [
    { tex: "m_1", meaning: s("arm_mass"), unit: "kg" },
    { tex: "m_2", meaning: s("head_mass"), unit: "kg" },
    { tex: "L_1", meaning: s("arm_length"), unit: "m" },
    { tex: "L_2", meaning: s("club_length"), unit: "m" },
  ];
  return (
    <>
      <p>{m("coast")}</p>
      <Equation
        tex={String.raw`\begin{gathered} I\,\omega^2 = m_1 L_1^2\,\omega_1^2 + m_2 L^2\,\omega_2^2 \\ I\,\omega = m_1 L_1^2\,\omega_1 + m_2 L^2\,\omega_2 \\ L = L_1 + L_2 \end{gathered}`}
        reads={m("coast_reads")}
        symbols={[
          { tex: "I", meaning: s("inertia"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("together"), unit: "rad/s" },
          { tex: String.raw`\omega_1`, meaning: s("arm_after"), unit: "rad/s" },
          { tex: String.raw`\omega_2`, meaning: s("club_after"), unit: "rad/s" },
          ...lengths,
        ]}
      />
      <Equation
        tex={String.raw`m_2 = \frac{m_1}{2\,(1 + \cos\theta)}\,\frac{L_1}{L_2}`}
        reads={m("stop_reads")}
        symbols={[{ tex: String.raw`\theta`, meaning: s("cock"), unit: "rad" }, ...lengths]}
      />
      <p>{m("coast_real")}</p>
    </>
  );
}

export function GolfswingModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <DrivenEquations />
      <CoastEquations />
    </>
  );
}

export function GolfswingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const of = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} A\,\ddot\theta_1 + B\,\ddot\theta_2 ={}& M_S - G_1\cos\theta_1 \\ &- G_2\cos(\theta_1 + \theta_2) \\ &+ k\sin\theta_2\,(2\dot\theta_1 + \dot\theta_2)\,\dot\theta_2 \\ B\,\ddot\theta_1 + J\,\ddot\theta_2 ={}& M_H - k\sin\theta_2\;\dot\theta_1^{\,2} \\ &- G_2\cos(\theta_1 + \theta_2) \end{aligned}`}
        reads={c("system_reads")}
        symbols={[
          of.arm,
          of.wrist,
          of.armRate,
          of.armGain,
          { tex: String.raw`\dot\theta_2`, meaning: s("wrist_rate"), unit: "rad/s" },
          { tex: String.raw`\ddot\theta_2`, meaning: s("wrist_gain"), unit: "rad/s²" },
          { tex: "A", meaning: s("whole"), unit: "kg·m²" },
          { tex: "B", meaning: s("both"), unit: "kg·m²" },
          of.club,
          of.coupling,
          { tex: "G_1", meaning: s("arm_weight"), unit: "N·m" },
          of.clubWeight,
          of.shoulder,
          of.push,
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GolfswingTrick({ start }: { start: Swing | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const swung = useMemo(() => (start ? run(start) : null), [start]);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("handover")}</p>
      {swung && (
        <figure className="mx-auto w-full max-w-2xl space-y-1" data-no-dock>
          <EnergyChart swung={swung} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("early")}</p>
      <p>{w("near")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {NEAR.map((id) => (
          <li key={id}>
            <TextLink href={exhibitEntry(id).path}>{t(`experiments.exhibits.${id}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * The text below the play on the two discs pressed together: `SpinupModel`, `SpinupComputed`, `SpinupTrick`. The page holds the state
 * and the play, `spinup-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Discs } from "./simulate/spinup";
import { PowerChart } from "./spinup-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.spinup.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    first: { tex: "I_1", meaning: s("I1"), unit: "kg·m²" },
    second: { tex: "I_2", meaning: s("I2"), unit: "kg·m²" },
    firstSpeed: { tex: String.raw`\omega_1`, meaning: s("w1"), unit: "rad/s" },
    secondSpeed: { tex: String.raw`\omega_2`, meaning: s("w2"), unit: "rad/s" },
    common: { tex: String.raw`\omega`, meaning: s("w"), unit: "rad/s" },
    heat: { tex: "Q", meaning: s("Q"), unit: "J" },
    torque: { tex: "T", meaning: s("T"), unit: "N·m" },
    radius: { tex: "R", meaning: s("R"), unit: "m" },
  };
}

/** The moment of inertia, and the speed the two end up with. */
function SpeedEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`I = \tfrac{1}{2}\,m\,R^2`}
        reads={m("inertia")}
        symbols={[{ tex: "I", meaning: s("I"), unit: "kg·m²" }, { tex: "m", meaning: s("m"), unit: "kg" }, by.radius]}
      />
      <Equation
        tex={String.raw`I_1\omega_1 + I_2\omega_2 = (I_1 + I_2)\,\omega`}
        reads={m("common")}
        symbols={[by.first, by.second, by.firstSpeed, by.secondSpeed, by.common]}
      />
    </>
  );
}

/** The heat, and its share when the second disc stood still. */
function HeatEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`Q = \frac{I_1 I_2}{2\,(I_1 + I_2)}\,(\omega_1 - \omega_2)^2`}
        reads={m("heat")}
        symbols={[by.heat, by.first, by.second, by.firstSpeed, by.secondSpeed]}
      />
      <Equation
        tex={String.raw`\frac{Q}{E} = \frac{I_2}{I_1 + I_2}`}
        reads={m("share")}
        symbols={[by.heat, { tex: "E", meaning: s("E"), unit: "J" }, by.first, by.second]}
      />
    </>
  );
}

/** The friction's torque, and how long it needs. */
function GripEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`T = \tfrac{2}{3}\,\mu\,F\,R`}
        reads={m("torque")}
        symbols={[
          by.torque,
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "F", meaning: s("F"), unit: "N" },
          by.radius,
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{I_1 I_2}{I_1 + I_2}\,\frac{|\omega_1 - \omega_2|}{T}`}
        reads={m("time")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          by.first,
          by.second,
          by.firstSpeed,
          by.secondSpeed,
          by.torque,
        ]}
      />
    </>
  );
}

export function SpinupModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <SpeedEquations />
      <p>{m("lost")}</p>
      <HeatEquations />
      <p>{m("numbers")}</p>
      <GripEquations />
      <p>{m("grip")}</p>
      <p>{m("engine")}</p>
      <p>{m("warm")}</p>
    </>
  );
}

export function SpinupComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I_1\,\frac{d\omega_1}{dt} &= -T \\[4pt] I_2\,\frac{d\omega_2}{dt} &= +T \end{aligned}`}
        reads={c("system")}
        symbols={[
          by.first,
          by.second,
          { tex: String.raw`\omega_1,\ \omega_2`, meaning: c("speeds"), unit: "rad/s" },
          by.torque,
        ]}
      />
      <Equation
        tex={String.raw`Q = T\,\varphi`}
        reads={c("slip")}
        symbols={[by.heat, by.torque, { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" }]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function SpinupTrick({ discs }: { discs: Discs | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("grip")}</p>
      {discs && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PowerChart discs={discs} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("less")}</p>
      <p>
        {w("ballistic")}{" "}
        <TextLink href={exhibitEntry("ballistic").path}>{t("experiments.exhibits.ballistic.title")}</TextLink>
      </p>
    </>
  );
}

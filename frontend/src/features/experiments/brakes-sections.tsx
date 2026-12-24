/**
 * The text below the braking page's play: `BrakesModel`, `BrakesComputed`, `BrakesTrick`.
 *
 * Apart from `brakes-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `brakes-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./brakes-views";
import { figures, type Cars } from "./simulate/brakes";

/** The two ways, and the speed left where the slower car stands. */
function WayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.brakes.model.${key}`);
  const s = (key: string) => t(`experiments.brakes.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`s_r = v\,t`}
        reads={m("reaction")}
        symbols={[
          { tex: "s_r", meaning: s("sr"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("energy_intro")}</p>
      <Equation
        tex={String.raw`\tfrac{1}{2}\,m\,v^2 = \mu\,m\,g\,s_b \quad\Rightarrow\quad s_b = \frac{v^2}{2\,\mu\,g}`}
        reads={m("energy")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "s_b", meaning: s("sb"), unit: "m" },
        ]}
      />
      <p>{m("energy_numbers")}</p>
      <p>{m("rest_intro")}</p>
      <Equation
        tex={String.raw`v_r^2 = v_2^2 - v_1^2 + 2\,\mu\,g\,t\,(v_2 - v_1)`}
        reads={m("rest")}
        symbols={[
          { tex: "v_r", meaning: s("vr"), unit: "m/s" },
          { tex: "v_1", meaning: s("v1"), unit: "m/s" },
          { tex: "v_2", meaning: s("v2"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("rest_numbers")}</p>
    </>
  );
}

/** Where the grip comes from: the slip, and the curve over it. */
function GripEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.brakes.model.${key}`);
  const s = (key: string) => t(`experiments.brakes.symbols.${key}`);
  return (
    <>
      <p>{m("slip_intro")}</p>
      <Equation
        tex={String.raw`\kappa = 1 - \frac{\omega\,R}{v}`}
        reads={m("slip")}
        symbols={[
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\mu = D \sin\bigl(C \arctan\varphi\bigr), \qquad \varphi = B\kappa - E\,\bigl(B\kappa - \arctan B\kappa\bigr)`}
        reads={m("grip")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "B", meaning: s("B") },
          { tex: "C", meaning: s("C") },
          { tex: "D", meaning: s("D") },
          { tex: "E", meaning: s("E") },
        ]}
      />
      <p>{m("grip_numbers")}</p>
      <p>{m("antilock")}</p>
    </>
  );
}

export function BrakesModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.brakes.model.intro")}</p>
      <WayEquations />
      <GripEquations />
    </>
  );
}

export function BrakesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.brakes.computed.${key}`);
  const s = (key: string) => t(`experiments.brakes.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`x(\tau) = v\,t + v\,(\tau - t) - \tfrac{1}{2}\,\mu\,g\,(\tau - t)^2, \qquad t \le \tau \le t + \frac{v}{\mu\,g}`}
        reads={c("way")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`C \arctan\varphi(\kappa^*) = \frac{\pi}{2} \quad\Rightarrow\quad \varphi(\kappa^*) = \tan\frac{\pi}{2\,C}`}
        reads={c("best")}
        symbols={[
          { tex: String.raw`\kappa^*`, meaning: s("best") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "C", meaning: s("C") },
        ]}
      />
      <p>{c("left_out")}</p>
      <p>{c("cautious")}</p>
    </>
  );
}

export function BrakesTrick({ cars }: { cars: Cars | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.brakes.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {cars && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView cars={cars} shown={figures(cars)} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("reaction")}</p>
      <p>{w("double")}</p>
    </>
  );
}

/**
 * The text below the play of the silver atoms between the magnets: `SpinModel`, `SpinComputed`,
 * `SpinTrick`.
 *
 * Apart from `spin-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `spin-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { GRADIENT_T_CM, OVEN_C } from "./simulate/spin";
import { AngleChart, DensityChart } from "./spin-views";

/** The symbols' words. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.spin.symbols.${key}`);
}

/** The push, and how far aside it carries an atom. */
function DeflectionEquations() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.spin.model.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`F = \pm\,\mu_B\,\frac{\mathrm{d}B}{\mathrm{d}z}`}
        reads={m("push")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\mu_B`, meaning: s("mu"), unit: "J/T" },
          { tex: String.raw`\mathrm{d}B/\mathrm{d}z`, meaning: s("G"), unit: "T/m" },
        ]}
      />
      <p>{m("push_numbers")}</p>
      <Equation
        tex={String.raw`z = \frac{1}{2}\,\frac{F}{m}\left(\frac{L}{v}\right)^2`}
        reads={m("aside")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("aside_numbers")}</p>
    </>
  );
}

export function SpinModel() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.spin.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <DeflectionEquations />
      <p>{m("chain")}</p>
      <Equation
        tex={String.raw`P = \cos^2\frac{\theta}{2}`}
        reads={m("angle")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AngleChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.spin.angle.caption")}</figcaption>
      </figure>
      <p>{m("angle_numbers")}</p>
      <p>{m("real_chain")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function SpinComputed() {
  const { t } = useTranslation();
  const s = useSymbols();
  const c = (key: string) => t(`experiments.spin.computed.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`v = \sqrt{\frac{2kT}{m}\,x}\,,\qquad x = -\ln(u_1\,u_2)`}
        reads={c("speed")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "x", meaning: s("x") },
          { tex: "u_1, u_2", meaning: s("u") },
        ]}
      />
      <p>{c("speed_numbers")}</p>
      <Equation
        tex={String.raw`P_2 = e^{-a}\,,\quad P_\infty = \frac{1 - e^{-a}}{a}\,,\quad a = \frac{F\,L^2}{4kT\,w}`}
        reads={c("middle")}
        symbols={[
          { tex: "P_2", meaning: s("P2") },
          { tex: String.raw`P_\infty`, meaning: s("Pinf") },
          { tex: "a", meaning: s("a") },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "w", meaning: s("w"), unit: "m" },
        ]}
      />
      <p>{c("middle_numbers")}</p>
      <p>{c("random")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SpinTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.spin.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DensityChart gradient={GRADIENT_T_CM} oven={OVEN_C} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.spin.density.caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("asked")}</p>
    </>
  );
}

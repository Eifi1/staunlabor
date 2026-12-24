/**
 * The text below the caesium fountain's play: `AtomclockModel`, `AtomclockComputed`,
 * `AtomclockTrick`.
 *
 * Apart from `atomclock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `atomclock-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { FringeChart } from "./atomclock-views";
import type { Setup } from "./simulate/atomclock";

/** The symbols' words. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.atomclock.symbols.${key}`);
}

/** The toss and the fringes. */
function FringeEquations() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.atomclock.model.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`T = 2\sqrt{\frac{2h}{g}}`}
        reads={m("toss")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("toss_numbers")}</p>
      <Equation
        tex={String.raw`P = \cos^2(\pi\,\delta\,T)\,,\qquad \Delta\nu = \frac{1}{2T}`}
        reads={m("fringe")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "Hz" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`\Delta\nu`, meaning: s("width"), unit: "Hz" },
        ]}
      />
      <p>{m("fringe_numbers")}</p>
    </>
  );
}

export function AtomclockModel() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.atomclock.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <FringeEquations />
      <p>{m("chance")}</p>
      <Equation
        tex={String.raw`\sigma = \frac{1}{\pi}\,\frac{\Delta\nu}{\nu_0}\,\frac{1}{\sqrt{N\,n}}`}
        reads={m("error")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: String.raw`\Delta\nu`, meaning: s("width"), unit: "Hz" },
          { tex: String.raw`\nu_0`, meaning: s("nu0"), unit: "Hz" },
          { tex: "N", meaning: s("N") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("error_numbers")}</p>
      <p>{m("real")}</p>
      <Equation
        tex={String.raw`\frac{\Delta\nu_h}{\nu_0} = \frac{g\,H}{c^2}`}
        reads={m("height")}
        symbols={[
          { tex: String.raw`\Delta\nu_h`, meaning: s("shift"), unit: "Hz" },
          { tex: String.raw`\nu_0`, meaning: s("nu0"), unit: "Hz" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("height_numbers")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function AtomclockComputed() {
  const { t } = useTranslation();
  const s = useSymbols();
  const c = (key: string) => t(`experiments.atomclock.computed.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`P_1 = \left(\frac{b}{\Omega}\right)^{2}\sin^2\frac{\Omega\tau}{2}\,,\quad \Omega = \sqrt{b^2 + (2\pi\delta)^2}\,,\quad b = \frac{\pi}{\tau}`}
        reads={c("one")}
        symbols={[
          { tex: "P_1", meaning: s("P1") },
          { tex: "b", meaning: s("b"), unit: "rad/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`P_2 = 4\left(\frac{b}{\Omega}\right)^{2}\sin^2\frac{\Omega\tau}{2}\left[\cos\frac{\Omega\tau}{2}\cos(\pi\delta F) - \frac{2\pi\delta}{\Omega}\sin\frac{\Omega\tau}{2}\sin(\pi\delta F)\right]^2`}
        reads={c("two")}
        symbols={[
          { tex: "P_2", meaning: s("P2") },
          { tex: "b", meaning: s("b_half"), unit: "rad/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "Hz" },
          { tex: "F", meaning: s("F"), unit: "s" },
        ]}
      />
      <p>{c("flashes")}</p>
      <p>{c("clock")}</p>
      <p>{c("random")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AtomclockTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.atomclock.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <FringeChart setup={setup} both />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("numbers")}</p>
      <p>{w("neighbour")}</p>
    </>
  );
}

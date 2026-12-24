/**
 * The text below the laser cooling's play: `LasercoolingModel`, `LasercoolingComputed`, `LasercoolingTrick`.
 *
 * Apart from `lasercooling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `lasercooling-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./lasercooling-views";
import type { Setup } from "./simulate/lasercooling";

/** One photon's push, how many an atom takes, and what two facing beams come to. */
function PushEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lasercooling.model.${key}`);
  const s = (key: string) => t(`experiments.lasercooling.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`v_r = \frac{\hbar k}{m}, \qquad k = \frac{2\pi}{\lambda}`}
        reads={m("kick")}
        symbols={[
          { tex: "v_r", meaning: s("vr"), unit: "m/s" },
          { tex: String.raw`\hbar`, meaning: s("hbar"), unit: "J·s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{m("kick_numbers")}</p>
      <Equation
        tex={String.raw`R(\Delta) = \frac{\Gamma}{2} \cdot \frac{s}{1 + 6s + 4\Delta^2/\Gamma^2}`}
        reads={m("rate")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "1/s" },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "1/s" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "1/s" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{m("line")}</p>
      <Equation
        tex={String.raw`a(v) = v_r\,\bigl[R(\delta - kv) - R(\delta + kv)\bigr]`}
        reads={m("push")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "1/s" },
        ]}
      />
      <p>{m("doppler")}</p>
    </>
  );
}

/** The friction of a slow atom and where it comes to a balance with the random kicks. */
function BalanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lasercooling.model.${key}`);
  const s = (key: string) => t(`experiments.lasercooling.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} a \approx -\frac{v}{\tau} \\[4pt] \frac{1}{\tau} = \frac{4\hbar k^2}{m} \cdot \frac{s\,x}{(1 + 6s + x^2)^2} \end{gathered}`}
        reads={m("brake")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <p>{m("kicks")}</p>
      <Equation
        tex={String.raw`k_B T = \frac{\hbar\Gamma}{2} \cdot \frac{1 + 6s + x^2}{2x} \ \ge\ \frac{\hbar\Gamma}{2}`}
        reads={m("settle")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "k_B", meaning: s("kB"), unit: "J/K" },
        ]}
      />
      <p>{m("settle_numbers")}</p>
    </>
  );
}

export function LasercoolingModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lasercooling.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PushEquations />
      <BalanceEquations />
      <p>{m("fast")}</p>
      <p>{m("beyond")}</p>
    </>
  );
}

export function LasercoolingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lasercooling.computed.${key}`);
  const s = (key: string) => t(`experiments.lasercooling.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} v_{n+1} &= v_n + a(v_n)\,\Delta t \\ &\quad \pm v_r\sqrt{\bigl(R_1 + R_2 + \tfrac{1}{3}R_6\bigr)\,\Delta t} \end{aligned}`}
        reads={c("step")}
        symbols={[
          { tex: "v_n", meaning: s("vn"), unit: "m/s" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: String.raw`R_1,\ R_2`, meaning: s("R12"), unit: "1/s" },
          { tex: "R_6", meaning: s("R6"), unit: "1/s" },
          { tex: "v_r", meaning: s("vr"), unit: "m/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LasercoolingTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.lasercooling.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("numbers")}</p>
      <p>{s("energy")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.lasercooling.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

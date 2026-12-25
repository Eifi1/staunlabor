/**
 * The text below the play of the warm water that sloshes back: `ElninoModel`, `ElninoComputed`, `ElninoTrick`.
 *
 * Apart from `elnino-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `elnino-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { StateView } from "./elnino-views";

/** The three states the trick shows side by side, by how much warmer than usual the middle is, °C. */
const STATES = [
  { key: "usual", warmth: 0 },
  { key: "nino", warmth: 2.4 },
  { key: "nina", warmth: -2 },
] as const;

export function ElninoModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.elnino.model.${key}`);
  const s = (key: string) => t(`experiments.elnino.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{dT}{dt} = {}& k\,T - b\,T^3 \\ & - \alpha k\,T(t - \Delta) + R \end{aligned}`}
        reads={m("rule")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "a" },
          { tex: "k", meaning: s("k"), unit: "1/a" },
          { tex: "b", meaning: s("b"), unit: "1/(°C²·a)" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "a" },
          { tex: "R", meaning: s("R"), unit: "°C/a" },
        ]}
      />
      <p>{m("waves")}</p>
      <Equation
        tex={String.raw`\Delta = \frac{L}{c_R} + \frac{L}{c_K}`}
        reads={m("delay")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "c_R", meaning: s("cR"), unit: "m/s" },
          { tex: "c_K", meaning: s("cK"), unit: "m/s" },
        ]}
      />
      <p>{m("rhythm")}</p>
    </>
  );
}

export function ElninoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.elnino.computed.${key}`);
  return (
    <>
      <p>{c("values")}</p>
      <p>{c("fitted")}</p>
      <p>{c("steps")}</p>
      <p>{c("real")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ElninoTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.elnino.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
        {STATES.map((state) => (
          <figure key={state.key} className="space-y-1">
            <StateView warmth={state.warmth} label={s(`view_${state.key}`)} />
            <figcaption className="text-center text-caption text-muted">{s(state.key)}</figcaption>
          </figure>
        ))}
      </div>
      <p>{s("feeds")}</p>
      <p>{s("echo")}</p>
      <p>{s("without")}</p>
    </>
  );
}

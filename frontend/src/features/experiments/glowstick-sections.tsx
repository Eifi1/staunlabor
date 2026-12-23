/**
 * The text below the play of cold slows the glow: `GlowstickModel`,
 * `GlowstickComputed`, `GlowstickTrick`.
 *
 * Apart from `glowstick-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `glowstick-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { MeasuredView, TailView } from "./glowstick-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.glowstick.${part}.${key}`);
}

export function GlowstickModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const k = { tex: "k", meaning: s("k"), unit: "1/min" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`k = A\,e^{-E/(RT)}`}
        reads={m("arrhenius")}
        symbols={[
          k,
          { tex: "A", meaning: s("A"), unit: "1/min" },
          { tex: "E", meaning: s("E"), unit: "J/mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("rule")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}c}{\mathrm{d}t} = -k\,c \quad\Rightarrow\quad I = I_0\,e^{-kt}`}
        reads={m("fading")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "t", meaning: s("t"), unit: "min" },
          k,
          { tex: "I,\\ I_0", meaning: s("I") },
        ]}
      />
      <Equation
        tex={String.raw`t_{1/2} = \frac{\ln 2}{k}`}
        reads={m("half")}
        symbols={[{ tex: String.raw`t_{1/2}`, meaning: s("half"), unit: "min" }, k]}
      />
      <Equation
        tex={String.raw`\int_0^\infty I\,\mathrm{d}t = \frac{I_0}{k}`}
        reads={m("total")}
        symbols={[{ tex: "I,\\ I_0", meaning: s("I") }, { tex: "t", meaning: s("t"), unit: "min" }, k]}
      />
    </>
  );
}

export function GlowstickComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{k}{k_{22}} = \exp\left(\frac{E}{R}\left(\frac{1}{T_{22}} - \frac{1}{T}\right)\right)`}
        reads={c("ratio")}
        symbols={[
          { tex: "k,\\ k_{22}", meaning: s("k22"), unit: "1/min" },
          { tex: "E", meaning: s("E"), unit: "J/mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T,\\ T_{22}", meaning: s("T22"), unit: "K" },
        ]}
      />
      <p>{c("energy")}</p>
      <Equation
        tex={String.raw`t_= = \frac{\ln\left(k_2/k_1\right)}{k_2 - k_1}`}
        reads={c("level")}
        symbols={[
          { tex: "t_=", meaning: s("level"), unit: "min" },
          { tex: "k_1,\\ k_2", meaning: s("k12"), unit: "1/min" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredView />
        <figcaption className="text-center text-caption text-muted">{c("measured_caption")}</figcaption>
      </figure>
      <p>{c("measured")}</p>
      <p>{c("real")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GlowstickTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TailView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("same")}</p>
      <p>{w("milk")}</p>
      <p>{w("safe")}</p>
    </>
  );
}

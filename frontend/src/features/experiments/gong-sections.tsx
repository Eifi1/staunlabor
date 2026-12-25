/**
 * The text below the play of the gong that blooms: `GongModel`, `GongComputed`, `GongTrick`.
 *
 * Apart from `gong-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `gong-views.tsx` the drawings.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TextLink, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BrightnessChart } from "./gong-views";
import { advance, begin, RUN_S, STEPS_PER_S, type Stroke } from "./simulate/gong";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.gong.${part}.${key}`);
}

/** The notes of the sheet, and what couples them. */
function SheetEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} f_{mn} = \frac{\pi}{2}\sqrt{\frac{D}{\rho h}}\left(\frac{m^2}{a^2} + \frac{n^2}{b^2}\right) \\ m, n = 1, 3, 5, 7 \end{gathered}`}
        reads={m("notes")}
        symbols={[
          { tex: "f_{mn}", meaning: s("fmn"), unit: "Hz" },
          { tex: "m, n", meaning: s("mn") },
          { tex: "a, b", meaning: s("ab"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "N·m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("stretch")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \ddot q_k + 2\gamma\,\dot q_k + \omega_k^2\,q_k = \\ p_k - \sum_{i,j,l} \Gamma^k_{ijl}\,q_i\,q_j\,q_l \end{gathered}`}
        reads={m("coupled")}
        symbols={[
          { tex: "q_k", meaning: s("qk"), unit: "m" },
          { tex: String.raw`\omega_k`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
          { tex: "p_k", meaning: s("pk"), unit: "m/s²" },
          { tex: String.raw`\Gamma^k_{ijl}`, meaning: s("Gamma"), unit: "1/(m²·s²)" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{F_\mathrm{s}}{F_\mathrm{b}} = \left(\frac{w}{2.9\,h}\right)^2`}
        reads={m("ratio")}
        symbols={[
          { tex: String.raw`F_\mathrm{s}`, meaning: s("Fs"), unit: "N" },
          { tex: String.raw`F_\mathrm{b}`, meaning: s("Fb"), unit: "N" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("swings")}</p>
    </>
  );
}

export function GongModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <SheetEquations />
      <Equation
        tex={String.raw`\bar f = \frac{\sum_k E_k\,f_k}{\sum_k E_k}`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\bar f`, meaning: s("fbar"), unit: "Hz" },
          { tex: "f_k", meaning: s("fk"), unit: "Hz" },
          { tex: "E_k", meaning: s("Ek"), unit: "J" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("loss")}</p>
      <p>{m("real")}</p>
      <p>
        {m("chladni_link")}{" "}
        <TextLink href={exhibitEntry("chladni").path}>{t("experiments.exhibits.chladni.title")}</TextLink>
      </p>
    </>
  );
}

export function GongComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \rho h\,\ddot w + D\,\Delta\Delta w + 2\gamma\rho h\,\dot w \\ {} = L(w, F) + P \\ \Delta\Delta F = -\frac{E h}{2}\,L(w, w) \end{gathered}`}
        reads={c("karman")}
        symbols={[
          { tex: "w", meaning: s("wxy"), unit: "m" },
          { tex: "F", meaning: s("F"), unit: "N·m" },
          { tex: "L", meaning: s("L") },
          { tex: "P", meaning: s("P"), unit: "N/m²" },
          { tex: "D", meaning: s("D"), unit: "N·m" },
          { tex: "E", meaning: s("E"), unit: "N/m²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} v_k \leftarrow v_k + \tfrac{\Delta t}{2}\,(p_k - c_k) \\ (q_k, v_k) \leftarrow R_k\,(q_k, v_k) \\ v_k \leftarrow v_k + \tfrac{\Delta t}{2}\,(p_k - c_k) \end{gathered}`}
        reads={c("step")}
        symbols={[
          { tex: "q_k", meaning: s("qk"), unit: "m" },
          { tex: "v_k", meaning: s("vk"), unit: "m/s" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "p_k", meaning: s("pk"), unit: "m/s²" },
          { tex: "c_k", meaning: s("ck"), unit: "m/s²" },
          { tex: "R_k", meaning: s("Rk") },
        ]}
      />
      <p>{c("reading")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's three strokes on the page's sheet, and how many steps of them one frame works out. */
const STROKES: readonly Stroke[] = [80, 40, 10].map((force_n) => ({ force_n, contact_s: 0.024, thickness_m: 0.001 }));
const FRAME_STEPS = 1200;

/** Worked out a piece a frame, one stroke after the other: all at once they would hold the page up for a second. */
function ThreeStrokes() {
  const [motions, setMotions] = useState(() => STROKES.map(() => begin()));
  const next = motions.findIndex((motion) => motion.steps < RUN_S * STEPS_PER_S);
  useFrameLoop(next >= 0, () =>
    setMotions(motions.map((motion, i) => (i === next ? advance(STROKES[i], motion, FRAME_STEPS) : motion))),
  );
  return <BrightnessChart strokes={STROKES.map((stroke, i) => ({ stroke, motion: motions[i] }))} />;
}

export function GongTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ThreeStrokes />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("why")}</p>
      <p>{w("limit")}</p>
    </>
  );
}

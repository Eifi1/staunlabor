/**
 * The text below the play of "Equally loud is not equally strong": `EqualloudModel`,
 * `EqualloudComputed`, `EqualloudTrick`.
 *
 * Apart from `equalloud-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `equalloud-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { KnobChart } from "./equalloud-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.equalloud.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The standard's line, and what it means in power. */
function ContourEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} L_f = \frac{10}{\alpha} \lg A + 94 - L_U \\ A = 4.47 \cdot 10^{-3} \\ {} \cdot \left(10^{\,0.025\,L_N} - 1.15\right) + B \\ B = \left[0.4 \cdot 10^{\,(T_f + L_U)/10 - 9}\right]^{\alpha} \end{gathered}`}
        reads={m("contour")}
        symbols={[
          { tex: "L_f", meaning: s("Lf"), unit: "dB" },
          { tex: "L_N", meaning: s("LN"), unit: "phon" },
          { tex: "T_f", meaning: s("Tf"), unit: "dB" },
          { tex: "L_U", meaning: s("LU"), unit: "dB" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`A,\ B`, meaning: s("AB") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\frac{P_f}{P} = 10^{\,(L_f - L_N)/10}`}
        reads={m("power")}
        symbols={[
          { tex: String.raw`P_f,\ P`, meaning: s("P"), unit: "W/m²" },
          { tex: "L_f", meaning: s("Lf"), unit: "dB" },
          { tex: "L_N", meaning: s("LN"), unit: "phon" },
        ]}
      />
    </>
  );
}

/** What the other tone lacks once both are turned down. */
function KnobEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\begin{aligned} \Delta &= L_f(L_N - d) \\ &\quad - \left[L_f(L_N) - d\right] \end{aligned}`}
      reads={m("knob")}
      symbols={[
        { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "dB" },
        { tex: "L_f(L_N)", meaning: s("LfLN"), unit: "dB" },
        { tex: "d", meaning: s("d"), unit: "dB" },
      ]}
    />
  );
}

/** The sound level meter's one fixed curve. */
function WeightEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\begin{gathered} W = 20 \lg \frac{R(f)}{R(1000)} \\ R = \frac{12194^2 f^4}{(f^2 + 20.6^2)\,N} \\ {} \cdot \frac{1}{f^2 + 12194^2} \\ N^2 = (f^2 + 107.7^2) \\ {} \cdot (f^2 + 737.9^2) \end{gathered}`}
      reads={m("weight")}
      symbols={[
        { tex: "W", meaning: s("W"), unit: "dB" },
        { tex: "f", meaning: s("f"), unit: "Hz" },
        { tex: "R", meaning: s("R") },
        { tex: "N", meaning: s("N"), unit: "Hz²" },
      ]}
    />
  );
}

export function EqualloudModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("phon")}</p>
      <ContourEquations />
      <p>{m("why")}</p>
      <KnobEquation />
      <p>{m("knob_numbers")}</p>
      <WeightEquation />
      <p>{m("weight_numbers")}</p>
      <p>{m("history")}</p>
      <Linked text={m("decibel_link")} exhibit="decibel" />
      <Linked text={m("masking_link")} exhibit="masking" />
      <Linked text={m("contrastchart_link")} exhibit="contrastchart" />
    </>
  );
}

export function EqualloudComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} L_N = 40 \lg \Big(\tfrac{A - B}{4.47 \cdot 10^{-3}} \\ {} + 1.15\Big) \\ A = 10^{\,\alpha\,(L_f + L_U - 94)/10} \end{gathered}`}
        reads={c("back")}
        symbols={[
          { tex: "L_N", meaning: s("LN"), unit: "phon" },
          { tex: "L_f", meaning: s("Lf"), unit: "dB" },
          { tex: String.raw`A,\ B`, meaning: s("AB") },
          { tex: "L_U", meaning: s("LU"), unit: "dB" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
        ]}
      />
      <p>{c("table")}</p>
      <p>{c("bounds")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EqualloudTrick() {
  const w = useWords("sweet");
  const c = useWords("chart");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <KnobChart />
        <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
      </figure>
      <p>{w("button")}</p>
    </>
  );
}

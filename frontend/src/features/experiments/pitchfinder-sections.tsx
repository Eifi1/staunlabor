/**
 * The text below the play of the tuner: `PitchfinderModel`, `PitchfinderComputed`, `PitchfinderTrick`.
 *
 * Apart from `pitchfinder-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `pitchfinder-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TallyChart, useNoteName } from "./pitchfinder-views";

/** The strings the text names, as piano keys: the page's start and the one of the check `whole`. */
const START_KEY = 25;
const MISSED_KEY = 39;

const NEIGHBOURS = ["missingtone", "sampling", "tuningfork"] as const;

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.pitchfinder.${part}.${key}`),
    s: (key: string) => t(`experiments.pitchfinder.symbols.${key}`),
  };
}

/** How well the copy fits, and which fit is taken. */
function FitEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`n(\tau) = \frac{2 \sum_j x_j\, x_{j+\tau}}{\sum_j \left(x_j^2 + x_{j+\tau}^2\right)}`}
        reads={m("match")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: "x_j", meaning: s("x") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{m("again")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tau^* = \min \{\tau_i\}, \\ n(\tau_i) \ge k \cdot \max_j n(\tau_j) \end{gathered}`}
        reads={m("choice")}
        symbols={[
          { tex: String.raw`\tau^*`, meaning: s("taustar") },
          { tex: String.raw`\tau_i`, meaning: s("taui") },
          { tex: "n", meaning: s("n") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("half")}</p>
    </>
  );
}

/** From the shift to the pitch, the note and the cents. */
function NoteEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`f = \frac{f_s}{\tau^*}`}
        reads={m("pitch")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_s", meaning: s("fs"), unit: "1/s" },
          { tex: String.raw`\tau^*`, meaning: s("taustar") },
        ]}
      />
      <Equation
        tex={String.raw`f_m = 440\ \text{Hz} \cdot 2^{(m - 49)/12}`}
        reads={m("keys")}
        symbols={[
          { tex: "f_m", meaning: s("fm"), unit: "Hz" },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <Equation
        tex={String.raw`c = 1200 \cdot \log_2 \frac{f}{f_m}`}
        reads={m("cents")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "cent" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_m", meaning: s("fm"), unit: "Hz" },
        ]}
      />
    </>
  );
}

export function PitchfinderModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <FitEquations />
      <NoteEquations />
      <p>{m("real")}</p>
      <p>
        {m("links")}{" "}
        {NEIGHBOURS.map((exhibit, i) => (
          <span key={exhibit}>
            {i > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function PitchfinderComputed() {
  const { t } = useTranslation();
  const name = useNoteName();
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("steps")}</p>
      <Equation
        tex={String.raw`\delta = \frac{n_- - n_+}{2\,(n_- - 2 n_0 + n_+)}`}
        reads={m("parabola")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "n_0", meaning: s("n0") },
          { tex: "n_-,\\ n_+", meaning: s("npm") },
        ]}
      />
      <p>{t("experiments.pitchfinder.computed.whole", { note: name(MISSED_KEY) })}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function PitchfinderTrick() {
  const { t } = useTranslation();
  const name = useNoteName();
  const w = (key: string) => t(`experiments.pitchfinder.sweet.${key}`, { note: name(START_KEY) });
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("first")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <TallyChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("between")}</p>
    </>
  );
}

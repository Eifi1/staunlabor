/**
 * The text below the play of the shirt that shines brighter than white: `FluorescenceModel`,
 * `FluorescenceComputed`, `FluorescenceTrick`.
 *
 * Apart from `fluorescence-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `fluorescence-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShirtView } from "./fluorescence-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fluorescence.${part}.${key}`);
}

/** A sentence and, after it, the exhibit it points to. */
function Pointer({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** What a quantum carries, what is lost on the way, and how many come back. */
function QuantumEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`E = \frac{h\,c}{\lambda}`}
        reads={m("quantum")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{m("way")}</p>
      <Equation
        tex={String.raw`\Delta E = E_L - \bar{E}, \qquad W = 1 - \Phi\,\frac{\bar{E}}{E_L}`}
        reads={m("loss")}
        symbols={[
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "eV" },
          { tex: "E_L", meaning: s("EL"), unit: "eV" },
          { tex: String.raw`\bar{E}`, meaning: s("Ebar"), unit: "eV" },
          { tex: "W", meaning: s("W") },
          { tex: String.raw`\Phi`, meaning: s("Phi") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`S = 1 - 10^{-A}, \qquad n = \Phi\,S`}
        reads={m("taken")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "A", meaning: s("A") },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\Phi`, meaning: s("Phi") },
        ]}
      />
    </>
  );
}

export function FluorescenceModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <QuantumEquations />
      <p>{m("same")}</p>
      <p>{m("bluer")}</p>
      <p>{m("lasts")}</p>
      <p>{m("banknote")}</p>
      <p>{m("history")}</p>
      <Pointer text={m("photoeffect")} exhibit="photoeffect" />
      <Pointer text={m("quantumdot")} exhibit="quantumdot" />
      <Pointer text={m("glowstick")} exhibit="glowstick" />
    </>
  );
}

export function FluorescenceComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("spectra")}</p>
      <Equation
        tex={String.raw`\bar{E} = \frac{\sum_k e_k\,h c/\lambda_k}{\sum_k e_k}`}
        reads={c("mean")}
        symbols={[
          { tex: String.raw`\bar{E}`, meaning: s("Ebar"), unit: "J" },
          { tex: "e_k", meaning: s("ek") },
          { tex: String.raw`\lambda_k`, meaning: s("lambdak"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{c("day")}</p>
      <Equation
        tex={String.raw`F_k = R\,(1 - S_k) + \Phi\,\frac{e_k}{\sum_j e_j}\,\frac{\sum_j N_j\,S_j}{N_k}`}
        reads={c("shirt")}
        symbols={[
          { tex: "F_k", meaning: s("Fk") },
          { tex: "R", meaning: s("R") },
          { tex: "S_k", meaning: s("Sk") },
          { tex: "N_k", meaning: s("Nk") },
          { tex: "e_k", meaning: s("ek") },
          { tex: String.raw`\Phi`, meaning: s("Phi") },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FluorescenceTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("shirt")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShirtView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("real")}</p>
      <p>{w("limits")}</p>
    </>
  );
}

/**
 * The text below the play of the page `starspectrum`: `StarspectrumModel`, `StarspectrumComputed`, `StarspectrumTrick`.
 *
 * Apart from `starspectrum-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `starspectrum-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Star } from "./simulate/starspectrum";
import { TrickView } from "./starspectrum-views";

function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string) => t(`experiments.starspectrum.${key}`),
    s: (key: string) => t(`experiments.starspectrum.symbols.${key}`),
  };
}

export function StarspectrumModel() {
  const { p, s } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <p>{p("model.step_intro")}</p>
      <Equation
        tex={String.raw`a = \frac{g}{Z}\,e^{-E/(kT)}`}
        reads={p("model.boltzmann")}
        symbols={[
          { tex: "a", meaning: s("a") },
          { tex: "g", meaning: s("g") },
          { tex: "Z", meaning: s("Z") },
          { tex: "E", meaning: s("E"), unit: "eV" },
          { tex: "k", meaning: s("k"), unit: "eV/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{p("model.loss_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}\frac{N_+}{N} &= \frac{2kT}{P_e}\,\frac{Z_+}{Z}\,L\,e^{-\chi/(kT)} \\ L &= \left(\frac{2\pi m_e kT}{h^2}\right)^{3/2}\end{aligned}`}
        reads={p("model.saha")}
        symbols={[
          { tex: "N, N_+", meaning: s("N") },
          { tex: "P_e", meaning: s("Pe"), unit: "Pa" },
          { tex: "Z_+", meaning: s("Zp") },
          { tex: "L", meaning: s("L"), unit: "1/m³" },
          { tex: String.raw`\chi`, meaning: s("chi"), unit: "eV" },
          { tex: "m_e", meaning: s("me"), unit: "kg" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
        ]}
      />
      <p>{p("model.both")}</p>
      <p>{p("model.dark_intro")}</p>
      <Equation
        tex={String.raw`\tau = K\,A\,f\,n, \quad I = I_0\,e^{-\tau}`}
        reads={p("model.dark")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: "K", meaning: s("K") },
          { tex: "A", meaning: s("A") },
          { tex: "f", meaning: s("f") },
          { tex: "n", meaning: s("n") },
          { tex: "I, I_0", meaning: s("I") },
        ]}
      />
    </>
  );
}

export function StarspectrumComputed() {
  const { p, s } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`E_2 = y\left(\chi + \tfrac{5}{2}\,kT\right)`}
        reads={p("computed.best")}
        symbols={[
          { tex: "E_2", meaning: s("E2"), unit: "eV" },
          { tex: "y", meaning: s("y") },
          { tex: String.raw`\chi`, meaning: s("chi"), unit: "eV" },
          { tex: "kT", meaning: s("kT"), unit: "eV" },
        ]}
      />
      <p>{p("computed.data")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

const NEIGHBOURS = ["balmer", "glow", "starlife", "hubble"] as const;

export function StarspectrumTrick({ star }: { star: Star | null }) {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.sun")}</p>
      {star && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView star={star} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.payne")}</p>
      <p>{p("sweet.letters")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {NEIGHBOURS.map((exhibit) => (
          <li key={exhibit}>
            {p(`links.${exhibit}`)}{" "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}

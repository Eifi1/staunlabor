/**
 * The text below the faint smell's play: `FaintsmellModel`, `FaintsmellComputed`, `FaintsmellTrick`. The page holds the state
 * and the play, `faintsmell-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LadderView } from "./faintsmell-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.faintsmell.${part}.${key}`);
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

export function FaintsmellModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("bags")}</p>
      <Equation
        tex={String.raw`x = \frac{m}{M\,c\,V}`}
        reads={m("share")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "c", meaning: s("c"), unit: "mol/L" },
          { tex: "V", meaning: s("V"), unit: "L" },
        ]}
      />
      <Equation
        tex={String.raw`m^* = x^*\,M\,c\,V`}
        reads={m("least")}
        symbols={[
          { tex: "m^*", meaning: s("mleast"), unit: "g" },
          { tex: "x^*", meaning: s("xleast") },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "c", meaning: s("c"), unit: "mol/L" },
          { tex: "V", meaning: s("V"), unit: "L" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`N = x\,c\,N_A\,V_s`}
        reads={m("count")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "x", meaning: s("x") },
          { tex: "c", meaning: s("c"), unit: "mol/L" },
          { tex: "N_A", meaning: s("NA"), unit: "1/mol" },
          { tex: "V_s", meaning: s("Vs"), unit: "L" },
        ]}
      />
      <p>{m("gas")}</p>
      <p>{m("wine")}</p>
      <p>{m("cells")}</p>
      <p>{m("people")}</p>
      <Linked text={m("breath")} exhibit="breath" />
      <Linked text={m("mirror")} exhibit="mirrormolecule" />
    </>
  );
}

export function FaintsmellComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`c = \frac{p}{R\,T}`}
        reads={c("moles")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "mol/L" },
          { tex: "p", meaning: s("p"), unit: "kPa" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`k = \log_{10}\frac{1\ \text{g}}{m}`}
        reads={c("steps")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "m", meaning: s("m"), unit: "g" },
        ]}
      />
      <p>{c("cube")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FaintsmellTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LadderView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("half")}</p>
    </>
  );
}

/**
 * The text below the play of the tube that shines unseen: `TubelightModel`, `TubelightComputed`, `TubelightTrick`.
 *
 * Apart from `tubelight-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `tubelight-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { QuantumView } from "./tubelight-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.tubelight.${part}.${key}`);
}

/** A sentence that ends in a neighbour's title. */
function Neighbour({ exhibit, says }: { exhibit: Exhibit; says: string }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function TubelightModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("gas")}</p>
      <Equation
        tex={String.raw`E = \frac{h\,c}{\lambda}`}
        reads={m("quantum")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "eV" },
          { tex: "h", meaning: s("h"), unit: "eV·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{m("one")}</p>
      <Equation
        tex={String.raw`Q = E_\mathrm{UV} - E_\mathrm{L}`}
        reads={m("rest")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "eV" },
          { tex: String.raw`E_\mathrm{UV}`, meaning: s("Euv"), unit: "eV" },
          { tex: String.raw`E_\mathrm{L}`, meaning: s("El"), unit: "eV" },
        ]}
      />
      <p>{m("coat")}</p>
      <Equation
        tex={String.raw`\frac{N_\mathrm{L}}{N_\mathrm{UV}} = \eta\,(1 - e^{-n})\,e^{-b\,n}`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`N_\mathrm{L}`, meaning: s("Nl") },
          { tex: String.raw`N_\mathrm{UV}`, meaning: s("Nuv") },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "n", meaning: s("n") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("real")}</p>
      <p>{m("start")}</p>
      <Neighbour exhibit="franckhertz" says={m("franckhertz_link")} />
      <Neighbour exhibit="fluorescence" says={m("fluorescence_link")} />
      <Neighbour exhibit="led" says={m("led_link")} />
    </>
  );
}

export function TubelightComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("shares")}</p>
      <Equation
        tex={String.raw`\Phi = K\,P \sum_\lambda a_\lambda\,V(\lambda)`}
        reads={c("lumens")}
        symbols={[
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "lm" },
          { tex: "K", meaning: s("K"), unit: "lm/W" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: String.raw`a_\lambda`, meaning: s("a") },
          { tex: String.raw`V(\lambda)`, meaning: s("V") },
        ]}
      />
      <p>{c("colours")}</p>
      <Equation
        tex={String.raw`n_\mathrm{best} = \ln\left(1 + \frac1b\right)`}
        reads={c("best")}
        symbols={[
          { tex: String.raw`n_\mathrm{best}`, meaning: s("nbest") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function TubelightTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <QuantumView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.tubelight.quantum.caption")}
        </figcaption>
      </figure>
      <p>{w("price")}</p>
      <p>{w("two")}</p>
    </>
  );
}

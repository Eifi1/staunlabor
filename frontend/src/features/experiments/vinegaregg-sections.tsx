/**
 * The text below the play of the egg without a shell: `VinegareggModel`, `VinegareggComputed`, `VinegareggTrick`.
 *
 * Apart from `vinegaregg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `vinegaregg-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SplitView } from "./vinegaregg-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.vinegaregg.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.vinegaregg.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function VinegareggModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} &\mathrm{CaCO_3} + 2\,\mathrm{CH_3COOH} \\ &\to \mathrm{Ca(CH_3COO)_2} \\ &\quad + \mathrm{H_2O} + \mathrm{CO_2} \end{aligned}`}
        reads={p("model.reaction")}
        symbols={[
          symbol(String.raw`\mathrm{CaCO_3}`, "chalk"),
          symbol(String.raw`\mathrm{CH_3COOH}`, "acid"),
          symbol(String.raw`\mathrm{Ca(CH_3COO)_2}`, "salt"),
          symbol(String.raw`\mathrm{H_2O}`, "water"),
          symbol(String.raw`\mathrm{CO_2}`, "gas"),
        ]}
      />
      <p>{p("model.skin")}</p>
      <Equation
        tex={String.raw`V_{\min} = \frac{2\,m}{M_K} \cdot \frac{M_S}{\beta}`}
        reads={p("model.need")}
        symbols={[
          symbol(String.raw`V_{\min}`, "Vmin", "mL"),
          symbol("m", "m", "g"),
          symbol("M_K", "MK", "g/mol"),
          symbol("M_S", "MS", "g/mol"),
          symbol(String.raw`\beta`, "beta", "g/mL"),
        ]}
      />
      <p>{p("model.least")}</p>
      <p>{p("model.fresh")}</p>
      <Linked text={p("model.link_osmosis")} exhibit="osmosis" />
      <Linked text={p("model.link_limescale")} exhibit="limescale" />
    </>
  );
}

export function VinegareggComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.pace")}</p>
      <Equation
        tex={String.raw`n = n_0\,e^{-K t / V}`}
        reads={p("computed.decay")}
        symbols={[
          symbol("n", "n", "mol"),
          symbol("n_0", "n0", "mol"),
          symbol("K", "K", "L/h"),
          symbol("t", "t", "h"),
          symbol("V", "V", "L"),
        ]}
      />
      <Equation
        tex={String.raw`T = -\frac{V}{K} \ln\left(1 - \frac{V_{\min}}{V}\right)`}
        reads={p("computed.time")}
        symbols={[
          symbol("T", "T", "h"),
          symbol("V", "V", "L"),
          symbol("K", "K", "L/h"),
          symbol(String.raw`V_{\min}`, "Vmin", "L"),
        ]}
      />
      <p>{p("computed.barely")}</p>
      <p>{p("computed.fitted")}</p>
      <p>{p("computed.misses")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function VinegareggTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <SplitView />
        <figcaption className="text-center text-caption text-muted">{p("split.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`V_G = \frac{m}{M_K} \cdot \frac{R\,T}{p}`}
        reads={p("sweet.gas")}
        symbols={[
          symbol("V_G", "VG", "L"),
          symbol("m", "m", "g"),
          symbol("M_K", "MK", "g/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "Tk", "K"),
          symbol("p", "p", "kPa"),
        ]}
      />
      <Linked text={p("sweet.link_soda")} exhibit="soda" />
    </>
  );
}

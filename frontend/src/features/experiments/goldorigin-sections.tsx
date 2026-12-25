/**
 * The text below the play of gold's origin: `GoldoriginModel`, `GoldoriginComputed`, `GoldoriginTrick`.
 *
 * Apart from `goldorigin-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `goldorigin-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./goldorigin-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.goldorigin.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.goldorigin.${key}`), symbol };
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

export function GoldoriginModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <Linked text={p("model.iron")} exhibit="binding" />
      <p>{p("model.neutron")}</p>
      <Equation
        tex={String.raw`\begin{gathered} 56 + 141 = 197 \\ 26 + 53 = 79 \end{gathered}`}
        reads={p("model.sum")}
        symbols={[symbol("56,\\ 197", "nucleons"), symbol("26,\\ 79", "protons")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \lambda_n = n\,\sigma\,v \\[4pt] \lambda_\beta = \frac{\ln 2}{T} \end{gathered}`}
        reads={p("model.rates")}
        symbols={[
          symbol(String.raw`\lambda_n`, "ln", "1/s"),
          symbol(String.raw`\lambda_\beta`, "lb", "1/s"),
          symbol("n", "n", "1/cm³"),
          symbol(String.raw`\sigma`, "sigma", "cm²"),
          symbol("v", "v", "cm/s"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("model.slow")}</p>
      <p>{p("model.fast")}</p>
      <p>{p("model.where")}</p>
      <Linked text={p("model.stars")} exhibit="starlife" />
    </>
  );
}

export function GoldoriginComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`p = \frac{\lambda_n}{\lambda_n + \lambda_\beta}`}
        reads={p("computed.fork")}
        symbols={[
          symbol("p", "p"),
          symbol(String.raw`\lambda_n`, "ln", "1/s"),
          symbol(String.raw`\lambda_\beta`, "lb", "1/s"),
        ]}
      />
      <p>{p("computed.data")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.limit")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GoldoriginTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.shadow")}</p>
      <p>{p("sweet.steady")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`s = \frac{\sigma_\mathrm{Hg}\,N_\mathrm{Hg}}{\sigma_\mathrm{Au}\,N_\mathrm{Au}} = \frac{173 \cdot 0.046}{582 \cdot 0.195}`}
        reads={p("sweet.share")}
        symbols={[
          symbol("s", "s"),
          symbol(String.raw`\sigma_\mathrm{Hg},\ \sigma_\mathrm{Au}`, "sigmas", "mb"),
          symbol(String.raw`N_\mathrm{Hg},\ N_\mathrm{Au}`, "Ns"),
        ]}
      />
      <p>{p("sweet.others")}</p>
    </>
  );
}

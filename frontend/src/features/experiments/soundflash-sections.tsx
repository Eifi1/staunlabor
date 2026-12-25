/**
 * The text below the play of "One flash, two beeps": `SoundflashModel`, `SoundflashComputed`, `SoundflashTrick`.
 *
 * Apart from `soundflash-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the model's card, `soundflash-run.tsx` the reader's own look, `soundflash-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Trial } from "./simulate/soundflash";
import { DelayView } from "./soundflash-views";

/** Every symbol of the page's formulas; its meaning is `experiments.soundflash.symbols.<key>`. All are plain numbers. */
const SYMBOLS = {
  n1: "n_1",
  n2: "n_2",
  seen: String.raw`\hat n`,
  xV: "x_V",
  xA: "x_A",
  mu: String.raw`\mu`,
  w: String.raw`w_V, w_A, w_\mu`,
  sigma: String.raw`\sigma`,
  P: "P",
  p: "p",
  L1: "L_1",
  L2: "L_2",
  n: "n",
  N: "N",
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.soundflash.${reads}`)}
      symbols={symbols.map((key) => ({ tex: SYMBOLS[key], meaning: t(`experiments.soundflash.symbols.${key}`) }))}
    />
  );
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function SoundflashModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.soundflash.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{gathered} n_1 = \frac{w_V x_V + w_A x_A + w_\mu\,\mu}{w_V + w_A + w_\mu} \\ w = \frac{1}{\sigma^2} \end{gathered}`}
        reads="model.fused"
        symbols={["n1", "xV", "xA", "mu", "w", "sigma"]}
      />
      <Formula
        tex={String.raw`P = \frac{p\,L_1}{p\,L_1 + (1 - p)\,L_2}`}
        reads="model.belief"
        symbols={["P", "p", "L1", "L2"]}
      />
      <Formula
        tex={String.raw`\hat n = P\,n_1 + (1 - P)\,n_2`}
        reads="model.seen"
        symbols={["seen", "P", "n1", "n2"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("opposite")}</p>
      <p>{m("people")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function SoundflashComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.soundflash.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\begin{gathered} L_1 = \int N(x_V)\,N(x_A)\,N(n)\,dn \\ L_2 = \int N(x_V)\,N(n)\,dn \\ {}\cdot \int N(x_A)\,N(n)\,dn \end{gathered}`}
        reads="computed.explained"
        symbols={["L1", "L2", "xV", "xA", "n", "N"]}
      />
      <p>{c("times")}</p>
      <p>{c("summed")}</p>
      <p>{c("printed")}</p>
      <p>{c("screen")}</p>
    </>
  );
}

export function SoundflashTrick({ trial }: { trial: Trial }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.soundflash.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("in_time")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DelayView trial={trial} figures={figures(trial)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.soundflash.delay.caption")}
        </figcaption>
      </figure>
      <p>{s("helps")}</p>
      <Linked text={s("bayestest")} exhibit="bayestest" />
      <Linked text={s("tapping")} exhibit="tapping" />
    </>
  );
}

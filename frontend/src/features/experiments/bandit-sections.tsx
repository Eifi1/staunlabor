/**
 * The text below the play of "Which machine pays more?": `BanditModel`, `BanditComputed`, `BanditTrick`.
 *
 * Apart from `bandit-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * settings and the play, `bandit-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickChart } from "./bandit-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { bill, type Setup } from "./simulate/bandit";

/** Every symbol of the page's formulas; its meaning is `experiments.bandit.symbols.<key>`, `points` its unit. */
const SYMBOLS = {
  V: { tex: "V", points: true },
  gap: { tex: String.raw`\Delta`, points: true },
  pbest: { tex: "p_1", points: false },
  pworse: { tex: "p_2", points: false },
  W: { tex: "W", points: false },
  N: { tex: "N", points: false },
  m: { tex: "m", points: false },
  Pm: { tex: "P_m", points: false },
  X: { tex: "X", points: true },
  Y: { tex: "Y", points: true },
  Pr: { tex: String.raw`\Pr`, points: false },
  mean: { tex: String.raw`\bar{x}_j`, points: true },
  nj: { tex: "n_j", points: false },
  n: { tex: "n", points: false },
  index: { tex: "u_j", points: true },
  D: { tex: "D", points: false },
  bm: { tex: "b_m(k)", points: false },
  k: { tex: "k", points: false },
  p: { tex: "p", points: false },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bandit.symbols.${key}`);
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.bandit.${reads}`)}
      symbols={symbols.map((key) => ({
        tex: SYMBOLS[key].tex,
        meaning: s(key),
        ...(SYMBOLS[key].points ? { unit: s("points") } : {}),
      }))}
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

export function BanditModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bandit.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`V = \Delta\,W, \qquad \Delta = p_1 - p_2`}
        reads="model.waste"
        symbols={["V", "gap", "pbest", "pworse", "W"]}
      />
      <Formula
        tex={String.raw`V(m) = \Delta\,m + \Delta\,(N - 2m)\,P_m`}
        reads="model.test"
        symbols={["m", "N", "Pm", "gap", "V"]}
      />
      <Formula
        tex={String.raw`P_m = \Pr(Y > X) + \tfrac{1}{2}\Pr(Y = X)`}
        reads="model.wrong"
        symbols={["Pm", "X", "Y", "Pr"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("lasting")}</p>
      <Formula
        tex={String.raw`u_j = \bar{x}_j + \sqrt{\frac{2\ln n}{n_j}}`}
        reads="model.ucb"
        symbols={["index", "mean", "nj", "n"]}
      />
      <Formula
        tex={String.raw`\begin{gathered} \frac{\Delta \ln n}{D} \;\lesssim\; V \;\le\; \frac{8 \ln n}{\Delta} + \Big(1 + \frac{\pi^2}{3}\Big)\Delta \\ D = p_2 \ln\frac{p_2}{p_1} + (1 - p_2) \ln\frac{1 - p_2}{1 - p_1} \end{gathered}`}
        reads="model.bounds"
        symbols={["V", "gap", "n", "D", "pbest", "pworse"]}
      />
      <p>{m("players")}</p>
      <p>{m("trials")}</p>
    </>
  );
}

export function BanditComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bandit.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`b_{m+1}(k) = (1 - p)\,b_m(k) + p\,b_m(k - 1)`}
        reads="computed.coin"
        symbols={["bm", "k", "m", "p"]}
      />
      <p>{c("chance")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BanditTrick({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bandit.sweet.${key}`);
  const parts = useMemo(() => bill(setup), [setup]);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickChart bill={parts} />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("length")}</p>
      <p>{s("unknown")}</p>
      <Linked text={s("secretary")} exhibit="secretary" />
      <Linked text={s("descent")} exhibit="descent" />
    </>
  );
}

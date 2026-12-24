/**
 * The text below the play of "Three counts, three winners": `VoteModel`, `VoteComputed`, `VoteTrick`.
 *
 * Apart from `vote-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `vote-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/vote";
import { WeightChart } from "./vote-views";

/** Every symbol of the page's formulas; its meaning is `experiments.vote.symbols.<key>`. None has a unit: all
 *  are counts, points or shares. */
const SYMBOLS = {
  S: "S_X",
  e: "e_X",
  z: "z_X",
  g: "g",
  P: "P_X",
  nXY: "n_{XY}",
  nXZ: "n_{XZ}",
  nAB: "n_{AB}",
  nBC: "n_{BC}",
  nCA: "n_{CA}",
  N: "N",
  pinf: String.raw`p_\infty`,
  pn: "p_n",
  qn: "q_n",
  n: "n",
  w: "w_n(i, j)",
  ij: "i, j",
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.vote.${reads}`)}
      symbols={symbols.map((key) => ({ tex: SYMBOLS[key], meaning: t(`experiments.vote.symbols.${key}`) }))}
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

export function VoteModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.vote.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`S_X = e_X + g\,z_X`} reads="model.score" symbols={["S", "e", "z", "g"]} />
      <Formula
        tex={String.raw`P_X = 2\,e_X + z_X = n_{XY} + n_{XZ}`}
        reads="model.points"
        symbols={["P", "e", "z", "nXY", "nXZ"]}
      />
      <Formula
        tex={String.raw`n_{AB},\; n_{BC},\; n_{CA} > \frac{N}{2}`}
        reads="model.circle"
        symbols={["nAB", "nBC", "nCA", "N"]}
      />
      <p>{m("arrow")}</p>
      <p>{m("arrow_limits")}</p>
      <Formula
        tex={String.raw`p_\infty = \frac{3 \arccos\frac{1}{3}}{2\pi} - \frac{1}{2}`}
        reads="model.limit"
        symbols={["pinf"]}
      />
      <p>{m("real")}</p>
    </>
  );
}

export function VoteComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.vote.computed.${key}`);
  return (
    <>
      <p>{c("counts")}</p>
      <Formula
        tex={String.raw`\begin{aligned} w_{n+1}(i, j) &= \tfrac{1}{6}\,w_n(i, j) \\ &+ \tfrac{1}{3}\,w_n(i-1, j) \\ &+ \tfrac{1}{3}\,w_n(i, j-1) \\ &+ \tfrac{1}{6}\,w_n(i-1, j-1) \end{aligned}`}
        reads="computed.step"
        symbols={["w", "n", "ij"]}
      />
      <Formula tex={String.raw`p_n = 3\,q_n - \frac{1}{2}`} reads="computed.share" symbols={["pn", "qn", "n"]} />
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: what a second place is worth decides who wins, and no ballot says it. */
export function VoteTrick({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.vote.sweet.${key}`);
  return (
    <>
      <p>{s("worth")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WeightChart setup={setup} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.vote.chart.caption")}</figcaption>
      </figure>
      <p>{s("withdraw")}</p>
      <p>{s("fair")}</p>
      <Linked text={s("seats")} exhibit="seats" />
      <Linked text={s("dice")} exhibit="dice" />
    </>
  );
}

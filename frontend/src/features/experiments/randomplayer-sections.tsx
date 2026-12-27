/**
 * The text below the play of the computer that plays by dice: `RandomplayerModel` (the share, its scatter, the way down the tree),
 * `RandomplayerComputed` (the search step by step, how well it plays) and `RandomplayerTrick` (the trap).
 *
 * Apart from `randomplayer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the game,
 * `randomplayer-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RightChart, TrapView } from "./randomplayer-views";
import { endless, TRAP } from "./simulate/randomplayer";

/** Every symbol of the page's formulas; its meaning is `experiments.randomplayer.symbols.<key>`. All are shares or counts, so none
 *  has a unit. */
const SYMBOLS = {
  P: { tex: "P" },
  w: { tex: "w" },
  n: { tex: "n" },
  sigma: { tex: String.raw`\sigma` },
  U: { tex: "U" },
  c: { tex: "c" },
  N: { tex: "N" },
  E: { tex: "E" },
  Ei: { tex: "E_i" },
  k: { tex: "k" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.randomplayer.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.randomplayer.symbols.${key}`) }))}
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

export function RandomplayerModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.randomplayer.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`P = \frac{w}{n}`} reads="model.share" symbols={["P", "w", "n"]} />
      <Formula
        tex={String.raw`\sigma = \sqrt{\frac{P\,(1 - P)}{n}}`}
        reads="model.scatter"
        symbols={["sigma", "P", "n"]}
      />
      <p>{m("tree")}</p>
      <Formula
        tex={String.raw`U = \frac{w}{n} + c\,\sqrt{\frac{\ln N}{n}}`}
        reads="model.upper"
        symbols={["U", "w", "n", "c", "N"]}
      />
      <p>{m("back")}</p>
      <p>{m("limit")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function RandomplayerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.randomplayer.computed.${key}`);
  return (
    <>
      <p>{c("steps")}</p>
      <p>{c("strength")}</p>
      <Formula
        tex={String.raw`E = \frac{1}{k}\sum_{i=1}^{k}\,(1 - E_i)`}
        reads="computed.endless"
        symbols={["E", "k", "Ei"]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function RandomplayerTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.randomplayer.sweet.${key}`);
  const says = useMemo(() => endless(TRAP), []);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("trap")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <TrapView says={says} />
        <figcaption className="text-center text-caption text-muted">{s("trap_caption")}</figcaption>
      </figure>
      <p>{s("tree")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <RightChart />
        <figcaption className="text-center text-caption text-muted">{s("chart_caption")}</figcaption>
      </figure>
      <Linked text={s("tictactoe_link")} exhibit="tictactoe" />
      <Linked text={s("bandit_link")} exhibit="bandit" />
    </>
  );
}

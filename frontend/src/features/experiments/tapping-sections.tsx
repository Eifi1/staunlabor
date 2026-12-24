/**
 * The text below the play of "The beat in the head": `TappingModel`, `TappingComputed`, `TappingTrick`.
 *
 * Apart from `tapping-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the model's card, `tapping-run.tsx` the visitor's run, `tapping-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Tapper } from "./simulate/tapping";
import { LostView } from "./tapping-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.tapping.symbols.<key>`. */
const SYMBOLS = {
  I: { tex: "I", unit: "ms" },
  C: { tex: "C", unit: "ms" },
  D: { tex: "D, D'", unit: "ms" },
  now: { tex: "D", unit: "ms" },
  sI: { tex: String.raw`\sigma_I`, unit: "ms" },
  sC: { tex: String.raw`\sigma_C`, unit: "ms" },
  sD: { tex: String.raw`\sigma_D`, unit: "ms" },
  rho: { tex: String.raw`\rho` },
  S0: { tex: "S_0", unit: "ms" },
  Sn: { tex: "S_n", unit: "ms" },
  n: { tex: "n" },
  alpha: { tex: String.raw`\alpha` },
  x: { tex: "x, x'", unit: "ms" },
  T: { tex: "T", unit: "ms" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.tapping.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.tapping.symbols.${key}`) }))}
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

export function TappingModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tapping.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex="I = C + D - D'" reads="model.interval" symbols={["I", "C", "D"]} />
      <Formula
        tex={String.raw`\sigma_I^2 = \sigma_C^2 + 2\,\sigma_D^2`}
        reads="model.variance"
        symbols={["sI", "sC", "sD"]}
      />
      <Formula
        tex={String.raw`\rho = \frac{-\sigma_D^2}{\sigma_C^2 + 2\,\sigma_D^2}`}
        reads="model.related"
        symbols={["rho", "sC", "sD"]}
      />
      <p>{m("short_run")}</p>
      <Formula
        tex={String.raw`S_n = \sqrt{S_0^2 + n\,\sigma_C^2}`}
        reads="model.alone"
        symbols={["Sn", "S0", "n", "sC"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function TappingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tapping.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`x' = (1 - \alpha)\,x - \alpha\,D + (C - T)`}
        reads="computed.catch"
        symbols={["x", "alpha", "now", "C", "T"]}
      />
      <Formula
        tex={String.raw`S_0^2 = \frac{\sigma_C^2 + \alpha^2\sigma_D^2}{1 - (1 - \alpha)^2} + \sigma_D^2`}
        reads="computed.settles"
        symbols={["S0", "sC", "sD", "alpha"]}
      />
      <p>{c("drawn")}</p>
      <p>{c("yours")}</p>
      <p>{c("lag")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TappingTrick({ tapper }: { tapper: Tapper }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.tapping.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LostView tapper={tapper} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.tapping.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("two_ways")}</p>
      <p>{s("before")}</p>
      <Linked text={s("metronomes")} exhibit="metronomes" />
      <Linked text={s("choice")} exhibit="choice" />
    </>
  );
}

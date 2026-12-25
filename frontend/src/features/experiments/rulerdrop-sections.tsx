/**
 * The text below the play of "Catch the ruler": `RulerdropModel`, `RulerdropComputed`, `RulerdropTrick`.
 *
 * Apart from `rulerdrop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `rulerdrop-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { RulerdropRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ClockView } from "./rulerdrop-views";
import { figures } from "./simulate/rulerdrop";
import { useExperimentsDefaults } from "./use-experiments";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.rulerdrop.symbols.<key>`. */
const SYMBOLS = {
  s: { tex: "s", unit: "m" },
  g: { tex: "g", unit: "m/s²" },
  t: { tex: "t", unit: "s" },
  tnote: { tex: String.raw`t_{\text{N}}`, unit: "s" },
  L: { tex: "L", unit: "m" },
  v: { tex: "v", unit: "m/s" },
  ds: { tex: String.raw`\Delta s`, unit: "m" },
  dt: { tex: String.raw`\Delta t`, unit: "s" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.rulerdrop.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.rulerdrop.symbols.${key}`) }))}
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

export function RulerdropModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rulerdrop.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`s = \tfrac{1}{2}\,g\,t^2`} reads="model.fall" symbols={["s", "g", "t"]} />
      <Formula tex={String.raw`t = \sqrt{\frac{2s}{g}}`} reads="model.time" symbols={["t", "s", "g"]} />
      <p>{m("people")}</p>
      <Formula tex={String.raw`t_{\text{N}} = \sqrt{\frac{L}{g}}`} reads="model.note" symbols={["tnote", "L", "g"]} />
      <p>{m("moon")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function RulerdropComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rulerdrop.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`v = g\,t, \qquad \Delta t \approx \frac{\Delta s}{v}`}
        reads="computed.speed"
        symbols={["v", "g", "t", "dt", "ds"]}
      />
      <p>{c("run")}</p>
      <p>{c("screen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RulerdropTrick() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rulerdrop as RulerdropRequest | undefined;
  const s = (key: string) => t(`experiments.rulerdrop.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ClockView note={figures(start).note_ms} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.rulerdrop.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{s("note")}</p>
      <Linked text={s("choice")} exhibit="choice" />
    </>
  );
}

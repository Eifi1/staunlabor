/**
 * The text below the play of "The stripe across the screen": `RollingshutterModel`, `RollingshutterComputed`, `RollingshutterTrick`.
 *
 * Apart from `rollingshutter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rollingshutter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./rollingshutter-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.rollingshutter.symbols.<key>`. */
const SYMBOLS = {
  t: { tex: "t", unit: "s" },
  k: { tex: "k" },
  F: { tex: "F", unit: "Hz" },
  y: { tex: "y" },
  T: { tex: "T", unit: "s" },
  n: { tex: "n" },
  f: { tex: "f", unit: "Hz" },
  s: { tex: "s", unit: "Hz" },
  N: { tex: "N" },
  v: { tex: "v", unit: "1/s" },
  E: { tex: "E", unit: "s" },
  m: { tex: "m" },
  H: { tex: "H" },
  h: { tex: "h" },
  x: { tex: "x" },
  r: { tex: "r" },
  D: { tex: "D" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.rollingshutter.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.rollingshutter.symbols.${key}`) }))}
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

export function RollingshutterModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rollingshutter.model.${key}`);
  return (
    <>
      <p>{m("light")}</p>
      <p>{m("camera")}</p>
      <Formula tex={String.raw`t = \frac{k}{F} + y\,T`} reads="model.open" symbols={["t", "k", "F", "y", "T"]} />
      <Formula tex={String.raw`n = f\,T`} reads="model.stripes" symbols={["n", "f", "T"]} />
      <p>{m("rolling")}</p>
      <Formula tex="s = f - N F" reads="model.passes" symbols={["s", "f", "N", "F"]} />
      <Formula tex={String.raw`v = \frac{s}{f\,T}`} reads="model.speed" symbols={["v", "s", "f", "T"]} />
      <p>{m("moving")}</p>
    </>
  );
}

export function RollingshutterComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rollingshutter.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula
        tex={String.raw`\begin{aligned}x &= f E = m + r\\ H &= \frac{m D + \min(r, D)}{x}\\ h &= \frac{m D + \max(0,\, r + D - 1)}{x}\end{aligned}`}
        reads="computed.screen"
        symbols={["x", "f", "E", "m", "r", "D", "H", "h"]}
      />
      <Formula
        tex={String.raw`H, h = \frac12 \pm \frac{|\sin \pi x|}{2\pi x}`}
        reads="computed.lamp"
        symbols={["H", "h", "x"]}
      />
      <p>{c("film")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RollingshutterTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rollingshutter.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("exposure")}</p>
      <Formula tex={String.raw`E = \frac{m}{f}`} reads="sweet.clean" symbols={["E", "m", "f"]} />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.rollingshutter.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("still")}</p>
      <Linked text={s("strobe_link")} exhibit="strobe" />
      <Linked text={s("sampling_link")} exhibit="sampling" />
    </>
  );
}

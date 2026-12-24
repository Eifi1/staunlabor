/**
 * The text below the play on sharp seeing: `FoveaModel`, `FoveaComputed`, `FoveaTrick`.
 *
 * Apart from `fovea-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `fovea-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ThresholdView, type Mine } from "./fovea-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.fovea.symbols.<key>`. */
const SYMBOLS = {
  S: { tex: "S(E)", unit: "′" },
  S0: { tex: "S_0", unit: "′" },
  E: { tex: "E", unit: "°" },
  E2: { tex: "E_2", unit: "°" },
  V: { tex: "V(E)" },
  h: { tex: "h", unit: "′" },
  Eh: { tex: "E_h", unit: "°" },
  f: { tex: "f", unit: "°" },
  Ef: { tex: "E_f", unit: "°" },
  s: { tex: "s", unit: "mm" },
  d: { tex: "d", unit: "mm" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.fovea.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.fovea.symbols.${key}`) }))}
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

export function FoveaModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.fovea.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{aligned} S(E) &= S_0\left(1 + \frac{E}{E_2}\right) \\ V(E) &= \frac{E_2}{E_2 + E} \end{aligned}`}
        reads="model.threshold"
        symbols={["S", "S0", "E", "E2", "V"]}
      />
      <p>{m("anstis")}</p>
      <Formula
        tex={String.raw`E_h = E_2\left(\frac{h}{S_0} - 1\right)`}
        reads="model.reach"
        symbols={["Eh", "h", "S0", "E2"]}
      />
      <Formula tex={String.raw`E_f = \frac{f}{0.5}`} reads="model.crowd" symbols={["Ef", "f"]} />
      <p>{m("crowding")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function FoveaComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.fovea.computed.${key}`);
  return (
    <>
      <Formula tex={String.raw`E = \arctan\frac{s}{d}`} reads="computed.angle" symbols={["E", "s", "d"]} />
      <p>{c("letters")}</p>
      <p>{c("test")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FoveaTrick({ mine }: { mine: readonly Mine[] }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.fovea.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("grown")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ThresholdView mine={mine} />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("measured")}</p>
      <p>{s("cones")}</p>
      <Linked text={s("blindspot")} exhibit="blindspot" />
      <Linked text={s("eye")} exhibit="eye" />
    </>
  );
}

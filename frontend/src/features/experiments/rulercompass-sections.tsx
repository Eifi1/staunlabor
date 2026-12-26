/**
 * The text below the play of "What ruler and compass cannot do": `RulercompassModel`, `RulercompassComputed`, `RulercompassTrick`.
 *
 * Apart from `rulercompass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `rulercompass-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { DialView } from "./rulercompass-views";

/** Every symbol of the page's formulas; its meaning is `experiments.rulercompass.symbols.<key>`. */
const SYMBOLS = {
  theta: { tex: String.raw`\theta`, unit: "°" },
  beta: { tex: String.raw`\beta`, unit: "°" },
  a: { tex: "a_n", unit: "°" },
  n: { tex: "n" },
  p: { tex: "p" },
  q: { tex: "q" },
  s: { tex: "s" },
  c: { tex: "c" },
  h: { tex: "h", unit: "cm" },
  x: { tex: "x", unit: "cm" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.rulercompass.model.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.rulercompass.symbols.${key}`) }))}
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

export function RulercompassModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rulercompass.model.${key}`);
  return (
    <>
      <p>{m("halving")}</p>
      <Formula
        tex={String.raw`a_n = \frac{\theta}{3}\left(1 - \left(-\tfrac12\right)^n\right)`}
        reads="series"
        symbols={["a", "theta", "n"]}
      />
      <p>{m("steps")}</p>
      <Formula tex={String.raw`s = p \pm \sqrt{q}`} reads="root" symbols={["s", "p", "q"]} />
      <p>{m("third")}</p>
      <Formula tex={String.raw`\cos\theta = 4c^3 - 3c`} reads="triple" symbols={["theta", "c"]} />
      <p>{m("sixty")}</p>
      <Formula tex="8c^3 - 6c - 1 = 0" reads="cubic" symbols={["c"]} />
      <p>{m("degree")}</p>
      <p>{m("ruler")}</p>
      <Formula tex={String.raw`\theta = \beta + 2\beta = 3\beta`} reads="neusis" symbols={["theta", "beta"]} />
      <p>{m("paper")}</p>
      <Formula tex={String.raw`\tan\frac{\theta}{3} = \frac{h}{x}`} reads="fold" symbols={["theta", "h", "x"]} />
    </>
  );
}

export function RulercompassComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rulercompass.computed.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <p>{c("degrees")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RulercompassTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rulercompass.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("some")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DialView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("more")}</p>
      <p>{s("history")}</p>
      <Linked text={s("bridges_link")} exhibit="bridges" />
      <Linked text={s("linkage_link")} exhibit="linkage" />
    </>
  );
}

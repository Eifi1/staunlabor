/**
 * The text below the play of "The giant at the end of the corridor": `CorridorModel`, `CorridorComputed`,
 * `CorridorTrick`.
 *
 * Apart from `corridor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `corridor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas; its meaning is `experiments.corridor.symbols.<key>`. */
const SYMBOLS = {
  H: { tex: "H", unit: "m" },
  h: { tex: "h", unit: "m" },
  a: { tex: "a", unit: "m" },
  b: { tex: "b", unit: "m" },
  V: { tex: "V", unit: "" },
  i: { tex: "i", unit: "" },
  m: { tex: "m", unit: "" },
  D: { tex: String.raw`\Delta`, unit: "%" },
  t: { tex: "t", unit: "" },
  s: { tex: "s", unit: "%" },
  n: { tex: "n", unit: "" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.corridor.${reads}`)}
      symbols={symbols.map((key) => ({
        tex: SYMBOLS[key].tex,
        meaning: t(`experiments.corridor.symbols.${key}`),
        ...(SYMBOLS[key].unit ? { unit: SYMBOLS[key].unit } : {}),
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

export function CorridorModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.corridor.model.${key}`);
  return (
    <>
      <p>{m("answer")}</p>
      <Formula tex={String.raw`H = h\,\frac{b}{a}`} reads="model.giant" symbols={["H", "h", "b", "a"]} />
      <Formula tex={String.raw`V = \left(\frac{b}{a}\right)^{i}`} reads="model.law" symbols={["V", "b", "a", "i"]} />
      <p>{m("numbers")}</p>
      <p>{m("cues")}</p>
      <p>{m("limits")}</p>
      <p>{m("debate")}</p>
    </>
  );
}

export function CorridorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.corridor.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\begin{gathered} V = \frac{1}{m} \\ i = \frac{\ln V}{\ln (b/a)} \end{gathered}`}
        reads="computed.reading"
        symbols={["V", "m", "i", "b", "a"]}
      />
      <Formula tex={String.raw`\Delta = \frac{t\,s}{\sqrt{n}}`} reads="computed.band" symbols={["D", "t", "s", "n"]} />
      <p>{c("drawing")}</p>
      <p>{c("yours")}</p>
    </>
  );
}

export function CorridorTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.corridor.sweet.${key}`);
  return (
    <>
      <p>{s("turn")}</p>
      <p>{s("brain")}</p>
      <Linked text={s("room")} exhibit="room" />
      <Linked text={s("moon")} exhibit="moonillusion" />
      <Linked text={s("misjudge")} exhibit="misjudge" />
    </>
  );
}

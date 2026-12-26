/**
 * The text below the play of "Corners minus edges plus faces": `EulersolidModel`, `EulersolidComputed`, `EulersolidTrick`.
 *
 * Apart from `eulersolid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `eulersolid-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SharesView } from "./eulersolid-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas; its meaning is `experiments.eulersolid.symbols.<key>`. All are counts, without a unit. */
const SYMBOLS = {
  V: { tex: "V" },
  E: { tex: "E" },
  F: { tex: "F" },
  q: { tex: "q" },
  n: { tex: "n" },
  g: { tex: "g" },
  P: { tex: "P" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.eulersolid.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.eulersolid.symbols.${key}`) }))}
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

export function EulersolidModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.eulersolid.model.${key}`);
  return (
    <>
      <p>{m("count")}</p>
      <Formula tex="V - E + F = 2" reads="model.balance" symbols={["V", "E", "F"]} />
      <p>{m("moves")}</p>
      <Formula tex="(q - 1) - q + 1 = 0" reads="model.cut" symbols={["q"]} />
      <Formula tex="1 - n + (n - 1) = 0" reads="model.roof" symbols={["n"]} />
      <p>{m("why")}</p>
      <p>{m("hole")}</p>
      <Formula tex="V - E + F = 2 - 2g" reads="model.ring" symbols={["V", "E", "F", "g"]} />
      <p>{m("pattern")}</p>
      <Formula tex={String.raw`\frac{n}{3} - \frac{n}{2} + 1 = 1 - \frac{n}{6}`} reads="model.share" symbols={["n"]} />
      <Formula tex={String.raw`\frac{P}{6} = 2 \;\Rightarrow\; P = 12`} reads="model.pentagons" symbols={["P"]} />
      <p>{m("regular")}</p>
      <Formula
        tex={String.raw`\frac{1}{n} + \frac{1}{q} = \frac{1}{2} + \frac{1}{E}`}
        reads="model.five"
        symbols={["n", "q", "E"]}
      />
    </>
  );
}

export function EulersolidComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.eulersolid.computed.${key}`);
  return (
    <>
      <p>{c("counted")}</p>
      <p>{c("shape")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EulersolidTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.eulersolid.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SharesView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.eulersolid.shares.caption")}
        </figcaption>
      </figure>
      <p>{s("hexagons")}</p>
      <p>{s("dome")}</p>
      <p>{s("balls")}</p>
      <p>{s("history")}</p>
      <Linked text={s("honeycomb_link")} exhibit="honeycomb" />
      <Linked text={s("spacefill_link")} exhibit="spacefill" />
    </>
  );
}

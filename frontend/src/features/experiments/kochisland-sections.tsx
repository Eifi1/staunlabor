/**
 * The text below the play of "The island with an endless shore": `KochislandModel`, `KochislandComputed`, `KochislandTrick`.
 *
 * Apart from `kochisland-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `kochisland-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { GrowthView, PlantView } from "./kochisland-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.kochisland.symbols.<key>`. */
const SYMBOLS = {
  k: { tex: "k" },
  alpha: { tex: String.raw`\alpha`, unit: "°" },
  U: { tex: "U_n", unit: "mm" },
  s: { tex: "s", unit: "mm" },
  n: { tex: "n" },
  A0: { tex: "A_0", unit: "mm²" },
  Aend: { tex: String.raw`A_\infty`, unit: "mm²" },
  D: { tex: "D" },
  F: { tex: "F" },
  X: { tex: "X" },
  turn: { tex: "+,\\ -" },
  keep: { tex: "[\\ ,\\ ]" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.kochisland.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.kochisland.symbols.${key}`) }))}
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

export function KochislandModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.kochisland.model.${key}`);
  return (
    <>
      <p>{m("rule")}</p>
      <Formula tex={String.raw`k = 2 + 2\cos\alpha`} reads="model.shrink" symbols={["k", "alpha"]} />
      <p>{m("more")}</p>
      <Formula
        tex={String.raw`U_n = 3\,s\left(\frac{4}{k}\right)^{n}`}
        reads="model.shore"
        symbols={["U", "s", "k", "n"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("less")}</p>
      <Formula tex={String.raw`A_\infty = \frac85\,A_0`} reads="model.area" symbols={["Aend", "A0"]} />
      <p>{m("between")}</p>
      <Formula tex={String.raw`D = \frac{\ln 4}{\ln k}`} reads="model.dimension" symbols={["D", "k"]} />
      <p>{m("history")}</p>
    </>
  );
}

export function KochislandComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.kochisland.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula
        tex={String.raw`A_\infty = A_0 + \frac{3\,s^2\sin\alpha\cos\alpha}{k^2 - 4}`}
        reads="computed.area"
        symbols={["Aend", "A0", "s", "alpha", "k"]}
      />
      <p>{c("lens")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function KochislandTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.kochisland.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GrowthView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.kochisland.growth.caption")}
        </figcaption>
      </figure>
      <p>{s("real")}</p>
      <p>{s("word")}</p>
      <Formula tex="F \to F{+}F{-}{-}F{+}F" reads="sweet.koch_rule" symbols={["F", "turn"]} />
      <p>{s("plant")}</p>
      <Formula
        tex={String.raw`\begin{aligned}X &\to F{+}[[X]{-}X]{-}F[{-}FX]{+}X\\ F &\to FF\end{aligned}`}
        reads="sweet.plant_rule"
        symbols={["X", "F", "turn", "keep"]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PlantView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.kochisland.plant.caption")}
        </figcaption>
      </figure>
      <Linked text={s("coastline_link")} exhibit="coastline" />
      <Linked text={s("chaosgame_link")} exhibit="chaosgame" />
    </>
  );
}

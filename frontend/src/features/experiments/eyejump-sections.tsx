/**
 * The text below the play of the hand that stands still: `EyejumpModel`, `EyejumpComputed`, `EyejumpTrick`.
 *
 * Apart from `eyejump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `eyejump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { RivalChart } from "./eyejump-views";
import type { Look } from "./simulate/eyejump";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.eyejump.symbols.<key>`. */
const SYMBOLS = {
  D: { tex: "D", unit: "ms" },
  A: { tex: "A", unit: "°" },
  E: { tex: "E", unit: "ms" },
  L: { tex: "L", unit: "ms" },
  S: { tex: "S", unit: "ms" },
  R: { tex: "R", unit: "ms" },
  F: { tex: "F", unit: "ms" },
  p: { tex: "p" },
  k: { tex: "k" },
  C: { tex: "C", unit: "ms" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.eyejump.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.eyejump.symbols.${key}`) }))}
    />
  );
}

export function EyejumpModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.eyejump.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("measured")}</p>
      <Formula
        tex={String.raw`\begin{aligned} E &= D + L \\ F &= S + E \end{aligned}`}
        reads="model.filled"
        symbols={["E", "D", "L", "F", "S"]}
      />
      <p>{m("back")}</p>
      <p>{m("moved")}</p>
      <p>{m("open")}</p>
    </>
  );
}

export function EyejumpComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.eyejump.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`D = 21\,\mathrm{ms} + 2.2\,\tfrac{\mathrm{ms}}{°}\cdot A`}
        reads="computed.jump"
        symbols={["D", "A"]}
      />
      <p>{c("lines")}</p>
      <Formula tex="S = R - E" reads="computed.equal" symbols={["S", "R", "E"]} />
      <Formula tex={String.raw`p = \frac{E}{R}`} reads="computed.chance" symbols={["p", "E", "R"]} />
      <p>{c("signal")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EyejumpTrick({ start }: { start: Look | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.eyejump.sweet.${key}`);
  const title = (exhibit: "flashlag" | "oneminute") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{s("rival")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RivalChart lead_ms={start.lead_ms} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.eyejump.rival.caption")}
          </figcaption>
        </figure>
      )}
      <Formula tex={String.raw`C = R\left(1 - \frac{1}{k}\right)`} reads="sweet.faster" symbols={["C", "R", "k"]} />
      <p>{s("always")}</p>
      <p>
        {s("flashlag")} {title("flashlag")}
      </p>
      <p>
        {s("oneminute")} {title("oneminute")}
      </p>
    </>
  );
}

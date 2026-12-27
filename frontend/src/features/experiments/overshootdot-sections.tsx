/**
 * The text below the play of the dot that runs on: `OvershootdotModel`, `OvershootdotComputed`, `OvershootdotTrick`.
 *
 * Apart from `overshootdot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `overshootdot-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LeadView } from "./overshootdot-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.overshootdot.symbols.<key>`. */
const SYMBOLS = {
  d: { tex: "d", unit: "°" },
  v: { tex: "v", unit: "°/s" },
  T: { tex: "T", unit: "s" },
  phi: { tex: String.raw`\varphi`, unit: "°" },
  n: { tex: "n" },
  x: { tex: "x", unit: "%" },
  r: { tex: "r" },
  p: { tex: "p", unit: "%" },
  e: { tex: "e", unit: "%" },
  Delta: { tex: String.raw`\Delta`, unit: "%" },
  t: { tex: "t" },
  s: { tex: "s", unit: "%" },
  N: { tex: "N" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.overshootdot.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.overshootdot.symbols.${key}`) }))}
    />
  );
}

export function OvershootdotModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.overshootdot.model.${key}`);
  return (
    <>
      <p>{m("history")}</p>
      <p>{m("study")}</p>
      <Formula tex={String.raw`d = v \, T`} reads="model.rule" symbols={["d", "v", "T"]} />
      <p>{m("fails")}</p>
      <Formula tex={String.raw`\varphi = 2 \arctan \frac{1}{2n}`} reads="model.angle" symbols={["phi", "n"]} />
      <p>{m("home")}</p>
    </>
  );
}

export function OvershootdotComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.overshootdot.computed.${key}`);
  return (
    <>
      <p>{c("run")}</p>
      <Formula tex={String.raw`x = r \, (p - e)`} reads="computed.shift" symbols={["x", "r", "p", "e"]} />
      <Formula
        tex={String.raw`\Delta = \frac{t \, s}{\sqrt{N}}`}
        reads="computed.band"
        symbols={["Delta", "t", "s", "N"]}
      />
      <p>{c("model")}</p>
      <p>{c("screen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OvershootdotTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.overshootdot.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("eyes")}</p>
      <p>{s("expect")}</p>
      <p>{s("time")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LeadView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.overshootdot.lead.caption")}
        </figcaption>
      </figure>
      <p>
        {s("flashlag")}{" "}
        <TextLink href={exhibitEntry("flashlag").path}>{t("experiments.exhibits.flashlag.title")}</TextLink>
      </p>
    </>
  );
}

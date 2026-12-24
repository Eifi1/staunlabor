/**
 * The text below the play of the two lights that are one movement: `PhiModel`,
 * `PhiComputed`, `PhiTrick`.
 *
 * Apart from `phi-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `phi-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./phi-views";
import type { Flashes } from "./simulate/phi";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.phi.symbols.<key>`. */
const SYMBOLS = {
  x: { tex: "x" },
  y: { tex: "y" },
  z: { tex: "z" },
  tau: { tex: String.raw`\tau`, unit: "ms" },
  t: { tex: "t", unit: "ms" },
  S: { tex: "S", unit: "ms" },
  y12: { tex: String.raw`y_1,\ y_2` },
  z12: { tex: String.raw`z_1,\ z_2` },
  s: { tex: "s", unit: "ms" },
  d: { tex: "d", unit: "ms" },
  G: { tex: "G", unit: "ms" },
  u: { tex: "u", unit: "ms" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.phi.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.phi.symbols.${key}`) }))}
    />
  );
}

export function PhiModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.phi.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\tau\,\frac{\mathrm{d}y}{\mathrm{d}t} = x - y, \qquad \tau\,\frac{\mathrm{d}z}{\mathrm{d}t} = y - z`}
        reads="model.lag"
        symbols={["x", "y", "z", "tau", "t"]}
      />
      <Formula
        tex={String.raw`S = \int \left(z_1\,y_2 - z_2\,y_1\right) \mathrm{d}t`}
        reads="model.compare"
        symbols={["S", "y12", "z12", "t"]}
      />
      <Formula tex={String.raw`S \propto s\,e^{-s/\tau}`} reads="model.short" symbols={["S", "s", "tau"]} />
      <p>{m("numbers")}</p>
      <p>{m("distance")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function PhiComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.phi.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{aligned} S &= \tfrac{1}{2}\big[G(s+d) - 2\,G(s) \\ &\qquad + G(s-d)\big] \\ G(u) &= (u + 2\tau)\,e^{-u/\tau} - 2\tau \\ G(-u) &= -G(u) \quad (u \ge 0) \end{aligned}`}
        reads="computed.closed"
        symbols={["S", "s", "d", "G", "u", "tau"]}
      />
      <p>{c("solved")}</p>
      <p>{c("screen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PhiTrick({ start }: { start: Flashes | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.phi.sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.phi.trick.caption")}</figcaption>
        </figure>
      )}
      <p>{t("experiments.phi.sweet.film")}</p>
      <p>
        {t("experiments.phi.sweet.strobe")}{" "}
        <TextLink href={exhibitEntry("strobe").path}>{t("experiments.exhibits.strobe.title")}</TextLink>
      </p>
    </>
  );
}

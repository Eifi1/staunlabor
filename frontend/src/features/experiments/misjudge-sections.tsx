/**
 * The text below the play of "Equal by eye": `MisjudgeModel`, `MisjudgeComputed`, `MisjudgeTrick`.
 *
 * Apart from `misjudge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `misjudge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { AngleChart } from "./misjudge-views";
import type { Setup } from "./simulate/misjudge";

/** Every symbol of the page's formulas; its meaning is `experiments.misjudge.symbols.<key>`. Lengths are counted
 *  in lengths of the line to match, `lines` true for those. */
const SYMBOLS = {
  tau: { tex: String.raw`\tau`, lines: true },
  w: { tex: "w", lines: true },
  sigma: { tex: String.raw`\sigma`, lines: true },
  c: { tex: "c", lines: false },
  alpha: { tex: String.raw`\alpha`, lines: false },
  erf: { tex: String.raw`\operatorname{erf}`, lines: false },
  u: { tex: "u", lines: true },
  g: { tex: "g(u)", lines: false },
  F: { tex: "F", lines: false },
  A: { tex: "A", lines: false },
  D: { tex: String.raw`\Delta`, lines: false },
  s: { tex: "s", lines: false },
  n: { tex: "n", lines: false },
  t: { tex: "t", lines: false },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.misjudge.symbols.${key}`);
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.misjudge.${reads}`)}
      symbols={symbols.map((key) => ({
        tex: SYMBOLS[key].tex,
        meaning: s(key),
        ...(SYMBOLS[key].lines ? { unit: s("lines") } : {}),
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

export function MisjudgeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.misjudge.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{aligned} \tau &= \frac{\int_0^w u\,c\; e^{-(uc)^2/2\sigma^2}\, g(u)\,du}{\int_0^w g(u)\,du} \\[4pt] g(u) &= e^{-u^2/2\sigma^2}, \quad c = \cos\frac{\alpha}{2} \end{aligned}`}
        reads="model.centre"
        symbols={["tau", "w", "u", "g", "sigma", "c", "alpha"]}
      />
      <Formula tex={String.raw`F = A\,\tau`} reads="model.error" symbols={["F", "A", "tau"]} />
      <p>{m("numbers")}</p>
      <p>{m("scale")}</p>
      <Formula tex={String.raw`\Delta = \frac{t\,s}{\sqrt{n}}`} reads="model.band" symbols={["D", "t", "s", "n"]} />
      <p>{m("repeats")}</p>
      <p>{m("debate")}</p>
      <p>{m("others")}</p>
    </>
  );
}

export function MisjudgeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.misjudge.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\tau = \frac{\sigma\,c\left(1 - e^{-w^2 (1 + c^2)/2\sigma^2}\right)}{(1 + c^2)\,\sqrt{\pi/2}\;\operatorname{erf}\!\left(\frac{w}{\sigma\sqrt{2}}\right)}`}
        reads="computed.closed"
        symbols={["tau", "sigma", "c", "w", "erf"]}
      />
      <p>{c("yours")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MisjudgeTrick({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.misjudge.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("turn")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AngleChart setup={setup} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.misjudge.chart.caption_angle")}
        </figcaption>
      </figure>
      <p>{s("measured")}</p>
      <Linked text={s("tiles")} exhibit="tiles" />
      <Linked text={s("room")} exhibit="room" />
      <Linked text={s("samegrey")} exhibit="samegrey" />
      <Linked text={s("weber")} exhibit="weber" />
    </>
  );
}

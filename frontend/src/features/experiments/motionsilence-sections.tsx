/**
 * The text below the play on motion that hides a change: `MotionsilenceModel`, `MotionsilenceComputed`,
 * `MotionsilenceTrick`.
 *
 * Apart from `motionsilence-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `motionsilence-match.tsx` the visitor's own measurement, `motionsilence-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PlaceView } from "./motionsilence-views";
import type { Ring } from "./simulate/motionsilence";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.motionsilence.symbols.<key>`. */
const SYMBOLS = {
  vs: { tex: "v_s", unit: "°/s" },
  v: { tex: "v", unit: "°/s" },
  dx: { tex: String.raw`\Delta x`, unit: "rad" },
  f: { tex: "f", unit: "Hz" },
  alpha: { tex: String.raw`\alpha`, unit: "1/rad" },
  beta: { tex: String.raw`\beta` },
  a: { tex: "a" },
  N: { tex: "N" },
  T: { tex: "T", unit: "s" },
  k: { tex: "k" },
  w: { tex: "w", unit: "°/s" },
  t: { tex: "t", unit: "s" },
  d: { tex: "d", unit: "cm" },
  B: { tex: "B", unit: "cm" },
  q: { tex: "q" },
  n: { tex: "n" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.motionsilence.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.motionsilence.symbols.${key}`) }))}
    />
  );
}

/** A sentence that ends in the link to another exhibit. */
function Beside({ words, exhibit }: { words: string; exhibit: "changeblind" | "crowding" }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function MotionsilenceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.motionsilence.model.${key}`);
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("measured")}</p>
      <Formula
        tex={String.raw`\begin{aligned} v_s &= \Delta x\, e^{\alpha\,\Delta x + \beta}\, f^{\,a} \\ \alpha &= -1.4622, \\ \beta &= 6.9720, \\ a &= 0.2725 \end{aligned}`}
        reads="model.fit"
        symbols={["vs", "dx", "f", "alpha", "beta", "a"]}
      />
      <Formula
        tex={String.raw`\Delta x = \frac{2\pi}{N}, \qquad f = \frac{1}{T}`}
        reads="model.setting"
        symbols={["dx", "N", "f", "T"]}
      />
      <p>{m("numbers")}</p>
      <Formula tex={String.raw`k = \frac{v}{v_s}`} reads="model.index" symbols={["k", "v", "vs"]} />
      <p>{m("why")}</p>
      <Beside words={m("changeblind")} exhibit="changeblind" />
      <Beside words={m("crowding")} exhibit="crowding" />
    </>
  );
}

export function MotionsilenceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.motionsilence.computed.${key}`);
  return (
    <>
      <p>{c("degrees")}</p>
      <Formula
        tex={String.raw`w = 6.42^\circ \cdot \frac{\pi\, v}{180^\circ}`}
        reads="computed.eye"
        symbols={["w", "v"]}
      />
      <Formula
        tex={String.raw`\frac{d}{B} = \frac{1}{2\tan 6.42^\circ} = 4.4`}
        reads="computed.seat"
        symbols={["d", "B"]}
      />
      <Formula tex={String.raw`q = 2^{\,n/4}`} reads="computed.match" symbols={["q", "n"]} />
      <p>{c("factor")}</p>
      <p>{c("left_out")}</p>
      <p>{c("others")}</p>
    </>
  );
}

/** What one place on the ring sees, standing and turning, on the page's first ring. */
export function MotionsilenceTrick({ start }: { start: Ring | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.motionsilence.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PlaceView ring={start} />
          <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
        </figure>
      )}
      <Formula
        tex={String.raw`t = \frac{0.92^\circ}{6.42^\circ} \cdot \frac{180^\circ}{\pi\, v}`}
        reads="sweet.stay"
        symbols={["t", "v"]}
      />
      <p>{s("follow")}</p>
    </>
  );
}

/**
 * The text below the siren exhibit's play: `SirenBuild`, `SirenModel`, `SirenComputed`, `SirenTrick`.
 *
 * Apart from `siren-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `siren-views.tsx` the drawings.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  CHORD,
  HOLE,
  MOST_SHIFT,
  NARROWEST_HOLE,
  NOZZLE,
  TURNS_PER_S,
  WIDEST_HOLE,
  WIDEST_NOZZLE,
  figures,
  type Disc,
} from "./simulate/siren";
import { STAGE, VIEW_FRAME } from "./stage";
import { Equation } from "@eifi1/ui-kit/math";

/** The page's start, as the defaults carry it: the disc and its speed. */
export type SirenStart = Disc & { turns_per_s: number };
/** The trick's drawing: the four rings' tones over the speed, both axes
 *  logarithmic. */
const TRICK = { width: 320, height: 200, left: 40, right: 310, top: 12, base: 166 };
const TRICK_TURNS = [1, 40] as const;
const TRICK_HZ = [20, 2000] as const;

/** Seebeck's ring with its gaps set: every second one `shift` of the spacing shorter. */
export function withShift(disc: SirenStart, shift: number): SirenStart {
  const seebeck = seebeckHoles(disc);
  return {
    ...disc,
    rings: disc.rings.map((r) => (r.holes === seebeck ? { ...r, shift: Math.min(MOST_SHIFT, Math.max(0, shift)) } : r)),
  };
}

/** Seebeck's ring: the one whose gaps may alternate, fewest holes. */
export function seebeckHoles(disc: Disc): number {
  const chordHoles: readonly number[] = CHORD;
  return Math.min(...disc.rings.filter((r) => !chordHoles.includes(r.holes)).map((r) => r.holes));
}

export function SirenBuild({ disc, onChange }: { disc: SirenStart; onChange: (next: SirenStart) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.siren.change.${key}`);
  const seebeck = seebeckHoles(disc);
  const shift = disc.rings.find((r) => r.holes === seebeck)?.shift ?? 0;
  // The lower tone's line does not depend on the speed; evenly spaced, there is none.
  const lower = shift > 0 ? figures(disc, seebeck, TURNS_PER_S).lower_share : null;
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("hole")}
          unit="%"
          value={disc.hole * 100}
          min={NARROWEST_HOLE * 100}
          max={WIDEST_HOLE * 100}
          step={1}
          digits={0}
          marks={[HOLE * 100, WIDEST_HOLE * 100]}
          hint={c("hole_hint")}
          onChange={(v) => onChange({ ...disc, hole: v / 100 })}
        />
        <SliderField
          label={c("nozzle")}
          unit="%"
          value={disc.nozzle * 100}
          min={0}
          max={WIDEST_NOZZLE * 100}
          step={1}
          digits={0}
          marks={[0, NOZZLE * 100, WIDEST_NOZZLE * 100]}
          hint={c("nozzle_hint")}
          onChange={(v) => onChange({ ...disc, nozzle: v / 100 })}
        />
        <SliderField
          label={c("shift")}
          unit="%"
          value={shift * 100}
          min={0}
          max={MOST_SHIFT * 100}
          step={0.5}
          digits={1}
          marks={[5, 10, 100 / 6]}
          hint={c("shift_hint")}
          onChange={(v) => onChange(withShift(disc, v / 100))}
        />
      </div>
      <Figures
        tiles={[
          { key: "open", label: c("open"), value: Math.max(disc.hole, disc.nozzle) * 100, digits: 0, unit: "%" },
          {
            key: "lower",
            label: c("lower"),
            value: lower === null ? null : lower * 100,
            digits: 1,
            unit: "%",
          },
        ]}
      />
    </WidgetCard>
  );
}

export function SirenModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.siren.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.siren.model.intro")}</p>
      <Equation
        tex={String.raw`f = N\,n`}
        reads={t("experiments.siren.model.tone")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "N", meaning: s("N") },
          { tex: "n", meaning: s("n"), unit: "1/s" },
        ]}
      />
      <p>{t("experiments.siren.model.rings")}</p>
      <Equation
        tex={String.raw`f_{24} : f_{30} : f_{36} : f_{48} = 24 : 30 : 36 : 48 = 4 : 5 : 6 : 8`}
        reads={t("experiments.siren.model.chord")}
        symbols={[{ tex: String.raw`f_{N}`, meaning: s("f_N"), unit: "Hz" }]}
      />
      <p>{t("experiments.siren.model.puff")}</p>
      <Equation
        tex={String.raw`A_k = 2\,\max(a, b)\,\left|\frac{\sin \pi k a}{\pi k a}\cdot\frac{\sin \pi k b}{\pi k b}\right|, \qquad f_k = k\,f`}
        reads={t("experiments.siren.model.lines")}
        symbols={[
          { tex: "A_k", meaning: s("A_k") },
          { tex: "k", meaning: s("k") },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b") },
          { tex: "f_k", meaning: s("f_k"), unit: "Hz" },
        ]}
      />
      <p>{t("experiments.siren.model.seebeck")}</p>
      <Equation
        tex={String.raw`A_m = 2\,\left|G\!\left(\tfrac{m}{2}\right)\right|\,\left|\cos\frac{\pi m (1 - \varepsilon)}{2}\right|, \qquad f_m = m\,\frac{f}{2}`}
        reads={t("experiments.siren.model.pairs")}
        symbols={[
          { tex: "A_m", meaning: s("A_m") },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`G(\nu)`, meaning: s("G") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "f_m", meaning: s("f_m"), unit: "Hz" },
        ]}
      />
      <p>{t("experiments.siren.model.ear")}</p>
    </>
  );
}

export function SirenComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.siren.computed.${key}`);
  const s = (key: string) => t(`experiments.siren.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`q = 69 + 12\,\log_2\frac{f}{440\ \text{Hz}}, \qquad c = 100\,\big(q - \operatorname{round}(q)\big)`}
        reads={c("note")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "Cent" },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The chord's four tones over the speed, both axes logarithmic: four
 *  parallel lines, their gaps the chord's intervals at every speed. */
function ParallelTones() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const plot = useId();
  const lx = (turns: number) =>
    TRICK.left +
    ((TRICK.right - TRICK.left) * Math.log(turns / TRICK_TURNS[0])) / Math.log(TRICK_TURNS[1] / TRICK_TURNS[0]);
  const ly = (hz: number) =>
    TRICK.base - ((TRICK.base - TRICK.top) * Math.log(hz / TRICK_HZ[0])) / Math.log(TRICK_HZ[1] / TRICK_HZ[0]);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.siren.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={plot}>
          <rect x={TRICK.left} y={TRICK.top} width={TRICK.right - TRICK.left} height={TRICK.base - TRICK.top} />
        </clipPath>
      </defs>
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[1, 2, 5, 10, 20, 40].map((turns) => (
        <text key={turns} x={lx(turns)} y={TRICK.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
          {formatNumber(turns, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.base + 24} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.siren.trick.turns")}
      </text>
      {[20, 50, 100, 200, 500, 1000, 2000].map((hz) => (
        <text key={hz} x={TRICK.left - 4} y={ly(hz) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={TRICK.left + 4} y={TRICK.top + 8} fontSize={8} className="fill-current">
        Hz
      </text>
      <g clipPath={`url(#${plot})`}>
        {CHORD.map((holes, i) => (
          <line
            key={holes}
            x1={lx(TRICK_TURNS[0])}
            y1={ly(holes * TRICK_TURNS[0])}
            x2={lx(TRICK_TURNS[1])}
            y2={ly(holes * TRICK_TURNS[1])}
            stroke={hue(i)}
            strokeWidth={2}
          />
        ))}
      </g>
      {/* The rings' names as a key in the empty corner the lines leave, low
          on the right: along the lines, 7 units apart, they stood on one another. */}
      {CHORD.map((holes, i) => (
        <text
          key={holes}
          x={TRICK.right - 72 + 18 * i}
          y={TRICK.base - 8}
          fontSize={9}
          textAnchor="middle"
          fontWeight={600}
          fill={hue(i)}
        >
          {holes}
        </text>
      ))}
    </svg>
  );
}

export function SirenTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.siren.sweet.trick")}</p>
      <p>{t("experiments.siren.sweet.numbers")}</p>
      <p>{t("experiments.siren.sweet.sources")}</p>
      <figure className="space-y-1">
        <ParallelTones />
        <figcaption className="text-center text-caption text-muted">{t("experiments.siren.trick.caption")}</figcaption>
      </figure>
    </>
  );
}

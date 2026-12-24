/**
 * The drawings of the noisy line on an error that gives itself away: `LineView`, `ChanceChart`.
 *
 * Apart from `hamming-views.tsx` (the word's drawings) from the first line (the
 * size limits, Marcel, 2026-12-11). Every character and every chance drawn is
 * the port's (`simulate/hamming.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { chances, type Sent } from "./simulate/hamming";
import { STAGE, VIEW_FRAME } from "./stage";

/** The texts in their own units: the label column, a character's pitch, the characters a line, a line's height. */
const TEXT = { width: 480, left: 104, pitch: 15.5, perLine: 24, line: 20, gap: 12, top: 10 };
const BARE_HUE = 4;
const CODED_HUE = 0;
const EXTRA_HUE = 3;

/** A row of characters, wrapped every `TEXT.perLine`; a wrong one on a band of the danger tone. */
function Characters({ shown, wrong: places, top }: { shown: string[]; wrong: number[]; top: number }) {
  return (
    <>
      {shown.map((ch, i) => {
        const x = TEXT.left + (i % TEXT.perLine) * TEXT.pitch;
        const y = top + Math.floor(i / TEXT.perLine) * TEXT.line;
        const wrong = places.includes(i);
        return (
          <g key={i} className={wrong ? "text-danger" : undefined}>
            {wrong && (
              <rect
                x={x}
                y={y + 2}
                width={TEXT.pitch - 1}
                height={TEXT.line - 3}
                rx={2}
                className="fill-current"
                fillOpacity={0.18}
              />
            )}
            <text
              x={x + TEXT.pitch / 2}
              y={y + TEXT.line - 5}
              fontSize={13}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
              textAnchor="middle"
              textLength={[...ch].length > 1 ? TEXT.pitch - 2 : undefined}
              lengthAdjust="spacingAndGlyphs"
              className="fill-current"
            >
              {ch}
            </text>
          </g>
        );
      })}
    </>
  );
}

/**
 * The text three times, one character a cell: as typed and sent, as it
 * arrives bare, and as it arrives in Hamming's blocks of seven, mended. A
 * character whose bytes arrive wrong stands on a band of the danger tone; a
 * byte sequence that is no character shows as "�", a control character as "·".
 */
export function LineView({ sent }: { sent: Sent }) {
  const { t } = useTranslation();
  const lines = Math.max(1, Math.ceil(sent.characters.length / TEXT.perLine));
  const block = lines * TEXT.line + TEXT.gap;
  const rows = [
    { key: "sent", shown: sent.shown, wrong: [] },
    { key: "bare", shown: sent.bare, wrong: sent.bare_wrong },
    { key: "coded", shown: sent.coded, wrong: sent.coded_wrong },
  ];
  const height = TEXT.top + rows.length * block;
  return (
    <svg
      viewBox={`0 0 ${TEXT.width} ${height}`}
      role="img"
      aria-label={t("experiments.hamming.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, shown, wrong }, r) => {
        const top = TEXT.top + r * block;
        return (
          <g key={key}>
            <text x={8} y={top + TEXT.line - 5} fontSize={11} className="fill-current">
              {t(`experiments.hamming.line.rows.${key}`)}
            </text>
            <Characters shown={shown} wrong={wrong} top={top} />
          </g>
        );
      })}
    </svg>
  );
}

/** The chart's frame, in its own units: the axes and the noise it spans. */
const CHART = { width: 320, height: 214, left: 40, right: 300, base: 182, top: 20, most: 0.2, steps: 80 };

/**
 * The chance a block of four message bits arrives right, over the line's
 * noise from naught to a fifth: four bare bits, Hamming's seven, and with the
 * eighth bit right or at least found out (dashed). A dashed line at the
 * noise set, a dot on each curve there.
 */
export function ChanceChart({ noise }: { noise: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (p: number) => CHART.left + (p / CHART.most) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const grid = Array.from({ length: CHART.steps + 1 }, (_, i) => (i / CHART.steps) * CHART.most);
  const curves = [
    { key: "bare", hue: BARE_HUE, dash: undefined, of: (p: number) => chances(p).bare },
    { key: "coded", hue: CODED_HUE, dash: undefined, of: (p: number) => chances(p).right },
    { key: "extra", hue: EXTRA_HUE, dash: "5 3", of: (p: number) => 1 - chances(p, true).wrong },
  ];
  const at = Math.min(noise, CHART.most);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hamming.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 0.25, 0.5, 0.75, 1].map((share) => (
        <text key={share} x={CHART.left - 4} y={y(share) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(share * 100, 0, locale)}
        </text>
      ))}
      {[0, 0.05, 0.1, 0.15, 0.2].map((p) => (
        <text key={p} x={x(p)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(p * 100, 0, locale)}
        </text>
      ))}
      <line x1={x(at)} y1={CHART.top} x2={x(at)} y2={CHART.base} stroke="currentColor" strokeDasharray="4 3" />
      {curves.map((c) => (
        <g key={c.key}>
          <polyline
            points={grid.map((p) => `${x(p).toFixed(1)},${y(c.of(p)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(c.hue)}
            strokeWidth={2}
            strokeDasharray={c.dash}
          />
          <circle cx={x(at)} cy={y(c.of(at))} r={4} fill={hue(c.hue)} />
        </g>
      ))}
      {/* The legend in the lower left, where no curve comes below a fifth of noise. */}
      {curves.map((c, i) => (
        <g key={c.key}>
          <line
            x1={CHART.left + 10}
            y1={y(0.3 - 0.1 * i) - 3}
            x2={CHART.left + 28}
            y2={y(0.3 - 0.1 * i) - 3}
            stroke={hue(c.hue)}
            strokeWidth={2}
            strokeDasharray={c.dash}
          />
          <text x={CHART.left + 32} y={y(0.3 - 0.1 * i)} fontSize={9} className="fill-current">
            {t(`experiments.hamming.chart.${c.key}`)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.hamming.chart.axis_noise")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.hamming.chart.axis_right")}
      </text>
    </svg>
  );
}

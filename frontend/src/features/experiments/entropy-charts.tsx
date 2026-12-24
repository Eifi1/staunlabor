/**
 * The charts below the play on how much is in a message: `TrickView`, `ContextView`.
 *
 * Apart from `entropy-views.tsx` (the code's drawings) from the first line (the
 * size limits, Marcel, 2026-12-11). The words and shares drawn are the port's
 * (`simulate/entropy.ts`), and so are Shannon's measured figures.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { shownSymbol } from "./entropy-views";
import { CONTEXTS, GUESSED, type Code } from "./simulate/entropy";
import { STAGE, VIEW_FRAME } from "./stage";

/** The trick's chart in its own units: the axes; the most characters named at one point. */
const TRICK = { width: 400, height: 270, left: 34, right: 386, base: 236, top: 22, named: 3 };

/** The characters that share a share and a word's length stand at one point: their names joined. */
function points(code: Code) {
  const at = new Map<string, { ideal: number; bits: number; names: string[] }>();
  code.symbols.forEach((symbol, i) => {
    const key = `${code.weights[i]}:${code.words[i].length}`;
    const point = at.get(key) ?? { ideal: code.ideal[i], bits: code.words[i].length, names: [] };
    point.names.push(shownSymbol(symbol));
    at.set(key, point);
  });
  return [...at.values()];
}

/**
 * Every character of the code in the play: along the axis its share, halved
 * from mark to mark, upwards the bits of its word. The line is log₂(1/p), a
 * bit more each time the share halves; Huffman's words, whole bits, keep as
 * near to it as whole bits can.
 */
export function TrickView({ code }: { code: Code }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = Math.max(2, Math.ceil(Math.max(...code.ideal, ...code.words.map((w) => w.length))));
  const x = (ideal: number) => TRICK.left + (ideal / most) * (TRICK.right - TRICK.left);
  const y = (bits: number) => TRICK.base - (bits / most) * (TRICK.base - TRICK.top);
  const every = most > 9 ? 2 : 1;
  const marks = Array.from({ length: Math.floor(most / every) + 1 }, (_, i) => i * every);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.entropy.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {marks.map((m) => (
        <g key={m}>
          <line x1={TRICK.left} x2={TRICK.right} y1={y(m)} y2={y(m)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={TRICK.left - 6} y={y(m) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {m}
          </text>
          <text x={x(m)} y={TRICK.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {m === 0 ? "1" : `1/${2 ** m}`}
          </text>
        </g>
      ))}
      <line x1={TRICK.left} x2={TRICK.right} y1={TRICK.base} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} x2={TRICK.left} y1={TRICK.base} y2={TRICK.top} stroke="currentColor" />
      <line x1={x(0)} y1={y(0)} x2={x(most)} y2={y(most)} stroke={hue(2)} strokeWidth={2} strokeDasharray="6 4" />
      {points(code).map((p) => (
        <g key={`${p.ideal}:${p.bits}`}>
          <circle cx={x(p.ideal)} cy={y(p.bits)} r={3.5} fill={hue(0)} />
          {/* Beside the dot, on the side away from the line. */}
          <text
            x={x(p.ideal) + (p.bits >= p.ideal ? -6 : 6)}
            y={y(p.bits) + (p.bits >= p.ideal ? -3 : 10)}
            fontSize={10.5}
            textAnchor={p.bits >= p.ideal ? "end" : "start"}
            className="fill-current"
          >
            {p.names.slice(0, TRICK.named).join("") + (p.names.length > TRICK.named ? "…" : "")}
          </text>
        </g>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.entropy.trick.axis_bits")}
      </text>
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.entropy.trick.axis_share")}
      </text>
    </svg>
  );
}

/** Shannon's chart in its own units: letters known before 0 to 14, then 100 after a gap. */
const CONTEXT = { width: 400, height: 230, left: 30, right: 352, far: 382, base: 194, top: 20, known: 14, most: 5 };

/**
 * Shannon's figures for English: how many bits the next letter still carries,
 * against the letters known before it. The band is what a person's guesses
 * allow, between his lower and his upper bound; the squares are counted from
 * tables of letters, pairs and triples.
 */
export function ContextView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (known: number) =>
    known > CONTEXT.known
      ? CONTEXT.far
      : CONTEXT.left + 8 + (known / CONTEXT.known) * (CONTEXT.right - CONTEXT.left - 8);
  const y = (bits: number) => CONTEXT.base - (bits / CONTEXT.most) * (CONTEXT.base - CONTEXT.top);
  const near = GUESSED.filter(([n]) => n - 1 <= CONTEXT.known);
  const line = (column: 1 | 2) => near.map((g) => `${x(g[0] - 1).toFixed(1)},${y(g[column]).toFixed(1)}`);
  const [farN, farUpper, farLower] = GUESSED[GUESSED.length - 1];
  return (
    <svg
      viewBox={`0 0 ${CONTEXT.width} ${CONTEXT.height}`}
      role="img"
      aria-label={t("experiments.entropy.view_context")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1, 2, 3, 4, 5].map((bits) => (
        <g key={bits}>
          <line
            x1={CONTEXT.left}
            x2={CONTEXT.width - 8}
            y1={y(bits)}
            y2={y(bits)}
            stroke="currentColor"
            strokeOpacity={bits === 0 ? 1 : 0.15}
          />
          <text x={CONTEXT.left - 5} y={y(bits) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {bits}
          </text>
        </g>
      ))}
      <polygon points={[...line(1), ...line(2).reverse()].join(" ")} fill={hue(0)} fillOpacity={0.25} />
      <polyline points={line(1).join(" ")} fill="none" stroke={hue(0)} strokeWidth={2} />
      <polyline points={line(2).join(" ")} fill="none" stroke={hue(0)} strokeWidth={2} />
      <rect
        x={x(farN) - 5}
        y={y(farUpper)}
        width={10}
        height={y(farLower) - y(farUpper)}
        fill={hue(0)}
        fillOpacity={0.25}
        stroke={hue(0)}
        strokeWidth={2}
      />
      <text x={x(farN)} y={y(farUpper) - 5} fontSize={10} textAnchor="middle" className="fill-current">
        {formatNumber(farUpper, 1, locale)}
      </text>
      <text x={x(farN)} y={y(farLower) + 12} fontSize={10} textAnchor="middle" className="fill-current">
        {formatNumber(farLower, 1, locale)}
      </text>
      {CONTEXTS.slice(1).map((bits, known) => (
        <rect key={known} x={x(known) - 3.5} y={y(bits) - 3.5} width={7} height={7} fill={hue(3)} />
      ))}
      {[0, 2, 4, 6, 8, 10, 12, 14].map((known) => (
        <text key={known} x={x(known)} y={CONTEXT.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {known}
        </text>
      ))}
      <text x={x(farN)} y={CONTEXT.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
        {farN}
      </text>
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.entropy.context.axis_bits")}
      </text>
      <text x={CONTEXT.width - 8} y={CONTEXT.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.entropy.context.axis_known")}
      </text>
    </svg>
  );
}

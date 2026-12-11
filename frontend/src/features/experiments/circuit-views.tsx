/**
 * The drawings of the circuit exhibit's page: `CircuitView`, `TwinView`.
 *
 * Apart from `circuit-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `circuit-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { VIEW_FRAME } from "./stage";

/** The meter's needle at full scale, either side of zero. */
const NEEDLE_DEG = 50;
/** The twin's block at full charge, in the drawing's units. */
const TWIN_REACH = 70;

export const CAPACITOR_HUE = 0;
export const COIL_HUE = 1;

/** `charge` is `q/q₀` (−1 to 1), `needle` the current over the meter's range (clamped). */
export function CircuitView({ charge, needle, thrown }: { charge: number; needle: number; thrown: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const lever = thrown ? [136, 26] : [84, 26];
  const angle = Math.max(-1, Math.min(1, needle)) * NEEDLE_DEG;
  const sign = charge >= 0 ? ["+", "−"] : ["−", "+"];
  const loops = Array.from({ length: 6 }, () => "a 4 4 0 0 1 0 8").join(" ");
  return (
    <svg viewBox="0 0 260 150" role="img" aria-label={t("experiments.circuit.view")} className={VIEW_FRAME}>
      <g fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke">
        {/* The battery's branch, the capacitor's and the coil's, and the wire under them all. */}
        <polyline points="82,24 30,24 30,74" />
        <line x1={30} y1={82} x2={30} y2={130} />
        <line x1={110} y1={40} x2={110} y2={72} />
        <line x1={110} y1={84} x2={110} y2={130} />
        <polyline points="138,24 230,24 230,40" />
        <line x1={230} y1={88} x2={230} y2={96} />
        <line x1={230} y1={112} x2={230} y2={130} />
        <polyline points="30,130 153,130" />
        <polyline points="187,130 230,130" />
        {/* The coil, with its iron core beside it. */}
        <path d={`M 230 40 ${loops}`} stroke={hue(COIL_HUE)} strokeOpacity={0.35 + 0.65 * Math.abs(needle)} />
        <rect x={224} y={96} width={12} height={16} />
      </g>
      <g stroke="currentColor" strokeWidth={3} vectorEffect="non-scaling-stroke">
        <line x1={20} y1={74} x2={40} y2={74} strokeWidth={1.5} />
        <line x1={25} y1={82} x2={35} y2={82} />
        <line x1={95} y1={72} x2={125} y2={72} />
        <line x1={95} y1={84} x2={125} y2={84} />
        <line x1={242} y1={38} x2={242} y2={90} strokeWidth={1.5} />
        <line x1={245} y1={38} x2={245} y2={90} strokeWidth={1.5} />
      </g>
      {/* The charge on the plates: the signs fade as it flows off and come back the other way round. */}
      <g fontSize={9} textAnchor="middle" fill={hue(CAPACITOR_HUE)} fillOpacity={Math.abs(charge)}>
        {[100, 110, 120].map((x) => (
          <text key={`top-${x}`} x={x} y={68}>
            {sign[0]}
          </text>
        ))}
        {[100, 110, 120].map((x) => (
          <text key={`bottom-${x}`} x={x} y={95}>
            {sign[1]}
          </text>
        ))}
      </g>
      {/* The switch: on the battery, or thrown over to the coil. */}
      <g stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" className="text-primary">
        <line x1={110} y1={40} x2={lever[0]} y2={lever[1]} />
      </g>
      {[
        [82, 24],
        [138, 24],
        [110, 40],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.5} className="fill-current" />
      ))}
      {/* The meter, its zero in the middle. */}
      {/* The dial in the card's own colour, light or dark. */}
      <circle
        cx={170}
        cy={130}
        r={17}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {[-NEEDLE_DEG, 0, NEEDLE_DEG].map((deg) => (
        <line
          key={deg}
          x1={170}
          y1={117}
          x2={170}
          y2={120}
          transform={`rotate(${deg} 170 136)`}
          stroke="currentColor"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <line
        x1={170}
        y1={136}
        x2={170}
        y2={119}
        transform={`rotate(${angle} 170 136)`}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        className="text-danger"
      />
      <g fontSize={9} fill="currentColor" fontStyle="italic">
        <text x={44} y={81}>
          U₀
        </text>
        <text x={130} y={81}>
          C
        </text>
        <text x={250} y={68}>
          L
        </text>
        <text x={240} y={108}>
          R
        </text>
        <text x={170} y={144} fontSize={6} fontStyle="normal" textAnchor="middle">
          A
        </text>
      </g>
    </svg>
  );
}

/** The spring that obeys the circuit's equation: its block is out as far as the capacitor is charged. */
export function TwinView({ charge }: { charge: number }) {
  const { t } = useTranslation();
  const block = 130 + TWIN_REACH * charge;
  const left = block - 14;
  const coils = 12;
  const points = Array.from({ length: coils + 1 }, (_, k) => {
    const x = 12 + ((left - 12) * k) / coils;
    const y = k === 0 || k === coils ? 28 : k % 2 ? 22 : 34;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 260 44" role="img" aria-label={t("experiments.circuit.twin")} className={VIEW_FRAME}>
      <rect x={6} y={8} width={6} height={32} className="fill-current" fillOpacity={0.4} />
      <line x1={12} y1={40} x2={254} y2={40} stroke="currentColor" vectorEffect="non-scaling-stroke" />
      <line
        x1={130}
        y1={6}
        x2={130}
        y2={40}
        stroke="currentColor"
        strokeDasharray="3 3"
        vectorEffect="non-scaling-stroke"
      />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <rect x={left} y={18} width={28} height={22} rx={2} className="fill-current text-primary" />
    </svg>
  );
}

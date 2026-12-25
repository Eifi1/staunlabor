/**
 * The drawings of the page of the light from the wheel: `HubView`, `VoltChart`, `TrickView`.
 *
 * Apart from `bikedynamo-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `bikedynamo-sections.tsx` the text below it. Every number drawn is the port's (`simulate/bikedynamo.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COIL_MH, POLES, SPEEDS_KM_H, figures, type DynamoFigures, type Ride } from "./simulate/bikedynamo";
import { STAGE, VIEW_FRAME } from "./stage";

const LAMP_HUE = 2;
const PULL_HUE = 4;
const NORTH_HUE = 3;
const SOUTH_HUE = 1;
/** The lamps' rated voltage. */
const RATED_V = 6;

/** The scene is at night in either theme: its ground, its ink and the lamp's light. */
const NIGHT = "#141a24";
const PALE = "#e8ecf2";
const LIGHT = "#ffe39a";
/** The lamp power at which the beam is drawn at its brightest, W. */
const FULL_W = 6;

const SCENE = { width: 560, height: 236, hub: { x: 118, y: 106 }, outer: 88, inner: 68, lamp: { x: 330, y: 106 } };

/** A piece of a ring round the hub's middle, from angle `a` to `b`, degrees. */
function piece(a: number, b: number, outer: number, inner: number): string {
  const at = (r: number, deg: number) => {
    const w = (deg * Math.PI) / 180;
    return `${(SCENE.hub.x + r * Math.cos(w)).toFixed(2)},${(SCENE.hub.y + r * Math.sin(w)).toFixed(2)}`;
  };
  return `M${at(outer, a)} A${outer},${outer} 0 0 1 ${at(outer, b)} L${at(inner, b)} A${inner},${inner} 0 0 0 ${at(inner, a)} Z`;
}

/** The hub cut open: the ring of magnets, turned by `turn` degrees, round the iron fingers and the coil that stand still. */
function Hub({ turn }: { turn: number }) {
  const hue = useChartHue();
  const step = 360 / POLES;
  const { x, y } = SCENE.hub;
  return (
    <g>
      <g transform={`rotate(${turn.toFixed(2)} ${x} ${y})`}>
        {Array.from({ length: POLES }, (_, k) => (
          <path
            key={k}
            d={piece(k * step, (k + 1) * step, SCENE.outer, SCENE.inner)}
            fill={hue(k % 2 ? SOUTH_HUE : NORTH_HUE)}
            stroke={NIGHT}
          />
        ))}
      </g>
      {Array.from({ length: POLES }, (_, k) => (
        <path key={k} d={piece((k + 0.2) * step, (k + 0.8) * step, SCENE.inner - 4, 48)} fill={PALE} opacity={0.45} />
      ))}
      <circle cx={x} cy={y} r={34} fill="none" stroke={hue(LAMP_HUE)} strokeWidth={18} />
      <circle cx={x} cy={y} r={34} fill="none" stroke={NIGHT} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={29} fill="none" stroke={NIGHT} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={39} fill="none" stroke={NIGHT} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={9} fill={PALE} />
    </g>
  );
}

/**
 * The hub cut open at the left, its magnets passing the coil, and the lamp at the right, whose beam is as bright as its
 * power is large; between them the current, under them the speed and the voltage.
 */
export function HubView({ ride, shown, turn }: { ride: Ride; shown: DynamoFigures; turn: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { hub, lamp } = SCENE;
  const word = (x: number, y: number, text: string) => (
    <text x={x} y={y} textAnchor="middle" fontSize={16} fill={PALE}>
      {text}
    </text>
  );
  const glow = Math.min(1, shown.lamp_w / FULL_W);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bikedynamo.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id="bikedynamo-beam">
          <stop offset="0%" stopColor={LIGHT} stopOpacity={0.95} />
          <stop offset="100%" stopColor={LIGHT} stopOpacity={0.1} />
        </linearGradient>
      </defs>
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={NIGHT} />
      <path
        d={`M${lamp.x + 44},${lamp.y - 22} L548,22 L548,190 L${lamp.x + 44},${lamp.y + 22} Z`}
        fill="url(#bikedynamo-beam)"
        opacity={glow}
      />
      <g stroke={PALE} strokeWidth={2}>
        <line x1={hub.x + SCENE.outer + 2} y1={lamp.y - 16} x2={lamp.x} y2={lamp.y - 16} />
        <line x1={hub.x + SCENE.outer + 2} y1={lamp.y + 16} x2={lamp.x} y2={lamp.y + 16} />
      </g>
      <path
        d={`M${lamp.x},${lamp.y - 20} L${lamp.x + 18},${lamp.y - 20} L${lamp.x + 44},${lamp.y - 27} L${lamp.x + 44},${lamp.y + 27} L${lamp.x + 18},${lamp.y + 20} L${lamp.x},${lamp.y + 20} Z`}
        fill={NIGHT}
        stroke={PALE}
        strokeWidth={2}
      />
      <circle cx={lamp.x + 28} cy={lamp.y} r={9} fill={LIGHT} opacity={0.1 + 0.9 * glow} />
      <circle cx={lamp.x + 28} cy={lamp.y} r={9} fill="none" stroke={PALE} />
      <Hub turn={turn} />
      {word((hub.x + SCENE.outer + lamp.x) / 2, lamp.y + 6, `${formatNumber(shown.lamp_a, 2, locale)} A`)}
      {word(lamp.x + 14, lamp.y + 58, `${formatNumber(shown.lamp_v, 1, locale)} V`)}
      {word(hub.x, SCENE.height - 14, `${formatNumber(ride.speed_km_h, 0, locale)} km/h`)}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 188, left: 32, right: 308, base: 160, top: 30 };
const POINTS = 50;

/** The lamp's voltage over the speed: with the coil as set, without its reactance, and the 6 V the lamp is made for. */
export function VoltChart({ ride, shown }: { ride: Ride; shown: DynamoFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bikedynamo.chart.${key}`);
  const [, fastest] = SPEEDS_KM_H;
  const run = Array.from({ length: POINTS + 1 }, (_, i) => {
    const speed_km_h = (i * fastest) / POINTS;
    return { speed: speed_km_h, ...figures({ ...ride, speed_km_h }) };
  });
  // As high as the lamp gets at the fastest, in steps of 5 V, and never under 10.
  const high = Math.max(10, 5 * Math.ceil(run[POINTS].lamp_v / 5));
  const x = (speed: number) => CHART.left + (speed / fastest) * (CHART.right - CHART.left);
  const y = (volts: number) => CHART.base - (volts / high) * (CHART.base - CHART.top);
  const line = (key: "lamp_v" | "bare_v") =>
    run.map((p) => `${x(p.speed).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  const legend = [
    { key: "set", at: CHART.left, colour: hue(LAMP_HUE), dash: undefined, width: 3 },
    { key: "bare", at: CHART.left + 82, colour: hue(PULL_HUE), dash: "5 3", width: 1.8 },
    { key: "rated", at: CHART.left + 226, colour: "currentColor", dash: "1.5 3", width: 1.5 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bikedynamo.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="bikedynamo-field">
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top + 2} />
        </clipPath>
      </defs>
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(RATED_V)}
        x2={CHART.right}
        y2={y(RATED_V)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="1.5 3"
      />
      <g clipPath="url(#bikedynamo-field)" fill="none">
        <polyline points={line("lamp_v")} stroke={hue(LAMP_HUE)} strokeWidth={3} />
        <polyline points={line("bare_v")} stroke={hue(PULL_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
      </g>
      <circle cx={x(ride.speed_km_h)} cy={y(shown.lamp_v)} r={4.5} fill={hue(LAMP_HUE)} />
      {legend.map((entry) => (
        <g key={entry.key}>
          <line
            x1={entry.at}
            y1={12}
            x2={entry.at + 14}
            y2={12}
            stroke={entry.colour}
            strokeWidth={entry.width}
            strokeDasharray={entry.dash}
          />
          <text x={entry.at + 18} y={15} fontSize={9} className="fill-current">
            {c(entry.key)}
          </text>
        </g>
      ))}
      {[0, high / 2, high].map((volts) => (
        <text key={volts} x={CHART.left - 5} y={y(volts) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(volts, Number.isInteger(volts) ? 0 : 1, locale)}${volts === high ? " V" : ""}`}
        </text>
      ))}
      {[0, 10, 20, 30, 40, 50].map((speed) => (
        <text key={speed} x={x(speed)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {speed}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 24} fontSize={9} textAnchor="end" className="fill-current">
        km/h
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: a panel a speed, its bars on one scale, volts and ohms alike. */
const TRICK = { width: 330, height: 156, panel: 110, base: 112, tall: 88, most: 60 };

/** Three speeds, each twice the one before: what pushes the current and what opposes it, and the current that is left. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.bikedynamo.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[10, 20, 40].map((speed_km_h, i) => {
        const f = figures({ speed_km_h, load_ohm: 12, coil_mh: COIL_MH });
        const middle = TRICK.panel * i + TRICK.panel / 2;
        const bars = [
          { key: "V", value: f.source_v, colour: hue(LAMP_HUE), at: middle - 36 },
          { key: "Ω", value: f.impedance_ohm, colour: hue(PULL_HUE), at: middle + 4 },
        ];
        return (
          <g key={speed_km_h}>
            {bars.map((bar) => {
              const tall = (bar.value / TRICK.most) * TRICK.tall;
              return (
                <g key={bar.key}>
                  <rect x={bar.at} y={TRICK.base - tall} width={32} height={tall} fill={bar.colour} />
                  <text
                    x={bar.at + 16}
                    y={TRICK.base - tall - 5}
                    fontSize={10}
                    textAnchor="middle"
                    className="fill-current"
                  >
                    {`${n(bar.value, 0)} ${bar.key}`}
                  </text>
                </g>
              );
            })}
            <line x1={middle - 42} y1={TRICK.base} x2={middle + 42} y2={TRICK.base} stroke="currentColor" />
            <text x={middle} y={TRICK.base + 15} fontSize={10} textAnchor="middle" className="fill-current">
              {`${n(speed_km_h, 0)} km/h`}
            </text>
            <text
              x={middle}
              y={TRICK.base + 32}
              fontSize={12}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {`${n(f.coil_a, 2)} A`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

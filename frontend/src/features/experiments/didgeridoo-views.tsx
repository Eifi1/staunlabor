/**
 * The drawings of the page `didgeridoo`: `PlayerView` (lungs, mouth, nose and tube, under them what the mouth lets through and which
 * partials leave the tube), `BreathChart` (the air in the lungs over half a minute) and `MouthChart` (how much three mouths stand in
 * a partial's way). The page (`didgeridoo-page.tsx`) holds the state and the play, `didgeridoo-sections.tsx` the text below it.
 * Every level, volume and length drawn is the port's (`simulate/didgeridoo.ts`); the head is a sketch, and its caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  droneHz,
  figures,
  LUNGS_L,
  maskDb,
  moment,
  mouthPaSM3,
  partialsDb,
  TOP_HZ,
  type Moment,
  type Player,
} from "./simulate/didgeridoo";
import { STAGE, VIEW_FRAME } from "./stage";

/** The breath's chart, and the page's clock, end here, s. */
export const END_S = 30;

/** The whole drawing in its own units. */
const VIEW = { width: 360, height: 330 };
/** The lungs' box; the mouth's middle; where the lips are; the tube, units a metre and a millimetre (two and a half times as wide as long). */
const LUNGS = { left: 10, top: 64, width: 52, height: 52 };
const MOUTH = { x: 124, y: 60, rx: 34, ry: 15 };
const LIPS_X = 160;
const TUBE = { metre: 94, mm: 0.235, blowing: 40 };
/** The two plots under it: the mouth's mask, three units a decibel, and the partials. */
const PLOT = { left: 40, right: 348 };
const MASK = { top: 160, base: 208, low: -16 };
const BARS = { top: 236, base: 304, low: -60 };
const KILOHERTZ = [1, 2, 3];

const toX = (hz: number) => PLOT.left + (hz / TOP_HZ) * (PLOT.right - PLOT.left);
/** A level between naught and the plot's lowest, cut off at both. */
const toY = ({ top, base, low }: typeof MASK, db: number) =>
  top + (Math.max(low, Math.min(0, db)) / low) * (base - top);
const minus = (db: number) => String(db).replace("-", "−");
const sniffs = (phase: Moment["phase"]) => phase === "sniff" || phase === "gap";

/** Lungs, throat, mouth, nose, and which way the air goes. */
function Head({ player, now }: { player: Player; now: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.didgeridoo.scene.${key}`);
  const sniffing = sniffs(now.phase);
  const full = (Math.max(0, now.lungs_l) / LUNGS_L) * LUNGS.height;
  // The cheeks bulge with their air, and the tongue leaves the passage over it that the slider sets.
  const bulge = MOUTH.ry + now.cheeks_ml / 15;
  const tongue = MOUTH.y - MOUTH.ry + player.passage_mm;
  const air = {
    stroke: hue(0),
    strokeWidth: 3,
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <g>
      <rect
        x={LUNGS.left}
        y={LUNGS.top + LUNGS.height - full}
        width={LUNGS.width}
        height={full}
        fill={hue(0)}
        fillOpacity={0.35}
      />
      <rect
        x={LUNGS.left}
        y={LUNGS.top}
        width={LUNGS.width}
        height={LUNGS.height}
        rx={8}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <ellipse cx={MOUTH.x} cy={MOUTH.y} rx={MOUTH.rx} ry={bulge} fill={hue(1)} fillOpacity={0.3} />
      <ellipse cx={MOUTH.x} cy={MOUTH.y} rx={MOUTH.rx} ry={bulge} fill="none" stroke="currentColor" strokeWidth={2} />
      {/* The tongue; during a sniff its back shuts the mouth off from the throat. */}
      <path
        d={`M${MOUTH.x - 30},${MOUTH.y + 12} Q${MOUTH.x - 24},${tongue - (sniffing ? 6 : 0)} ${MOUTH.x},${tongue} T${MOUTH.x + 24},${MOUTH.y + 8} Q${MOUTH.x},${MOUTH.y + 18} ${MOUTH.x - 30},${MOUTH.y + 12} Z`}
        fill={hue(3)}
        fillOpacity={0.75}
      />
      {/* The windpipe, and the nose's way above the mouth. */}
      <path
        d="M36,64 V44 Q36,34 46,34 H72 Q80,34 80,28 V24 Q80,20 86,20 H146"
        stroke="currentColor"
        strokeWidth={9}
        strokeOpacity={0.25}
        fill="none"
      />
      <path d="M72,34 Q86,36 92,52" stroke="currentColor" strokeWidth={9} strokeOpacity={0.25} fill="none" />
      {now.phase === "blow" && <path d="M36,60 V44 Q36,34 46,34 H72 Q84,36 92,50 M87,48 L92,51 L95,45" {...air} />}
      {sniffing && (
        <path d="M148,20 H86 Q80,20 80,26 Q80,34 72,34 H46 Q36,34 36,44 V60 M31,55 L36,61 L41,55" {...air} />
      )}
      {/* The soft palate: across the nose while blowing, across the mouth during a sniff. */}
      <path d={sniffing ? "M84,48 L98,42" : "M74,25 H86"} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <g fontSize={12} className="fill-current">
        <text x={LUNGS.left + LUNGS.width / 2} y={130} textAnchor="middle">
          {s("lungs")}
        </text>
        <text x={MOUTH.x} y={104} textAnchor="middle">
          {s("cheeks")}
        </text>
        <text x={153} y={24}>
          {s("nose")}
        </text>
        <text x={VIEW.width - 8} y={130} textAnchor="end" fontWeight={600}>
          {s(`phase.${now.phase}`)}
        </text>
      </g>
    </g>
  );
}

/** The tube from the lips to its open end. */
function Tube({ player, sounds }: { player: Player; sounds: boolean }) {
  const hue = useChartHue();
  const end = LIPS_X + player.length_m * TUBE.metre;
  const [lips, bell] = [(TUBE.blowing * TUBE.mm) / 2, (player.bell_mm * TUBE.mm) / 2];
  const { y } = MOUTH;
  return (
    <g>
      <polygon
        points={`${LIPS_X},${y - lips} ${end},${y - bell} ${end},${y + bell} ${LIPS_X},${y + lips}`}
        fill={hue(2)}
        fillOpacity={sounds ? 0.45 : 0.12}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <path d={`M${LIPS_X},${y - lips - 3} V${y + lips + 3}`} stroke={hue(3)} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/** What the mouth lets through, and the partials that leave the tube, over one scale of frequency. */
function Sound({ player, phase }: { player: Player; phase: Moment["phase"] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.didgeridoo.scene.${key}`, o);
  const sniffing = sniffs(phase);
  const { mask, levels, drone, partial } = useMemo(() => {
    const hertz = Array.from({ length: 148 }, (_, i) => 60 + 20 * i);
    return {
      mask: hertz.map((hz) => `${toX(hz).toFixed(1)},${toY(MASK, maskDb(player, hz, sniffing)).toFixed(1)}`),
      levels: partialsDb(player, sniffing),
      drone: droneHz(player),
      partial: figures(player).partial,
    };
  }, [player, sniffing]);
  const sounds = phase === "blow" || phase === "sniff";
  const colour = (n: number) => {
    if (n === 1) return hue(0);
    return n === partial ? hue(1) : "currentColor";
  };
  return (
    <g>
      {[MASK.top, MASK.base, BARS.base].map((y) => (
        <line key={y} x1={PLOT.left} y1={y} x2={PLOT.right} y2={y} stroke="currentColor" strokeOpacity={0.3} />
      ))}
      <polygon
        points={`${toX(60)},${MASK.base} ${mask.join(" ")} ${PLOT.right},${MASK.base}`}
        fill={hue(1)}
        fillOpacity={0.2}
      />
      <polyline points={mask.join(" ")} fill="none" stroke={hue(1)} strokeWidth={2} strokeLinejoin="round" />
      {sounds &&
        levels.map((db, i) => {
          const x = toX((i + 1) * drone);
          const strong = colour(i + 1) !== "currentColor";
          return (
            <line
              key={i}
              x1={x}
              y1={BARS.base}
              x2={x}
              y2={toY(BARS, db)}
              stroke={colour(i + 1)}
              strokeWidth={strong ? 4 : 2.6}
              strokeOpacity={strong ? 1 : 0.6}
            />
          );
        })}
      <g fontSize={12} className="fill-current">
        <text x={PLOT.left} y={MASK.top - 6}>
          {s("mask")}
        </text>
        <text x={PLOT.left} y={BARS.top - 8}>
          {s("bars")}
        </text>
        {[MASK, BARS].map((plot) => (
          <g key={plot.top} textAnchor="end">
            <text x={PLOT.left - 4} y={plot.top + 6}>
              0
            </text>
            <text x={PLOT.left - 4} y={plot.base + 3}>
              {minus(plot.low)}
            </text>
          </g>
        ))}
        <text x={PLOT.left - 4} y={(MASK.top + MASK.base) / 2 + 5} textAnchor="end">
          dB
        </text>
        <text x={PLOT.left - 4} y={(BARS.top + BARS.base) / 2 + 5} textAnchor="end">
          dB
        </text>
        {KILOHERTZ.map((khz) => (
          <text key={khz} x={toX(1000 * khz)} y={BARS.base + 17} textAnchor={khz === 3 ? "end" : "middle"}>
            {khz === 3 ? "3 kHz" : khz}
          </text>
        ))}
      </g>
    </g>
  );
}

/** The player, the tube and the sound at one moment of the breath. */
export function PlayerView({ player, now }: { player: Player; now: Moment }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.didgeridoo.view_player")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Tube player={player} sounds={now.phase === "blow" || now.phase === "sniff"} />
      <Head player={player} now={now} />
      <Sound player={player} phase={now.phase} />
    </svg>
  );
}

const CHART = { width: 360, height: 180, left: 34, right: 348, top: 26, base: 150 };
const LITRES = [0, 1, 2, 3];
const SECONDS = [0, 10, 20, 30];
const breathX = (s: number) => CHART.left + (s / END_S) * (CHART.right - CHART.left);
const breathY = (litres: number) => CHART.base - (Math.max(0, litres) / LUNGS_L) * (CHART.base - CHART.top);

/** The lungs' air at the breath's corners: at each sniff's beginning and end, until they are empty or the chart ends. */
function lungsLine(player: Player): string {
  const { lasts_s } = figures(player);
  const until = Math.min(END_S, lasts_s ?? END_S);
  const turn = player.blow_s + player.sniff_s;
  const corners = Array.from({ length: Math.ceil(until / turn) }, (_, i) => [i * turn, i * turn + player.blow_s]);
  return [...corners.flat().filter((s) => s < until), until]
    .map((s) => `${breathX(s).toFixed(1)},${breathY(moment(player, s).lungs_l).toFixed(1)}`)
    .join(" ");
}

/** The air in the lungs over half a minute of playing, and where the clock stands. */
export function BreathChart({ player, clock }: { player: Player; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const line = useMemo(() => lungsLine(player), [player]);
  const x = breathX(Math.min(clock, END_S));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.didgeridoo.view_breath")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LITRES.map((litres) => (
        <line
          key={litres}
          x1={CHART.left}
          y1={breathY(litres)}
          x2={CHART.right}
          y2={breathY(litres)}
          stroke="currentColor"
          strokeOpacity={litres === 0 ? 0.8 : 0.2}
        />
      ))}
      <polyline points={line} fill="none" stroke={hue(0)} strokeWidth={2} strokeLinejoin="round" />
      <line x1={x} y1={CHART.top} x2={x} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <circle cx={x} cy={breathY(moment(player, clock).lungs_l)} r={4.5} fill={hue(1)} />
      <g fontSize={12} className="fill-current">
        <text x={8} y={15}>
          {t("experiments.didgeridoo.chart.lungs")}
        </text>
        {LITRES.map((litres) => (
          <text key={litres} x={CHART.left - 6} y={breathY(litres) + 4} textAnchor="end">
            {litres}
          </text>
        ))}
        {SECONDS.map((s) => (
          <text key={s} x={breathX(s)} y={CHART.base + 18} textAnchor={s === END_S ? "end" : "middle"}>
            {s === END_S ? `${s} s` : s}
          </text>
        ))}
      </g>
    </svg>
  );
}

const WAY = { width: 360, height: 236, left: 40, right: 348, top: 82, base: 208, most: 4 };
const MEGA = [0, 1, 2, 3, 4];
/** The three mouths compared: the tongue up, the tongue down, and a sniff, when only the cheeks play. */
const MOUTHS = [
  { key: "up", passage_mm: 10, sniffing: false, dash: undefined },
  { key: "down", passage_mm: 20, sniffing: false, dash: "7 4" },
  { key: "sniff", passage_mm: 10, sniffing: true, dash: "2 4" },
] as const;

/** How much the mouth stands in the way of a partial, over its frequency. */
export function MouthChart({ player }: { player: Player }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = (mega: number) => WAY.base - (Math.min(mega, WAY.most) / WAY.most) * (WAY.base - WAY.top);
  const lines = useMemo(
    () =>
      MOUTHS.map(({ passage_mm, sniffing }) =>
        Array.from({ length: 146 }, (_, i) => 100 + 20 * i).map(
          (hz) => [hz, mouthPaSM3({ ...player, passage_mm }, hz, sniffing) / 1e6] as const,
        ),
      ),
    [player],
  );
  return (
    <svg
      viewBox={`0 0 ${WAY.width} ${WAY.height}`}
      role="img"
      aria-label={t("experiments.didgeridoo.view_mouth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MEGA.map((mega) => (
        <line
          key={mega}
          x1={WAY.left}
          y1={y(mega)}
          x2={WAY.right}
          y2={y(mega)}
          stroke="currentColor"
          strokeOpacity={mega === 0 ? 0.8 : 0.2}
        />
      ))}
      {MOUTHS.map(({ key, dash }, i) => (
        <g key={key} stroke={hue(i)} strokeWidth={2.2} strokeDasharray={dash} fill="none">
          <polyline
            points={lines[i].map(([hz, mega]) => `${toX(hz).toFixed(1)},${y(mega).toFixed(1)}`).join(" ")}
            strokeLinejoin="round"
          />
          <line x1={WAY.left} y1={12 + 17 * i} x2={WAY.left + 28} y2={12 + 17 * i} />
        </g>
      ))}
      <g fontSize={12} className="fill-current">
        {MOUTHS.map(({ key }, i) => (
          <text key={key} x={WAY.left + 36} y={16 + 17 * i}>
            {t(`experiments.didgeridoo.chart.${key}`)}
          </text>
        ))}
        <text x={8} y={70}>
          MPa·s/m³
        </text>
        {MEGA.map((mega) => (
          <text key={mega} x={WAY.left - 6} y={y(mega) + 4} textAnchor="end">
            {mega}
          </text>
        ))}
        {KILOHERTZ.map((khz) => (
          <text key={khz} x={toX(1000 * khz)} y={WAY.base + 18} textAnchor={khz === 3 ? "end" : "middle"}>
            {khz === 3 ? "3 kHz" : khz}
          </text>
        ))}
      </g>
    </svg>
  );
}

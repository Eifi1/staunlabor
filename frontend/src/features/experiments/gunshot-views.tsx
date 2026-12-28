/**
 * The drawings of the crack before the shot: `SceneView`, `GapChart` and `LeadView`.
 *
 * Apart from `gunshot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `gunshot-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/gunshot.ts`); the way,
 * the microphone's place and both fronts are to scale, the bullet and the gun's dot are not.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ALONG_M, ASSUMED_M_S, figures, moment, type Setup, type ShotFigures } from "./simulate/gunshot";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two bangs' colours, the same in every drawing. */
const CRACK_HUE = 0;
const GUN_HUE = 1;
const GROUND = "var(--bg-surface-2)";

/** The scene from above: the gun at the left, the bullet's way across, the microphone at most `deep` below it; a band above for the
 *  legend and the clock, one below for the distance. */
const VIEW = { width: 400, height: 300, gun: 30, mic: 356, way: 118, deep: 92, head: 44, foot: 248 } as const;

/** Where the metres lie in the scene: the gun and the microphone always fit. */
function layoutOf(setup: Setup) {
  const scale = Math.min((VIEW.mic - VIEW.gun) / setup.along_m, VIEW.deep / Math.max(setup.beside_m, 1));
  return { scale, x: (m: number) => VIEW.gun + m * scale, y: (m: number) => VIEW.way + m * scale };
}

type Layout = ReturnType<typeof layoutOf>;

/** The gun's circle, the crack's front on both sides of the way, and the bullet at its tip. */
function Waves({ setup, t, at }: { setup: Setup; t: number; at: Layout }) {
  const hue = useChartHue();
  const now = moment(setup, t);
  const side = (sign: number) =>
    now.front.map(([along, beside]) => `${at.x(along).toFixed(1)},${at.y(sign * beside).toFixed(1)}`).join(" ");
  return (
    <g fill="none" strokeWidth={2.5}>
      <circle cx={at.x(0)} cy={at.y(0)} r={now.blast_m * at.scale} stroke={hue(GUN_HUE)} />
      {[1, -1].map((sign) => (
        <polyline key={sign} points={side(sign)} stroke={hue(CRACK_HUE)} />
      ))}
      <ellipse cx={at.x(now.bullet_m)} cy={at.y(0)} rx={6} ry={3} className="fill-current" />
    </g>
  );
}

/** The microphone, and from where each bang that has arrived came to it. */
function Microphone({ setup, shown, t, at }: { setup: Setup; shown: ShotFigures; t: number; at: Layout }) {
  const hue = useChartHue();
  const { t: say } = useTranslation();
  const [x, y] = [at.x(setup.along_m), at.y(setup.beside_m)];
  const cracked = shown.crack_s !== null && t >= shown.crack_s;
  const banged = t >= shown.blast_s;
  return (
    <g>
      {banged && (
        <line x1={x} y1={y} x2={at.x(0)} y2={at.y(0)} stroke={hue(GUN_HUE)} strokeWidth={2} strokeDasharray="6 5" />
      )}
      {cracked && (
        <g stroke={hue(CRACK_HUE)} strokeWidth={2}>
          <line x1={x} y1={y} x2={at.x(shown.sent_m ?? 0)} y2={at.y(0)} strokeDasharray="6 5" />
          <circle cx={at.x(shown.sent_m ?? 0)} cy={at.y(0)} r={4} fill={GROUND} />
          <circle cx={x} cy={y} r={9} fill="none" />
        </g>
      )}
      {banged && <circle cx={x} cy={y} r={13} fill="none" stroke={hue(GUN_HUE)} strokeWidth={2} />}
      <circle cx={x} cy={y} r={5} className="fill-current" stroke={GROUND} />
      <text x={Math.max(40, x)} y={y + 28} textAnchor="middle" stroke={GROUND} strokeWidth={4} paintOrder="stroke">
        {say("experiments.gunshot.scene.mic")}
      </text>
    </g>
  );
}

/** The shot from above, `t` seconds after it was fired. */
export function SceneView({ setup, shown, t }: { setup: Setup; shown: ShotFigures; t: number }) {
  const { t: say } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => say(`experiments.gunshot.scene.${key}`, values);
  const at = layoutOf(setup);
  const mic = at.x(setup.along_m);
  const digits = Number.isInteger(setup.along_m) ? 0 : 1;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={say("experiments.gunshot.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fontSize={13}
    >
      <line x1={VIEW.gun} y1={VIEW.way} x2={VIEW.width} y2={VIEW.way} stroke="currentColor" strokeOpacity={0.45} />
      <Waves setup={setup} t={t} at={at} />
      <circle cx={VIEW.gun} cy={VIEW.way} r={6} fill={hue(GUN_HUE)} stroke="currentColor" />
      <g className="fill-current">
        <text x={VIEW.gun} y={VIEW.way - 16} textAnchor="middle" stroke={GROUND} strokeWidth={4} paintOrder="stroke">
          {w("gun")}
        </text>
        <Microphone setup={setup} shown={shown} t={t} at={at} />
        <rect x={0} y={0} width={VIEW.width} height={VIEW.head} fill={GROUND} />
        <rect x={0} y={VIEW.foot} width={VIEW.width} height={VIEW.height - VIEW.foot} fill={GROUND} />
        {[
          { key: "crack", colour: hue(CRACK_HUE), y: 18 },
          { key: "blast", colour: hue(GUN_HUE), y: 36 },
        ].map((row) => (
          <g key={row.key}>
            <line x1={10} y1={row.y - 4} x2={32} y2={row.y - 4} stroke={row.colour} strokeWidth={2.5} />
            <text x={39} y={row.y}>
              {w(row.key)}
            </text>
          </g>
        ))}
        <text x={390} y={28} textAnchor="end" fontSize={19} fontWeight={700}>
          {`${formatNumber(t, 2, locale)}\u00a0s`}
        </text>
        <path
          d={`M${VIEW.gun},258 v10 M${mic},258 v10 M${VIEW.gun},263 H${mic}`}
          stroke="currentColor"
          strokeWidth={1.5}
          fill="none"
        />
        <text x={Math.max(40, (VIEW.gun + mic) / 2)} y={286} textAnchor="middle">
          {`${formatNumber(setup.along_m, digits, locale)}\u00a0m`}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 400, height: 280, left: 34, right: 380, top: 74, foot: 230, most_s: 3.3 } as const;
const across = (m: number) => CHART.left + ((CHART.right - CHART.left) * m) / ALONG_M[1];
const up = (s: number) => CHART.foot - ((CHART.foot - CHART.top) * s) / CHART.most_s;
const PLACES = [ALONG_M[0], ...Array.from({ length: 50 }, (_, i) => 20 * (i + 1))];

/** How long one waits, over the distance: from the flash to the gun's bang, from the crack to the bang with this bullet, and with one that
 *  keeps 800 m/s. The dots are the microphone set. */
export function GapChart({ setup, shown }: { setup: Setup; shown: ShotFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.gunshot.chart.${key}`, values);
  const rows = PLACES.map((along_m) => ({ along_m, is: figures({ ...setup, along_m }) }));
  const line = (points: { along_m: number; s: number | null }[]) =>
    points.map(({ along_m, s }) => (s === null ? "" : `${across(along_m).toFixed(1)},${up(s).toFixed(1)}`)).join(" ");
  const steady = 1 / shown.sound_m_s - 1 / ASSUMED_M_S;
  const legend = [
    { key: "flash", colour: hue(GUN_HUE), dash: undefined, y: 18 },
    { key: "assumed", colour: "currentColor", dash: "5 4", y: 36 },
    { key: "bullet", colour: hue(CRACK_HUE), dash: undefined, y: 54 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.gunshot.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      fontSize={13}
    >
      <g className="fill-current">
        {legend.map(({ key, colour, dash, y }) => (
          <g key={key}>
            <line x1={10} y1={y - 4} x2={34} y2={y - 4} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
            <text x={41} y={y}>
              {w(key, { v: formatNumber(ASSUMED_M_S, 0, locale) })}
            </text>
          </g>
        ))}
        {[0, 1, 2, 3].map((s) => (
          <g key={s}>
            <line
              x1={CHART.left}
              y1={up(s)}
              x2={CHART.right}
              y2={up(s)}
              stroke="currentColor"
              strokeOpacity={s ? 0.2 : 1}
            />
            <text x={CHART.left - 8} y={up(s) + 4} textAnchor="end">
              {s}
            </text>
          </g>
        ))}
        {[0, 200, 400, 600, 800, 1000].map((m) => (
          <g key={m}>
            <line x1={across(m)} y1={CHART.foot} x2={across(m)} y2={CHART.foot + 5} stroke="currentColor" />
            <text x={across(m)} y={CHART.foot + 20} textAnchor="middle">
              {formatNumber(m, 0, locale)}
            </text>
          </g>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {w("axis")}
        </text>
      </g>
      <g fill="none" strokeWidth={2.5}>
        <polyline points={line(rows.map((r) => ({ along_m: r.along_m, s: r.is.blast_s })))} stroke={hue(GUN_HUE)} />
        <polyline
          points={line([0, ALONG_M[1]].map((m) => ({ along_m: m, s: m * steady })))}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
        <polyline points={line(rows.map((r) => ({ along_m: r.along_m, s: r.is.gap_s })))} stroke={hue(CRACK_HUE)} />
      </g>
      <g stroke="currentColor" strokeWidth={1.5}>
        <circle cx={across(setup.along_m)} cy={up(shown.blast_s)} r={5.5} fill={hue(GUN_HUE)} />
        {shown.gap_s !== null && (
          <circle cx={across(setup.along_m)} cy={up(shown.gap_s)} r={5.5} fill={hue(CRACK_HUE)} />
        )}
      </g>
    </svg>
  );
}

/** What a hundred metres cost: the sound, a bullet at 800 m/s, and the lead that leaves, as three bars. */
export function LeadView({ sound }: { sound: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [slow, fast] = [100_000 / sound, 100_000 / ASSUMED_M_S];
  const wide = 376 / slow;
  const rows = [
    { key: "sound", from: 0, ms: slow, fill: hue(GUN_HUE), y: 10 },
    { key: "bullet", from: 0, ms: fast, fill: hue(CRACK_HUE), y: 58 },
    { key: "lead", from: fast, ms: slow - fast, fill: "none", y: 106 },
  ];
  return (
    <svg
      viewBox="0 0 400 156"
      role="img"
      aria-label={t("experiments.gunshot.view_lead")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, from, ms, fill, y }) => (
        <g key={key}>
          <rect x={12 + from * wide} y={y} width={ms * wide} height={16} fill={fill} stroke="currentColor" />
          <text
            x={key === "lead" ? 388 : 12}
            y={y + 32}
            textAnchor={key === "lead" ? "end" : "start"}
            fontSize={13}
            className="fill-current"
          >
            {t(`experiments.gunshot.lead.${key}`, { ms: formatNumber(ms, 0, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

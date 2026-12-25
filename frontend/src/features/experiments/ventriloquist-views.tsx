/**
 * The drawings of the ventriloquist's page: `StageView` (the two mouths, the three bell curves, the words said so far) and
 * `ShareChart` (how far the voice goes over to the puppet as the picture blurs). The page (`ventriloquist-page.tsx`) holds the
 * state and the play, `ventriloquist-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/ventriloquist.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { EYE_DEG, figures, type Stage, type Word } from "./simulate/ventriloquist";
import { STAGE, VIEW_FRAME } from "./stage";

/** The three curves, each with a hue and a stroke of its own, so that they differ without colour too. */
const CURVES = [
  { key: "ear", hue: 0, dash: "2 3", row: 236 },
  { key: "eye", hue: 1, dash: "7 3", row: 253 },
  { key: "both", hue: 2, dash: undefined, row: 270 },
] as const;
const BOTH = CURVES[2];

/** The scene in its own units; the angle from the performer's mouth runs along it, `perDeg` units a degree. */
const SCENE = { width: 360, height: 318, left: 66, right: 354, from: -20, to: 30, base: 222, tall: 74, axis: 284 };
const PER_DEG = (SCENE.right - SCENE.left) / (SCENE.to - SCENE.from);
const TICKS = [-20, -10, 0, 10, 20, 30];
/** The heard place's label keeps this far from the picture's ends, half its length at most. */
const LABEL_ROOM = 80;
/** Up to this spread the picture is drawn sharp; beyond it, this many units of blur a degree. */
const BLUR = { sharp: 2.14, perDeg: 0.2 };

const toX = (deg: number) => SCENE.left + (deg - SCENE.from) * PER_DEG;
const minus = (value: number) => String(value).replace("-", "−");

/** The performer, his lips all but closed, and beside him the puppet, its mouth open while a word is said. */
function Performers({ apart, blur, speaking }: { apart: number; blur: number; speaking: boolean }) {
  const { t } = useTranslation();
  const id = useId();
  const [man, puppet] = [toX(0), toX(apart)];
  return (
    <>
      <filter id={id} filterUnits="userSpaceOnUse" x={0} y={0} width={SCENE.width} height={SCENE.height}>
        <feGaussianBlur stdDeviation={blur.toFixed(2)} />
      </filter>
      <g filter={blur > 0 ? `url(#${id})` : undefined} stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round">
        <path
          d={`M${man - 18},134 L${man - 13},76 Q${man},66 ${man + 13},76 L${man + 18},134 Z`}
          fill="currentColor"
          fillOpacity={0.35}
        />
        <circle cx={man} cy={52} r={13} fill="var(--bg-surface-2)" />
        <circle cx={man - 5} cy={49} r={1.4} fill="currentColor" stroke="none" />
        <circle cx={man + 5} cy={49} r={1.4} fill="currentColor" stroke="none" />
        <line x1={man - 4} y1={58} x2={man + 4} y2={58} />
        <line x1={man + 13} y1={84} x2={puppet} y2={104} strokeWidth={5} strokeLinecap="round" />
        <path
          d={`M${puppet - 9},124 L${puppet - 6},84 H${puppet + 6} L${puppet + 9},124 Z`}
          fill="var(--bg-surface-2)"
        />
        <circle cx={puppet} cy={74} r={9.5} fill="var(--bg-surface-2)" />
        <path d={`M${puppet - 9},70 A9.5,9.5 0 0 1 ${puppet + 9},70 Z`} fill="currentColor" />
        <circle cx={puppet - 3.5} cy={73} r={1.2} fill="currentColor" stroke="none" />
        <circle cx={puppet + 3.5} cy={73} r={1.2} fill="currentColor" stroke="none" />
        {speaking ? (
          <ellipse cx={puppet} cy={79} rx={3.2} ry={2.6} fill="currentColor" />
        ) : (
          <line x1={puppet - 3} y1={79} x2={puppet + 3} y2={79} />
        )}
      </g>
      <g fontSize={11} className="fill-current">
        <text x={man - 24} y={104} textAnchor="end">
          {t("experiments.ventriloquist.scene.performer")}
        </text>
        <text x={puppet + 15} y={112}>
          {t("experiments.ventriloquist.scene.puppet")}
        </text>
      </g>
    </>
  );
}

/** One sense's bell curve: `peak` is 1 for the tallest of the three, all three covering the same area. */
function Bell({ centre, spread, peak, curve }: BellShape & { curve: (typeof CURVES)[number] }) {
  const hue = useChartHue();
  const points = Array.from({ length: 145 }, (_, k) => {
    const deg = SCENE.from + (k * (SCENE.to - SCENE.from)) / 144;
    const height = peak * Math.exp(-(((deg - centre) / spread) ** 2) / 2);
    return `${toX(deg).toFixed(1)},${(SCENE.base - SCENE.tall * height).toFixed(1)}`;
  });
  return (
    <>
      {curve.key === "both" && (
        <polygon
          points={`${SCENE.left},${SCENE.base} ${points.join(" ")} ${SCENE.right},${SCENE.base}`}
          fill={hue(curve.hue)}
          fillOpacity={0.18}
        />
      )}
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={hue(curve.hue)}
        strokeWidth={2}
        strokeDasharray={curve.dash}
      />
    </>
  );
}

interface BellShape {
  centre: number;
  spread: number;
  peak: number;
}

/** The words said so far in a row a sense, the newest one larger; one beyond the scale is not drawn. */
function Rows({ said }: { said: Word[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <>
      {CURVES.map((curve) => (
        <g key={curve.key}>
          <line
            x1={SCENE.left}
            y1={curve.row}
            x2={SCENE.right}
            y2={curve.row}
            stroke="currentColor"
            strokeOpacity={0.25}
          />
          <line
            x1={4}
            y1={curve.row}
            x2={18}
            y2={curve.row}
            stroke={hue(curve.hue)}
            strokeWidth={2}
            strokeDasharray={curve.dash}
          />
          <text x={22} y={curve.row + 4} fontSize={11} className="fill-current">
            {t(`experiments.ventriloquist.scene.${curve.key}`)}
          </text>
          {said.map((word, k) => {
            const deg = { ear: word.ear_deg, eye: word.eye_deg, both: word.heard_deg }[curve.key];
            if (deg < SCENE.from || deg > SCENE.to) return null;
            const newest = k === said.length - 1;
            return (
              <circle
                key={k}
                cx={toX(deg)}
                cy={curve.row}
                r={newest ? 4.5 : 2.6}
                fill={hue(curve.hue)}
                fillOpacity={newest ? 1 : 0.45}
              />
            );
          })}
        </g>
      ))}
    </>
  );
}

/** The angle's axis, naught at the performer's mouth. */
function Axis() {
  const { t } = useTranslation();
  return (
    <g fontSize={11} className="fill-current">
      <line x1={SCENE.left} y1={SCENE.axis} x2={SCENE.right} y2={SCENE.axis} stroke="currentColor" />
      {TICKS.map((deg) => (
        <g key={deg}>
          <line x1={toX(deg)} y1={SCENE.axis} x2={toX(deg)} y2={SCENE.axis + 4} stroke="currentColor" />
          <text x={toX(deg)} y={SCENE.axis + 15} textAnchor={deg === SCENE.to ? "end" : "middle"}>
            {minus(deg)}
          </text>
        </g>
      ))}
      <text x={SCENE.right} y={SCENE.height - 5} textAnchor="end">
        {t("experiments.ventriloquist.scene.axis")}
      </text>
    </g>
  );
}

/** The two mouths as seen from the seat, below them where ear, eye and both together place the voice. */
export function StageView({ stage, said, speaking }: { stage: Stage; said: Word[]; speaking: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shown = figures(stage);
  const bells = [
    { centre: 0, spread: stage.ear_deg },
    { centre: stage.apart_deg, spread: stage.eye_deg },
    { centre: shown.heard_deg, spread: shown.spread_deg },
  ];
  const heard = toX(shown.heard_deg);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ventriloquist.view_stage")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Performers
        apart={stage.apart_deg}
        blur={Math.max(0, stage.eye_deg - BLUR.sharp) * BLUR.perDeg}
        speaking={speaking}
      />
      <line
        x1={SCENE.left}
        y1={SCENE.base}
        x2={SCENE.right}
        y2={SCENE.base}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {bells.map((bell, k) => (
        // The three cover the same area, so the sharpest, both together, is always the tallest.
        <Bell key={CURVES[k].key} {...bell} peak={shown.spread_deg / bell.spread} curve={CURVES[k]} />
      ))}
      <path d={`M${heard - 6},21 h12 l-6,9 Z`} fill={hue(BOTH.hue)} />
      <line x1={heard} y1={138} x2={heard} y2={SCENE.axis} stroke={hue(BOTH.hue)} strokeWidth={1.2} />
      <text
        x={Math.min(SCENE.width - LABEL_ROOM, Math.max(LABEL_ROOM, heard))}
        y={15}
        fontSize={11.5}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.ventriloquist.scene.heard")}
      </text>
      <Rows said={said} />
      <Axis />
    </svg>
  );
}

/** The trick's chart in its own units; the blur runs on a logarithmic scale. */
const CHART = { width: 340, height: 210, left: 46, right: 326, top: 28, base: 166 };
const BLURS = [1, 2, 5, 10, 20, 40];
/** The page's three pictures: clear, as blurred as the ear, thick fog. */
const PICTURES = [2.14, 9.2, 30];
/** The eye's weight at this blur, beside the page's ear. */
const shareAt = (blur: number) => figures({ eye_deg: blur, ear_deg: 9.2, apart_deg: 8 }).share;
const SHARES = Array.from({ length: 81 }, (_, k) => {
  // The last point is the end itself, not a rounding beyond it.
  const blur = k === 80 ? EYE_DEG[1] : EYE_DEG[0] * (EYE_DEG[1] / EYE_DEG[0]) ** (k / 80);
  return [blur, shareAt(blur)] as const;
});

/** How far the voice goes over to the puppet, over the picture's blur, for the page's ear. */
export function ShareChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (blur: number) =>
    CHART.left + (Math.log(blur / EYE_DEG[0]) / Math.log(EYE_DEG[1] / EYE_DEG[0])) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ventriloquist.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={y(share)}
            x2={CHART.right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.35}
            strokeDasharray={share === 0 ? undefined : "3 4"}
          />
          <text x={CHART.left - 6} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        </g>
      ))}
      {BLURS.map((blur) => (
        <g key={blur}>
          <line x1={x(blur)} y1={CHART.base} x2={x(blur)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(blur)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {blur}
          </text>
        </g>
      ))}
      <polyline
        points={SHARES.map(([blur, share]) => `${x(blur).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(BOTH.hue)}
        strokeWidth={2.2}
      />
      {PICTURES.map((blur) => (
        <g key={blur}>
          <circle cx={x(blur)} cy={y(shareAt(blur))} r={4.5} fill={hue(BOTH.hue)} />
          <text
            x={x(blur) + (blur < 5 ? -4 : 8)}
            y={y(shareAt(blur)) + (blur < 5 ? 18 : -6)}
            fontSize={11}
            fontWeight={600}
            textAnchor={blur < 5 ? "end" : "start"}
            className="fill-current"
          >
            {`${formatNumber(100 * shareAt(blur), 0, locale)} %`}
          </text>
        </g>
      ))}
      <text x={6} y={14} fontSize={11} className="fill-current">
        {t("experiments.ventriloquist.chart.share")}
      </text>
      <text x={CHART.right} y={CHART.height - 7} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.ventriloquist.chart.blur")}
      </text>
    </svg>
  );
}

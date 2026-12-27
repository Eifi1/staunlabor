/**
 * The drawings of the page "A shadow shows the shape": `ShadowView` (the shadow over the observers, and beside each of them
 * how long the star was gone) and `TrickView` (the same lengths with right and with wrong clocks).
 *
 * Apart from `starcover-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every time and length drawn is
 * the port's (`simulate/starcover.ts`). Kilometres are drawn to one scale across and along, so a time's bar is as long as
 * the piece of the stone it stands for.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LINE, discs, figures, stations, type Setup, type Station } from "./simulate/starcover";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = 2;

/** The two panels: the ground on the left with the observers at `post`, the record on the right about `mid`. */
const PIC = { width: 400, height: 246, top: 24, tall: 186, ground: 128, post: 64, left: 134, wide: 262 } as const;
const FOOT = PIC.top + PIC.tall;
const MID = PIC.wide / 2;
/** The record runs from so many lengths of the stone before the middle to as many after it. */
const REACH = 1.05;
const TICKS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50] as const;
const BARS_KM = [200, 100, 50, 20, 10, 5, 2] as const;

/** The stone's outline about its middle, its long axis level, `scale` units a kilometre. */
function outlinePath(setup: Setup, scale: number): string {
  const long = setup.length_km * scale;
  if (setup.shape === "ellipse") {
    const [a, b] = [long / 2, (setup.ratio * long) / 2];
    return `M${-a} 0A${a} ${b} 0 1 1 ${a} 0A${a} ${b} 0 1 1 ${-a} 0Z`;
  }
  const [[at, big], [other, small]] = discs(long);
  const apart = other - at;
  const to = (apart ** 2 + big ** 2 - small ** 2) / (2 * apart);
  const [x, y] = [at + to, Math.sqrt(big ** 2 - to ** 2)];
  return `M${x} ${y}A${big} ${big} 0 1 1 ${x} ${-y}A${small} ${small} 0 1 1 ${x} ${y}Z`;
}

/** Every observer's bar, as long as the star was gone, about `mid`; the rows fill `tall`. */
function Bars({ setup, seen, scale, mid, tall }: Record<"scale" | "mid" | "tall", number> & BarsOf) {
  const hue = useChartHue()(HUE);
  const thick = Math.min(8, (0.7 * tall) / setup.count);
  const bars = seen.flatMap((station, i) =>
    station.reported.map(([first, last], k) => (
      <rect
        key={`${i} ${k}`}
        data-testid="chord"
        x={mid + first * setup.speed_km_s * scale}
        y={tall / 2 + station.at_km * scale - thick / 2}
        width={(last - first) * setup.speed_km_s * scale}
        height={thick}
        fill={hue}
      />
    )),
  );
  return <>{bars}</>;
}
interface BarsOf {
  setup: Setup;
  seen: Station[];
}

/** The ground: the shadow on its way from right to left, and the observers, a filled dot for whoever sees the star. */
function Ground({ setup, seen, scale, now }: BarsOf & { scale: number; now: number }) {
  const hue = useChartHue()(HUE);
  const dot = Math.min(4, (0.4 * PIC.tall) / setup.count);
  return (
    <svg x={0} y={PIC.top} width={PIC.ground} height={PIC.tall}>
      <rect width={PIC.ground} height={PIC.tall} fill="currentColor" opacity={0.08} />
      <path
        data-testid="shadow"
        d={outlinePath(setup, scale)}
        transform={`translate(${PIC.post - now * setup.speed_km_s * scale} ${PIC.tall / 2}) rotate(${setup.tilt_deg})`}
        fill="currentColor"
        opacity={0.35}
      />
      {seen.map((station, i) => {
        const dark = station.gone.some(([first, last]) => now >= first && now <= last);
        return (
          <circle
            key={i}
            data-testid="observer"
            cx={PIC.post}
            cy={PIC.tall / 2 + station.at_km * scale}
            r={dot}
            fill={dark ? "none" : hue}
            stroke={dark ? "currentColor" : hue}
          />
        );
      })}
    </svg>
  );
}

/** The seconds under the record and the kilometres under the ground. */
function Scales({ setup, scale }: { setup: Setup; scale: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const reach = (REACH * setup.length_km) / setup.speed_km_s;
  const step = TICKS.find((tick) => reach / tick < 3) ?? TICKS[TICKS.length - 1];
  const km = BARS_KM.find((bar) => bar <= 0.45 * setup.length_km) ?? BARS_KM[BARS_KM.length - 1];
  const many = Math.floor(reach / step);
  return (
    <>
      {Array.from({ length: 2 * many + 1 }, (_, i) => (i - many) * step).map((time) => {
        const x = PIC.left + MID + time * setup.speed_km_s * scale;
        return (
          <g key={time}>
            <line x1={x} y1={FOOT} x2={x} y2={FOOT + 4} stroke="currentColor" />
            <text x={x} y={FOOT + 16} fontSize={12} textAnchor="middle" className="fill-current">
              {formatNumber(time, step < 1 ? 1 : 0, locale)}
            </text>
          </g>
        );
      })}
      <text x={PIC.width - 6} y={FOOT + 31} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.starcover.scene.seconds")}
      </text>
      <path d={`M8 ${FOOT + 6}v8M8 ${FOOT + 10}h${km * scale}m0 -4v8`} stroke="currentColor" fill="none" />
      <text x={8} y={FOOT + 28} fontSize={12} className="fill-current">
        {t("experiments.starcover.scene.km", { km: formatNumber(km, 0, locale) })}
      </text>
    </>
  );
}

/** The shadow after `progress` (0 to 1) of its way over the observers, the record so far, and the stone's outline if asked. */
export function ShadowView({ setup, progress, outline }: { setup: Setup; progress: number; outline: boolean }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.starcover.${key}`);
  const seen = useMemo(() => stations(setup), [setup]);
  const scale = PIC.tall / (LINE * setup.length_km);
  const now = ((2 * progress - 1) * REACH * setup.length_km) / setup.speed_km_s;
  // The record ends where the time has come to; at the end it fills the panel.
  const drawn = progress >= 1 ? PIC.wide : Math.max(0, MID + now * setup.speed_km_s * scale);
  return (
    <svg
      viewBox={`0 0 ${PIC.width} ${PIC.height}`}
      role="img"
      aria-label={s("view_shadow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {s("scene.ground")}
      </text>
      <text x={PIC.width - 6} y={16} fontSize={12} textAnchor="end" className="fill-current">
        {s("scene.record")}
      </text>
      <Ground setup={setup} seen={seen} scale={scale} now={now} />
      <svg x={PIC.left} y={PIC.top} width={drawn} height={PIC.tall}>
        {seen.map((station, i) => {
          const y = PIC.tall / 2 + station.at_km * scale;
          return <line key={i} x1={0} y1={y} x2={PIC.wide} y2={y} stroke="currentColor" opacity={0.2} />;
        })}
        <Bars setup={setup} seen={seen} scale={scale} mid={MID} tall={PIC.tall} />
      </svg>
      {outline && (
        <path
          data-testid="outline"
          d={outlinePath(setup, scale)}
          transform={`translate(${PIC.left + MID} ${PIC.top + PIC.tall / 2}) rotate(${setup.tilt_deg})`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      <path d={`M${PIC.left} ${FOOT}h${PIC.wide}`} stroke="currentColor" opacity={0.6} />
      <Scales setup={setup} scale={scale} />
    </svg>
  );
}

/** The trick's two panels, and by how much the wrong clocks of the second are off, s. */
const PAIR = { width: 400, height: 158, wide: 196, top: 22, tall: 112 } as const;
const WRONG_S = 1;

/** The same stone timed with right and with wrong clocks: the bars slide, their lengths and so the size stay. */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string> = {}) => t(`experiments.starcover.trick.${key}`, o);
  const scale = PAIR.tall / (LINE * setup.length_km);
  return (
    <svg
      viewBox={`0 0 ${PAIR.width} ${PAIR.height}`}
      role="img"
      aria-label={t("experiments.starcover.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, WRONG_S].map((clock_s, i) => {
        const timed = { ...setup, clock_s, press_s: 0 };
        const x = i * (PAIR.width - PAIR.wide);
        const km = figures(timed).measured_km ?? 0;
        return (
          <g key={clock_s}>
            <text x={x + PAIR.wide / 2} y={15} fontSize={12} textAnchor="middle" className="fill-current">
              {s(i === 0 ? "right" : "wrong")}
            </text>
            <svg x={x} y={PAIR.top} width={PAIR.wide} height={PAIR.tall}>
              <Bars setup={timed} seen={stations(timed)} scale={scale} mid={PAIR.wide / 2} tall={PAIR.tall} />
            </svg>
            <text x={x + PAIR.wide / 2} y={150} fontSize={12} textAnchor="middle" className="fill-current">
              {s("size", { km: formatNumber(km, 1, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * The text below the leonardo exhibit's play: `LeonardoModel`, `LeonardoTrick`, `LeonardoComputed`.
 *
 * Apart from `leonardo-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `leonardo-views.tsx` the drawings.
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { deg } from "./leonardo-views";
import {
  FEWEST_CROSSBARS,
  GRIP_DRY,
  GRIP_WET,
  THINNEST_M,
  forces,
  geometry,
  makeBridge,
  mostCrossbars,
  type Bridge,
} from "./simulate/leonardo";

const SPAN_HUE = 0;
const GRIP_HUE = 3;

export function LeonardoModel({ build }: { build: Bridge | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.leonardo.symbols.${key}`);
  const g = build ? geometry(build) : null;
  return (
    <>
      <p>{t("experiments.leonardo.model.intro")}</p>
      <Equation
        tex={String.raw`\tan\frac{\theta}{2} = \frac{4\,d}{\ell}, \qquad \ell = L - 2\,d`}
        reads={t("experiments.leonardo.model.shape")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{\ell}{2\sin\theta}, \qquad S = 2\,R\,\sin\frac{(n+1)\,\theta}{2}`}
        reads={t("experiments.leonardo.model.circle")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "S", meaning: s("S"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "1" },
        ]}
      />
      {g && build && (
        <p>
          {t("experiments.leonardo.model.numbers", {
            length: formatNumber(build.length_m, 2, locale),
            thickness: formatNumber(build.thickness_m * 100, 1, locale),
            reach: formatNumber(g.reach_m, 2, locale),
            kink: formatNumber(deg(g.kink_rad), 1, locale),
            sticks: g.sticks,
            span: formatNumber(g.span_m, 2, locale),
            radius: formatNumber(g.radius_m, 2, locale),
          })}
        </p>
      )}
      <Equation
        tex={String.raw`N_\text{end} = \tfrac12\,N_\text{middle}`}
        reads={t("experiments.leonardo.model.lever")}
        symbols={[
          { tex: String.raw`N_\text{end}`, meaning: s("N_end"), unit: "N" },
          { tex: String.raw`N_\text{middle}`, meaning: s("N_middle"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`C_n = F\,\frac{n+1}{4}\ \ (n \text{ odd}), \qquad B_n = F\,\frac{n}{4}\ \ (n \text{ even})`}
        reads={t("experiments.leonardo.model.chain")}
        symbols={[
          { tex: "C_n, B_n", meaning: s("C"), unit: "N" },
          { tex: "F", meaning: s("F"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`|F_t| \le \mu\,N, \qquad \mu_\text{wood} = ${GRIP_DRY[0]}\ldots${GRIP_DRY[1]}`}
        reads={t("experiments.leonardo.model.friction", {
          low: formatNumber(GRIP_DRY[0], 2, locale),
          high: formatNumber(GRIP_DRY[1], 2, locale),
          wet: formatNumber(GRIP_WET, 1, locale),
        })}
        symbols={[
          { tex: "F_t", meaning: s("Ft"), unit: "N" },
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1" },
        ]}
      />
      <p>{t("experiments.leonardo.model.left_out")}</p>
    </>
  );
}

/** The span and the friction needed against the number of sticks, for the page's sticks and walker. */
function sweep(build: Bridge): { sticks: number; span: number; grip: number }[] {
  const most = mostCrossbars(build.length_m, build.thickness_m);
  return Array.from({ length: most - FEWEST_CROSSBARS + 1 }, (_, i) => {
    const b = makeBridge({ ...build, crossbars: FEWEST_CROSSBARS + i, walker_at: 0 });
    return { sticks: 3 * b.crossbars, span: geometry(b).span_m, grip: forces(b).needed_grip };
  });
}

const SweepChart = memo(function SweepChart({
  rows,
  sticks,
  span,
}: {
  rows: { sticks: number; span: number; grip: number }[];
  sticks: number;
  span: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <SeriesChart
      rows={rows}
      series={[
        { key: "span", label: t("experiments.leonardo.chart.span"), color: hue(SPAN_HUE), curve: "linear", axis: "m" },
        {
          key: "grip",
          label: t("experiments.leonardo.chart.grip"),
          color: hue(GRIP_HUE),
          dashed: true,
          curve: "linear",
          axis: "grip",
        },
      ]}
      axes={[
        {
          id: "m",
          title: `${t("experiments.leonardo.chart.span")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
          includeZero: true,
        },
        {
          id: "grip",
          title: t("experiments.leonardo.chart.grip"),
          orientation: "right",
          format: (v) => formatNumber(v, 1, locale),
          includeZero: true,
        },
      ]}
      x={{ key: "sticks", title: t("experiments.leonardo.chart.sticks"), format: (v) => formatNumber(v, 0, locale) }}
      valueFormat={(v) => formatNumber(v, 2, locale)}
      references={[
        { value: GRIP_DRY[1], axis: "grip", label: t("experiments.leonardo.chart.dry") },
        { value: GRIP_WET, axis: "grip", label: t("experiments.leonardo.chart.wet") },
      ]}
      markers={[{ x: sticks, y: span, axis: "m", label: t("experiments.leonardo.chart.now") }]}
      animationMs={0}
    />
  );
});

export function LeonardoTrick({ build }: { build: Bridge }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { crossbars, length_m, thickness_m, wood_kg_m3, walker_kg } = build;
  const rows = useMemo(
    () => sweep({ crossbars, length_m, thickness_m, wood_kg_m3, walker_kg, walker_at: 0 }),
    [crossbars, length_m, thickness_m, wood_kg_m3, walker_kg],
  );
  const f = forces(build);
  const g = geometry(build);
  const thin = makeBridge({ ...build, thickness_m: Math.max(THINNEST_M, thickness_m / 2) });
  return (
    <>
      <p>
        {t("experiments.leonardo.sweet.thick", {
          kink: formatNumber(deg(g.kink_rad), 1, locale),
          half: formatNumber(deg(geometry(thin).kink_rad), 1, locale),
        })}
      </p>
      <p>{t("experiments.leonardo.sweet.more")}</p>
      <p>
        {t("experiments.leonardo.sweet.banks", {
          left: formatNumber(f.left_push_n, 0, locale),
          right: formatNumber(f.right_push_n, 0, locale),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.leonardo.chart.hint")}</p>
      <SweepChart rows={rows} sticks={3 * crossbars} span={g.span_m} />
    </>
  );
}

/** How the page computes the bridge: one linear solve. */
export function LeonardoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.leonardo.computed.${key}`);
  const s = (key: string) => t(`experiments.leonardo.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\min\ \tfrac12\sum_i F_{t,i}^2 \quad\text{with}\quad A\,x = b \quad\Rightarrow\quad \begin{pmatrix} W & A^\top \\ A & 0 \end{pmatrix} \begin{pmatrix} x \\ \lambda \end{pmatrix} = \begin{pmatrix} 0 \\ b \end{pmatrix}`}
        reads={c("solve")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "A", meaning: s("A") },
          { tex: "b", meaning: s("b"), unit: "N" },
          { tex: "W", meaning: s("W") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{c("choice")}</p>
      <p>{c("check")}</p>
    </>
  );
}

/**
 * The text below the dance exhibit's play: `DanceModel`, `DanceComputed`, `DanceTrick`.
 *
 * Apart from `dance-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `dance-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CHARGE_HUE, RATE_HUE } from "./dance-views";
import { EPSILON_0, figures, steady, travelM, type Box } from "./simulate/dance";

/** The trick's chart: points along the plate's charge. */
const TRICK_POINTS = 241;

export function DanceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dance.model.${key}`);
  const s = (key: string) => t(`experiments.dance.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`E = \frac{Q}{\varepsilon_0\,A}`}
        reads={m("field")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "V/m" },
          { tex: "Q", meaning: s("Q"), unit: "C" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`q = \frac{\pi^2}{6}\,4\pi r^2\,\varepsilon_0 E = \frac{2}{3}\,\pi^3\,\varepsilon_0\,E\,r^2`}
        reads={m("charge")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`F_0 = \left(\zeta(3) + \tfrac16\right) 4\pi\,\varepsilon_0\,r^2 E^2 > m\,g \quad\Longleftrightarrow\quad E > \sqrt{\frac{\rho\,g\,r}{3\,\left(\zeta(3) + \tfrac16\right) \varepsilon_0}}`}
        reads={m("lift")}
        symbols={[
          { tex: "F_0", meaning: s("F0"), unit: "N" },
          { tex: String.raw`\zeta(3)`, meaning: s("zeta") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`m\,\frac{dv}{dt} = -q\,E - m\,g - \tfrac12\,\rho_L\,c_d\,\pi r^2\,v\,|v|`}
        reads={m("flight")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\rho_L`, meaning: s("rhoL"), unit: "kg/m³" },
          { tex: "c_d", meaning: s("cd") },
        ]}
      />
      <Equation
        tex={String.raw`v' = -e\,v, \qquad q' = \pm\frac{2}{3}\,\pi^3\,\varepsilon_0\,E\,r^2, \qquad \Delta Q = q - q'`}
        reads={m("touch")}
        symbols={[
          { tex: "e", meaning: s("e") },
          { tex: "v, v'", meaning: s("vv"), unit: "m/s" },
          { tex: "q, q'", meaning: s("qq"), unit: "C" },
          { tex: String.raw`\Delta Q`, meaning: s("dQ"), unit: "C" },
        ]}
      />
      <Equation
        tex={String.raw`I = \frac{2q}{\Delta t} = 2\,q\,f, \qquad \frac{dQ}{dt} = -\sum I`}
        reads={m("current")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`q\,E_c = \frac{1 - e^2}{1 + e^2}\,m\,g`}
        reads={m("stop")}
        symbols={[{ tex: "E_c", meaning: s("Ec"), unit: "V/m" }]}
      />
      <p>{m("foam")}</p>
    </>
  );
}

export function DanceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dance.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`u(s) = \frac{u_0 + \tanh s}{1 + u_0 \tanh s}, \quad y(s) = y_0 + \frac{\ln\left(\cosh s + u_0 \sinh s\right)}{k}, \quad u = \frac{v}{V}, \quad s = \frac{a\,t}{V}, \quad V = \sqrt{\frac{a}{k}}`}
        reads={c("exact")}
        symbols={[
          { tex: "u", meaning: c("u") },
          { tex: "V", meaning: c("V"), unit: "m/s" },
          { tex: "a", meaning: c("a"), unit: "m/s²" },
          { tex: "k", meaning: c("k"), unit: "1/m" },
          { tex: "y", meaning: c("y"), unit: "m" },
        ]}
      />
      <p>{c("touches")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** One bead's round trips a second over the plate's charge: from rest it
 *  starts only at the lift-off, hopping it goes on down to the stop. */
export function DanceTrick({ box }: { box: Box }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(box), [box]);
  const rows = useMemo(() => {
    const most = Math.max(box.plate_charge_c, 3 * shown.last_lift_c);
    const perField = 1 / (EPSILON_0 * box.plate_area_m2);
    return Array.from({ length: TRICK_POINTS }, (_, k) => {
      const charge = (most * k) / (TRICK_POINTS - 1);
      const hopping = k === 0 ? null : steady(box, box.radius_m, charge * perField);
      const rate = hopping === null ? 0 : hopping.rate_per_s;
      return { q: charge * 1e9, hopping: rate, rest: charge >= shown.lift_c ? rate : 0 };
    });
  }, [box, shown]);
  const travel = travelM(box, box.radius_m) * 1000;
  // The two ends of the loop as points on it, labelled there: as labels on
  // the lines, a few nC apart, they ran into each other.
  const ends = useMemo(() => {
    const at = (field: number, charge: number, label: string) => ({
      key: label,
      x: charge * 1e9,
      y: steady(box, box.radius_m, field)?.rate_per_s ?? 0,
      label: t(`experiments.dance.chart.${label}`),
    });
    return [at(shown.stop_field_v_m, shown.stop_c, "stop"), at(shown.lift_field_v_m, shown.lift_c, "lift")];
  }, [box, shown, t]);
  return (
    <>
      <p>{t("experiments.dance.sweet.shuttle")}</p>
      <p>{t("experiments.dance.sweet.square")}</p>
      <p>{t("experiments.dance.sweet.stop")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.dance.chart.hint", { travel: formatNumber(travel, 0, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "rest", label: t("experiments.dance.chart.rest"), color: hue(CHARGE_HUE), curve: "linear" },
          {
            key: "hopping",
            label: t("experiments.dance.chart.hopping"),
            color: hue(RATE_HUE),
            dashed: true,
            curve: "linear",
          },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.dance.chart.rate")} (1/s)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        references={[
          { key: "lift", axis: "x", value: shown.lift_c * 1e9 },
          { key: "stop", axis: "x", value: shown.stop_c * 1e9 },
        ]}
        markers={ends}
        x={{
          key: "q",
          title: `${t("experiments.dance.chart.charge")} (nC)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        valueFormat={(v) => `${formatNumber(v, 1, locale)} 1/s`}
        animationMs={0}
      />
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        {(
          [
            [CHARGE_HUE, "rest"],
            [RATE_HUE, "hopping"],
          ] as const
        ).map(([index, key]) => (
          <span key={key} className="flex items-center gap-1">
            <span aria-hidden className="inline-block size-2 rounded-full" style={{ backgroundColor: hue(index) }} />
            {t(`experiments.dance.chart.${key}`)}
          </span>
        ))}
      </p>
      <p>{t("experiments.dance.sweet.foam")}</p>
    </>
  );
}

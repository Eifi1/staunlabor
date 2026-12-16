/**
 * The text below the tea leaves' play: `TeacupModel`, `TeacupComputed`,
 * `TeacupTrick`.
 *
 * Apart from `teacup-page.tsx` from the first line, as every exhibit is since
 * the size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `teacup-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CUP_RADIUS_M, PEAK_INFLOW, layerM, rateRadS, spiral, type Cup } from "./simulate/teacup";

/** The trick's chart: the layer from the floor to six of its thicknesses, a point every fiftieth. */
const PROFILE_TOP = 6;
const PROFILE_STEPS = 300;
const ALONG_HUE = 4;
const INWARD_HUE = 1;

export function TeacupModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.teacup.model.${key}`);
  const s = (key: string) => t(`experiments.teacup.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{\partial p}{\partial r} = \rho\,\omega^2 r`}
        reads={m("pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <p>{m("floor")}</p>
      <Equation
        tex={String.raw`\delta = \sqrt{\frac{\nu}{\Omega}}`}
        reads={m("thickness")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`u_r = -\Delta\,r\,e^{-z/\delta}\sin\frac{z}{\delta}, \qquad u_\theta = \Delta\,r\left(1 - e^{-z/\delta}\cos\frac{z}{\delta}\right), \qquad \Delta = \omega - \Omega_c`}
        reads={m("spiral")}
        symbols={[
          { tex: "u_r", meaning: s("ur"), unit: "m/s" },
          { tex: String.raw`u_\theta`, meaning: s("utheta"), unit: "m/s" },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "1/s" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\Omega_c`, meaning: s("Omegac"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`w = \Delta\,\delta`}
        reads={m("upflow")}
        symbols={[{ tex: "w", meaning: s("w"), unit: "m/s" }]}
      />
      <p>{m("slows")}</p>
      <Equation
        tex={String.raw`\omega(t) = \frac{\omega_0}{\left(1 + \dfrac{t}{2\tau}\right)^2}, \qquad \tau = \frac{H}{\sqrt{\nu\,\omega_0}}`}
        reads={m("spin_down")}
        symbols={[
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\omega(t) = \Omega_c + (\omega_0 - \Omega_c)\,e^{-t/\tau}, \qquad \tau = \frac{H}{\sqrt{\nu\,\Omega_c}}`}
        reads={m("spin_up")}
        symbols={[{ tex: String.raw`\Omega_c`, meaning: s("Omegac"), unit: "1/s" }]}
      />
      <p>{m("flakes")}</p>
      <Equation
        tex={String.raw`\vec v_f = \begin{cases} \vec u(z_f)\left(1 - \dfrac{u_s}{|\vec u(z_f)|}\right), & |\vec u(z_f)| > u_s \\ 0, & |\vec u(z_f)| \le u_s \end{cases}`}
        reads={m("flake")}
        symbols={[
          { tex: String.raw`\vec v_f`, meaning: s("vf"), unit: "m/s" },
          { tex: String.raw`\vec u(z_f)`, meaning: s("uzf"), unit: "m/s" },
          { tex: "z_f", meaning: s("zf"), unit: "m" },
          { tex: "u_s", meaning: s("us"), unit: "m/s" },
        ]}
      />
      <p>{m("left_out")}</p>
    </>
  );
}

export function TeacupComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.teacup.computed.${key}`);
  const s = (key: string) => t(`experiments.teacup.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{d\omega}{dt} = -\frac{(\omega - \Omega_c)\,\sqrt{\nu\,\Omega}}{H}, \qquad \Omega = \begin{cases} \Omega_c, & \Omega_c > 0 \\ \omega, & \Omega_c = 0 \end{cases}`}
        reads={c("water")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\Omega_c`, meaning: s("Omegac"), unit: "1/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\frac{dr}{dt} = v_{f,r}, \qquad \frac{d\theta}{dt} = \Omega_c + \frac{v_{f,\theta}}{r}`}
        reads={c("flakes")}
        symbols={[
          { tex: "r", meaning: s("rf"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`v_{f,r}, v_{f,\theta}`, meaning: s("vfparts"), unit: "m/s" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("check")}</p>
    </>
  );
}

/** The layer's flow from the floor up, as shares of the water's speed over the floor. */
function profileRows(): Record<string, number>[] {
  return Array.from({ length: PROFILE_STEPS + 1 }, (_, k) => {
    const zeta = (PROFILE_TOP * k) / PROFILE_STEPS;
    const [out, along] = spiral(zeta);
    return { zeta, along, inward: -out };
  });
}

/** The layer's profile is the same at every speed, in its own thicknesses: worked out once. */
const PROFILE_ROWS = profileRows();

function ProfileChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.teacup.chart.${key}`);
  return (
    <SeriesChart
      rows={PROFILE_ROWS}
      series={[
        { key: "along", label: c("along"), color: hue(ALONG_HUE), curve: "linear" },
        { key: "inward", label: c("inward"), color: hue(INWARD_HUE), curve: "linear" },
      ]}
      axes={[{ id: "y", title: c("share"), format: (v) => formatNumber(v, 1, locale) }]}
      x={{ key: "zeta", title: c("height"), format: (v) => formatNumber(v, 1, locale) }}
      valueFormat={(v) => formatNumber(v, 3, locale)}
      references={[
        { axis: "x", value: Math.PI / 4, label: "π/4" },
        { axis: "x", value: Math.PI, label: "π" },
      ]}
      animationMs={0}
    />
  );
}

export function TeacupTrick({ cup }: { cup: Cup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const omega = rateRadS(cup.speed_rpm);
  const delta = layerM(omega);
  return (
    <>
      <p>{t("experiments.teacup.sweet.intro")}</p>
      <ProfileChart />
      <p className="text-sm text-secondary">{t("experiments.teacup.chart.hint")}</p>
      <p>
        {t("experiments.teacup.sweet.now", {
          rpm: n(cup.speed_rpm, 0),
          delta: n(delta * 1000, 2),
          peak: n((Math.PI / 4) * delta * 1000, 2),
          parallel: n(Math.PI * delta * 1000, 2),
          inflow: n(PEAK_INFLOW * omega * CUP_RADIUS_M * 100, 1),
        })}
      </p>
      <p>{t("experiments.teacup.sweet.spin")}</p>
      <p>{t("experiments.teacup.sweet.rivers")}</p>
    </>
  );
}

/**
 * The text below the bell exhibit's play: `BellBuild`, `BellModel`, `BellComputed`, `BellTrick`.
 *
 * Apart from `bell-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `bell-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { type Made, THROWN_HUE, TrickView, WATER_HUE } from "./bell-views";
import { figures, type Bell } from "./simulate/bell";
import { G } from "./simulate/constants";

const NOZZLE_MM = { min: 5, max: 12 } as const;
const TENSION_MN = { min: 25, max: 75 } as const;

export const cm = (m: number) => m * 100;

export function BellBuild({ bell, made, onChange }: { bell: Bell; made: Made; onChange: (next: Bell) => void }) {
  const { t } = useTranslation();
  const shown = figures(made.bell, made.sheet);
  return (
    <WidgetCard title={t("experiments.bell.change.title")} hint={t("experiments.bell.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.bell.change.nozzle")}
          unit="mm"
          value={bell.nozzle_m * 1000}
          min={NOZZLE_MM.min}
          max={NOZZLE_MM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.bell.change.nozzle_hint")}
          onChange={(v) => onChange({ ...bell, nozzle_m: v / 1000 })}
        />
        <SliderField
          label={t("experiments.bell.change.tension")}
          unit="mN/m"
          value={bell.tension_n_m * 1000}
          min={TENSION_MN.min}
          max={TENSION_MN.max}
          step={0.1}
          digits={1}
          hint={t("experiments.bell.change.tension_hint")}
          onChange={(v) => onChange({ ...bell, tension_n_m: v / 1000 })}
        />
        <SliderField
          label={t("experiments.bell.change.gravity")}
          unit="m/s²"
          value={bell.gravity_m_s2}
          min={0}
          max={G}
          step={0.01}
          digits={2}
          hint={t("experiments.bell.change.gravity_hint")}
          onChange={(v) => onChange({ ...bell, gravity_m_s2: v })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "taylor",
            label: t("experiments.bell.figures.taylor"),
            value: cm(shown.taylor_m),
            digits: 1,
            unit: "cm",
          },
          {
            key: "least",
            label: t("experiments.bell.figures.least"),
            value: shown.least_flow_l_min,
            digits: 2,
            unit: "l/min",
          },
          {
            key: "bend",
            label: t("experiments.bell.figures.bend"),
            value: shown.turning_per_m === 0 ? null : cm(1 / Math.abs(shown.turning_per_m)),
            digits: 1,
            unit: "cm",
          },
          { key: "weber", label: t("experiments.bell.figures.weber"), value: shown.weber, digits: 0 },
        ]}
      />
    </WidgetCard>
  );
}

export function BellModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bell.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.bell.model.intro")}</p>
      <Equation
        tex={String.raw`U = \frac{Q}{\pi D^2/4}`}
        reads={t("experiments.bell.model.speed")}
        symbols={[
          { tex: "U", meaning: s("u0"), unit: "m/s" },
          { tex: "Q", meaning: s("q"), unit: "m³/s" },
          { tex: "D", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`u^2 = U^2 - 2 g z`}
        reads={t("experiments.bell.model.bernoulli")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`h = \frac{Q}{2\pi r u}`}
        reads={t("experiments.bell.model.thickness")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\left(\rho h u^2 - 2\sigma\right)\kappa = \frac{2\sigma\cos\varphi}{r} + \rho g h \sin\varphi`}
        reads={t("experiments.bell.model.balance")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`R_T = \frac{\rho\,Q\,U}{4\pi\sigma}`}
        reads={t("experiments.bell.model.taylor")}
        symbols={[{ tex: "R_T", meaning: s("rt"), unit: "m" }]}
      />
    </>
  );
}

export function BellComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bell.computed.${key}`);
  const s = (key: string) => t(`experiments.bell.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{dr}{ds} = \cos\psi, \quad \frac{dz}{ds} = \sin\psi, \quad \frac{d\psi}{ds} = \frac{\sin\psi - (\tau g/u)\cos\psi}{\tau u - r}, \quad \frac{dt}{ds} = \frac{1}{u}, \qquad \tau = \frac{\rho Q}{4\pi\sigma}`}
        reads={c("steps")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BellTrick({ made }: { made: Made }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.bell.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.bell.sweet.hoop")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView made={made} />
        <figcaption>
          <StaticLegend
            entries={seriesLegendEntries([
              { key: "bell", label: t("experiments.bell.sweet.bell"), color: hue(WATER_HUE) },
              { key: "thrown", label: t("experiments.bell.sweet.thrown"), color: hue(THROWN_HUE), dash: "6 4" },
            ])}
          />
        </figcaption>
      </figure>
      <p>{t("experiments.bell.sweet.gravity")}</p>
      <Equation
        tex={String.raw`L - r = a\cosh\frac{z - z_e}{a}, \qquad a = (L - R)\,\sin\theta_0, \qquad L = R_T`}
        reads={t("experiments.bell.sweet.catenary")}
        symbols={[
          { tex: "L", meaning: s("l"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "z_e", meaning: s("ze"), unit: "m" },
          { tex: "R", meaning: s("r0"), unit: "m" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
        ]}
      />
      <p>{t("experiments.bell.sweet.heal")}</p>
    </>
  );
}

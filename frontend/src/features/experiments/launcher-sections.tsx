/**
 * The text below the ball launcher's play: `LauncherBuildCard`,
 * `LauncherModel`, `LauncherTrick`, `LauncherComputed`.
 *
 * Apart from `launcher-page.tsx` from the first line, as every exhibit is
 * since the size limits (Marcel, 2026-12-11): the page holds the state and the
 * play, `launcher-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { TrickView } from "./launcher-views";
import { AIR_KG_M3, AIR_MAX_KG_M3, ELEVATION_MAX_DEG, HEIGHT_MAX_M, figures, type Launcher } from "./simulate/launcher";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** "Change the throw": the machine's angle and height and the air, with what they do at the throw and after. */
export function LauncherBuildCard({ l, onBuild }: { l: Launcher; onBuild: (next: Launcher) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(l), [l]);
  const c = (key: string) => t(`experiments.launcher.change.${key}`);
  const f = (key: string) => t(`experiments.launcher.figures.${key}`);
  const tiles: Tile[] = [
    { key: "drag", label: f("drag"), value: shown.drag_m_s2, digits: 2, unit: "m/s²" },
    { key: "lift_accel", label: f("lift_accel"), value: shown.lift_m_s2, digits: 2, unit: "m/s²" },
    { key: "top", label: f("top"), value: shown.top_m, digits: 2, unit: "m" },
    { key: "flight", label: f("flight"), value: shown.flight_s, digits: 2, unit: "s" },
    { key: "plain_landing", label: f("plain_landing"), value: shown.plain_landing_m, digits: 1, unit: "m" },
  ];
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("elevation")}
          unit="°"
          value={l.elevation_deg}
          min={0}
          max={ELEVATION_MAX_DEG}
          step={1}
          digits={0}
          hint={c("elevation_hint")}
          onChange={(v) => onBuild({ ...l, elevation_deg: clamp(v, 0, ELEVATION_MAX_DEG) })}
        />
        <SliderField
          label={c("height")}
          unit="m"
          value={l.height_m}
          min={0}
          max={HEIGHT_MAX_M}
          step={0.1}
          digits={1}
          hint={c("height_hint")}
          onChange={(v) => onBuild({ ...l, height_m: clamp(v, 0, HEIGHT_MAX_M) })}
        />
        <SliderField
          label={c("air")}
          unit="kg/m³"
          value={l.air_kg_m3}
          min={0}
          max={AIR_MAX_KG_M3}
          step={0.01}
          digits={2}
          hint={t("experiments.launcher.change.air_hint", { sea: formatNumber(AIR_KG_M3, 2, locale) })}
          onChange={(v) => onBuild({ ...l, air_kg_m3: clamp(v, 0, AIR_MAX_KG_M3) })}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

export function LauncherModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.launcher.model.${key}`);
  const s = (key: string) => t(`experiments.launcher.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v = \frac{v_1 + v_2}{2}, \qquad \omega = \frac{v_1 - v_2}{2r}`}
        reads={m("contact")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_1, v_2", meaning: s("v12"), unit: "m/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`S = \frac{r\,\omega}{v} = \frac{v_1 - v_2}{v_1 + v_2}`}
        reads={m("factor")}
        symbols={[{ tex: "S", meaning: s("S") }]}
      />
      <Equation
        tex={String.raw`F_D = \tfrac12\,C_D\,\rho\,A\,v^2`}
        reads={m("drag")}
        symbols={[
          { tex: "F_D", meaning: s("FD"), unit: "N" },
          { tex: "C_D", meaning: s("CD") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`\vec F_M = \tfrac12\,C_L\,\rho\,A\,v^2\ (\hat\omega\times\hat v)`}
        reads={m("magnus")}
        symbols={[
          { tex: String.raw`\vec F_M`, meaning: s("FM"), unit: "N" },
          { tex: "C_L", meaning: s("CL") },
          { tex: String.raw`\hat\omega, \hat v`, meaning: s("hats") },
        ]}
      />
      <Equation
        tex={String.raw`C_L = \begin{cases} 1.5\,S, & S < 0.1 \\ 0.09 + 0.6\,S, & S \ge 0.1 \end{cases}`}
        reads={m("fit")}
        symbols={[
          { tex: "C_L", meaning: s("CL") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{m("ball")}</p>
    </>
  );
}

export function LauncherTrick({ l }: { l: Launcher }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(l), [l]);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <>
      <p>{t("experiments.launcher.sweet.intro")}</p>
      <TrickView l={l} />
      <p className="text-sm text-secondary">{t("experiments.launcher.sweet.view_hint")}</p>
      <p>
        {t("experiments.launcher.sweet.now", {
          v1: n(l.wheel1_m_s, 1),
          v2: n(l.wheel2_m_s, 1),
          v: n(shown.launch_m_s, 1),
          turns: n(shown.turns_per_s, 1),
          s: n(shown.spin_factor, 2),
        })}
      </p>
      <p>{t("experiments.launcher.sweet.faster", { share: n(shown.lift_share * 100, 0) })}</p>
      <p>{t("experiments.launcher.sweet.air")}</p>
    </>
  );
}

export function LauncherComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.launcher.computed.${key}`);
  const s = (key: string) => t(`experiments.launcher.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`m\,\frac{d\vec v}{dt} = m\,\vec g - \tfrac12\,C_D\,\rho A\,|\vec v|\,\vec v + \tfrac12\,C_L(S)\,\rho A\,|\vec v|^2\,\frac{\vec\omega\times\vec v}{|\vec\omega\times\vec v|}, \qquad \frac{d\vec r}{dt} = \vec v`}
        reads={c("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec v`, meaning: s("vec_v"), unit: "m/s" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\vec\omega`, meaning: s("vec_omega"), unit: "1/s" },
          { tex: String.raw`\vec r`, meaning: s("vec_r"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/**
 * The text below the three doors' play: `DoorsModel`, `DoorsComputed`,
 * `DoorsTrick`, and the setting they and the page share.
 *
 * Apart from `doors-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `doors-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures } from "@/shared/ui/widget";
import { STAY_HUE, SWITCH_HUE } from "./doors-views";
import { FEWEST_DOORS, MOST_DOORS, chances, type Host } from "./simulate/doors";

/** The game as set: its doors, whether the host opens all but one of them
 *  (else one), and who he is. */
export interface Setting {
  doors: number;
  all: boolean;
  host: Host;
}

/** How many doors the host opens. */
export const openedOf = (setting: Setting) => (setting.all ? setting.doors - 2 : 1);

/** The hues of the trick's lines for a host who opens at random. */
const RANDOM_ALL_HUE = 3;
const RANDOM_ONE_HUE = 5;

export function DoorsModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.doors.symbols.${key}`);
  const m = (key: string) => t(`experiments.doors.model.${key}`);
  const stay = { tex: String.raw`P_\text{stay}`, meaning: s("stay"), unit: "1" };
  const toSwitch = { tex: String.raw`P_\text{switch}`, meaning: s("switch"), unit: "1" };
  const n = { tex: "n", meaning: s("n"), unit: "1" };
  const k = { tex: "k", meaning: s("k"), unit: "1" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`P_\text{stay} = \tfrac{1}{3}, \qquad P_\text{switch} = 1 - \tfrac{1}{3} = \tfrac{2}{3}`}
        reads={m("three")}
        symbols={[stay, toSwitch]}
      />
      <Equation
        tex={String.raw`\begin{aligned} P_\text{stay} &= \frac{1}{n}, \qquad P_\text{switch} = \frac{1}{n} \cdot \frac{n-1}{n-k-1} \\ k = 1: \quad P_\text{switch} &= \frac{n-1}{n\,(n-2)} \\ k = n-2: \quad P_\text{switch} &= \frac{n-1}{n} \end{aligned}`}
        reads={m("n_doors")}
        symbols={[stay, toSwitch, n, k]}
      />
      <p>{m("fall")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P(A_d \mid B) &\propto P(B \mid A_d) \\ \tfrac{1}{2} : 1 : 0 \;&\Rightarrow\; \tfrac{1}{3} : \tfrac{2}{3} : 0 \\ \tfrac{1}{2} : \tfrac{1}{2} : 0 \;&\Rightarrow\; \tfrac{1}{2} : \tfrac{1}{2} : 0 \end{aligned}`}
        reads={m("proportion")}
        symbols={[
          { tex: "A_d", meaning: s("a_d") },
          { tex: "B", meaning: s("b") },
          { tex: String.raw`P(B \mid A_d)`, meaning: s("likelihood"), unit: "1" },
          { tex: String.raw`\propto`, meaning: s("proportional") },
        ]}
      />
      <Equation
        tex={String.raw`P_\text{stay} = P_\text{switch} = \frac{1}{n-k}, \qquad P_\text{car} = \frac{k}{n}`}
        reads={m("random")}
        symbols={[stay, toSwitch, n, k, { tex: String.raw`P_\text{car}`, meaning: s("car"), unit: "1" }]}
      />
      <Equation
        tex={String.raw`\hat p_N = \frac{w_N}{N}, \qquad \sigma_N = \sqrt{\frac{p\,(1-p)}{N}}`}
        reads={m("tally")}
        symbols={[
          { tex: String.raw`\hat p_N`, meaning: s("share"), unit: "1" },
          { tex: "w_N", meaning: s("wins"), unit: "1" },
          { tex: "N", meaning: s("games"), unit: "1" },
          { tex: "p", meaning: s("p"), unit: "1" },
          { tex: String.raw`\sigma_N`, meaning: s("sigma"), unit: "1" },
        ]}
      />
    </>
  );
}

export function DoorsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.doors.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`L = \binom{n-1}{k} \binom{n-2}{k} \, (n-1-k)`}
        reads={c("cases")}
        symbols={[
          { tex: "L", meaning: c("L"), unit: "1" },
          { tex: "n", meaning: c("n"), unit: "1" },
          { tex: "k", meaning: c("k"), unit: "1" },
        ]}
      />
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`d = \lfloor m\,u \rfloor + 1`}
        reads={c("door")}
        symbols={[
          { tex: "d", meaning: c("d"), unit: "1" },
          { tex: "m", meaning: c("m"), unit: "1" },
          { tex: "u", meaning: c("u"), unit: "1" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Every door count the page offers, as the chart's rows: the chances counted
 *  for staying, for switching with one door opened and with all but one, and
 *  for either with a host who opens one door, or all but one, at random. */
function trickRows() {
  return Array.from({ length: MOST_DOORS - FEWEST_DOORS + 1 }, (_, i) => {
    const n = FEWEST_DOORS + i;
    const one = chances(n, 1, "knows");
    return {
      x: n,
      stay: 100 * one.stay,
      switch_one: 100 * one.switch,
      switch_all: 100 * chances(n, n - 2, "knows").switch,
      random_one: 100 * chances(n, 1, "random").switch,
      random_all: 100 * chances(n, n - 2, "random").switch,
    };
  });
}

export function DoorsTrick({ setting }: { setting: Setting }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(), []);
  const p = chances(setting.doors, openedOf(setting), setting.host);
  const w = (key: string) => t(`experiments.doors.sweet.${key}`);
  const series = [
    { key: "stay", label: w("stay"), color: hue(STAY_HUE) },
    { key: "switch_one", label: w("switch_one"), color: hue(SWITCH_HUE), dashed: true },
    { key: "switch_all", label: w("switch_all"), color: hue(SWITCH_HUE) },
    { key: "random_one", label: w("random_one"), color: hue(RANDOM_ONE_HUE), dashed: true },
    { key: "random_all", label: w("random_all"), color: hue(RANDOM_ALL_HUE) },
  ];
  return (
    <>
      <p>{w("knows")}</p>
      <p>{w("ten")}</p>
      <p className="text-sm text-secondary">{w("chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: w("value"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "x", title: w("doors"), format: (v) => formatNumber(v, 0, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <Figures
        title={t("experiments.doors.sweet.figures", { doors: setting.doors, opened: openedOf(setting) })}
        tiles={[
          { key: "stay", label: w("p_stay"), value: 100 * p.stay, digits: 2 },
          { key: "switch", label: w("p_switch"), value: 100 * p.switch, digits: 2 },
          ...(setting.host === "random" ? [{ key: "car", label: w("p_car"), value: 100 * p.void, digits: 2 }] : []),
        ]}
      />
      <p>{w("fall")}</p>
    </>
  );
}

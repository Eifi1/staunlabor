/**
 * The text and the charts of the coin sorter's page: `CoinCard`, one coin
 * looked at closely; `PerDensityChart`, each coin's speed against its metal's
 * conductivity over its density; `CoinsModel`, `CoinsComputed` and
 * `CoinsTrick`, the speeds over the sweep's speed.
 *
 * Apart from `coins-page.tsx` from the first line, as every exhibit is since
 * the size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `coins-views.tsx` the drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, ToggleGroup, seriesLegendEntries } from "@eifi1/ui-kit";
import { log10Value, logAxis, logX } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { useCoinColour } from "./coins-views";
import { G } from "./simulate/constants";
import {
  METALS,
  SWEEP_MAX_M_S,
  SWEEP_MIN_M_S,
  THROWN,
  figures,
  metal,
  slowMS,
  throwCoin,
  type CoinFigures,
  type CoinName,
  type Sorter,
} from "./simulate/coins";

/** The trick's chart: a point every this many m/s of sweep. */
const SWEEP_STEP_M_S = 0.5;

function coinTiles(t: (key: string) => string, c: CoinFigures): Tile[] {
  const f = (key: string) => t(`experiments.coins.card.figures.${key}`);
  const weight = (c.mass_g / 1000) * G;
  const small = (c.speed_m_s ?? 1) < 0.1;
  return [
    { key: "mass", label: f("mass"), value: c.mass_g, digits: 2, unit: "g" },
    { key: "per_density", label: f("per_density"), value: c.per_density, digits: 0, unit: "S·m²/kg" },
    { key: "w", label: f("w"), value: c.own_speed_m_s, digits: 1, unit: "m/s" },
    { key: "lift", label: f("lift"), value: c.lift_n, digits: 3, unit: "N" },
    { key: "weights", label: f("weights"), value: c.lift_n === null ? null : c.lift_n / weight, digits: 1 },
    { key: "drag", label: f("drag"), value: c.drag_n, digits: 3, unit: "N" },
    { key: "pass", label: f("pass"), value: c.pass_ms, digits: 2, unit: "ms" },
    { key: "speed", label: f("speed"), value: c.speed_m_s, digits: small ? 3 : 2, unit: "m/s" },
    { key: "slow", label: f("slow"), value: c.slow_m_s, digits: small ? 3 : 2, unit: "m/s" },
    { key: "up", label: f("up"), value: c.up_m_s, digits: 2, unit: "m/s" },
    { key: "rise", label: f("rise"), value: c.rise_mm, digits: 2, unit: "mm" },
    {
      key: "landing",
      label: f("landing"),
      value: c.landing_m === null ? null : c.landing_m * 100,
      digits: 1,
      unit: "cm",
    },
  ];
}

/** "One coin, closely": its figures at the sweep's speed, the steel coin's verdict. */
export function CoinCard({
  sorter,
  coin,
  onCoin,
}: {
  sorter: Sorter;
  coin: CoinName;
  onCoin: (next: CoinName) => void;
}) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(sorter).coins.find((c) => c.name === coin)!, [sorter, coin]);
  const c = (key: string) => t(`experiments.coins.card.${key}`);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <ToggleGroup
        label={c("coin")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={coin}
        onChange={(v: CoinName) => onCoin(v)}
        options={METALS.map((m) => ({ value: m.name, label: t(`experiments.coins.metals.${m.name}`) }))}
      />
      {shown.magnetic ? (
        <p className="text-sm text-secondary">{c("steel")}</p>
      ) : (
        <Figures tiles={coinTiles(t, shown)} />
      )}
    </WidgetCard>
  );
}

/** Each thrown coin's speed against `σ/ρ`, both logarithmic, and the slow sweep's line through them all. */
export function PerDensityChart({ sorter }: { sorter: Sorter }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useCoinColour();
  const shown = useMemo(() => figures(sorter).coins.filter((c) => !c.magnetic), [sorter]);
  const c = (key: string) => t(`experiments.coins.chart.${key}`);
  const ratios = shown.map((coin) => coin.per_density!);
  const [lo, hi] = [Math.min(...ratios) / 1.5, Math.max(...ratios) * 1.5];
  // The slow sweep's speed is σ/ρ times one number: a straight line of slope 1.
  const slope = shown[0].slow_m_s! / shown[0].per_density!;
  const rows = [lo, hi].map((r) => ({ x: Math.log10(r), slow: log10Value(slope * r) }));
  const series = [{ key: "slow", label: c("slow"), color: "currentColor", dashed: true, curve: "linear" as const }];
  return (
    <figure className="mt-4 space-y-2">
      <SeriesChart
        rows={rows}
        series={series}
        axes={[logAxis({ id: "y", title: `${c("speed")} (m/s)`, locale })]}
        x={logX({ key: "x", title: `${c("ratio")} (S·m²/kg)`, locale })}
        valueFormat={(v) => `${formatSig(10 ** v, locale, 3)} m/s`}
        markers={shown.map((coin) => ({
          key: coin.name,
          x: Math.log10(coin.per_density!),
          y: Math.log10(coin.speed_m_s!),
          label: t(`experiments.coins.metals.${coin.name}`),
          color: colour(coin.name),
        }))}
        animationMs={0}
      />
      <figcaption className="text-sm text-secondary">
        {t("experiments.coins.chart.caption", { v: formatNumber(sorter.sweep_m_s, 1, locale) })}
      </figcaption>
    </figure>
  );
}

/** The trick's chart: each coin's speed over the sweep's speed, the reader's sweep marked. */
function SweepChart({ sorter }: { sorter: Sorter }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useCoinColour();
  const rows = useMemo(() => {
    const out = [];
    for (let v = SWEEP_MIN_M_S; v <= SWEEP_MAX_M_S + 1e-9; v += SWEEP_STEP_M_S) {
      const row: Record<string, number | undefined> = { x: v };
      for (const m of THROWN) row[m.name] = log10Value(throwCoin(m, v).speed_m_s);
      out.push(row);
    }
    return out;
  }, []);
  const series = THROWN.map((m) => ({
    key: m.name,
    label: t(`experiments.coins.metals.${m.name}`),
    color: colour(m.name),
    curve: "linear" as const,
  }));
  const s = (key: string) => t(`experiments.coins.sweet.${key}`);
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[logAxis({ id: "y", title: `${s("speed")} (m/s)`, locale })]}
        x={{ key: "x", title: `${s("sweep")} (m/s)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => `${formatSig(10 ** v, locale, 3)} m/s`}
        references={[{ axis: "x", value: sorter.sweep_m_s, label: s("yours") }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function CoinsTrick({ sorter }: { sorter: Sorter }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const slow = (name: CoinName) => slowMS(metal(name));
  return (
    <>
      <p>{t("experiments.coins.sweet.intro")}</p>
      <p>
        {t("experiments.coins.sweet.ratios", {
          aluminium: n(slow("aluminium") / slow("copper"), 2),
          silver: n(slow("copper") / slow("silver"), 2),
          cupronickel: n(slow("copper") / slow("cupronickel"), 1),
        })}
      </p>
      <SweepChart sorter={sorter} />
      <p>{t("experiments.coins.sweet.faster")}</p>
      <p>{t("experiments.coins.sweet.friction")}</p>
    </>
  );
}

export function CoinsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.coins.model.${key}`);
  const s = (key: string) => t(`experiments.coins.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`w = \frac{2}{\mu_0\,\sigma\,d}`}
        reads={m("w")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "S/m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`F_I = \frac{3\mu_0\,m^2}{32\pi\,h^4}, \qquad m = \frac{B_r\,V}{\mu_0}`}
        reads={m("image")}
        symbols={[
          { tex: "F_I", meaning: s("FI"), unit: "N" },
          { tex: "m", meaning: s("m_dipole"), unit: "A·m²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "B_r", meaning: s("Br"), unit: "T" },
          { tex: "V", meaning: s("V"), unit: "m³" },
        ]}
      />
      <Equation
        tex={String.raw`F_L = F_I\left[1 - \frac{w}{\sqrt{v^2 + w^2}}\right], \qquad F_D = \frac{w}{v}\,F_L`}
        reads={m("forces")}
        symbols={[
          { tex: "F_L", meaning: s("FL"), unit: "N" },
          { tex: "F_D", meaning: s("FD"), unit: "N" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("coin")}</p>
      <Equation
        tex={String.raw`F_D \approx F_I\,\frac{v}{2w}, \qquad u \approx \frac{F_I\,a}{M\,w} = \frac{\mu_0\,F_I}{2\pi\,a}\cdot\frac{\sigma}{\rho}`}
        reads={m("slow")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`x_\text{land} = \frac{u}{g}\left(u_z + \sqrt{u_z^2 + 2gH}\right)`}
        reads={m("flight")}
        symbols={[
          { tex: String.raw`x_\text{land}`, meaning: s("x_land"), unit: "m" },
          { tex: "u_z", meaning: s("uz"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <p>{m("magnet")}</p>
      <p>{m("metals")}</p>
      <p>{m("steel")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function CoinsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.coins.computed.${key}`);
  const s = (key: string) => t(`experiments.coins.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`M\,\frac{du}{ds} = \frac{F_D(v-u)}{v-u} \;\Rightarrow\; G(x_0) - G(x_1) = \frac{F_I\,a}{M\,w^2}, \qquad G(x) = \tfrac12\left[x + \tfrac{x^3}{3} + \tfrac12\left(x\sqrt{1+x^2} + \operatorname{arsinh} x\right)\right]`}
        reads={c("run")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "x_0, x_1", meaning: s("x") },
          { tex: "G", meaning: s("G") },
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{M\,w}{F_I}\,\bigl[K(x_0) - K(x_1)\bigr], \quad K(x) = 2\ln x + \tfrac{x^2}{2} + \sqrt{1+x^2} - \ln\bigl(1 + \sqrt{1+x^2}\bigr), \quad u_z = \tfrac{w}{2}\bigl(x_0^2 - x_1^2\bigr) - g\,T`}
        reads={c("time")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "K", meaning: s("K") },
          { tex: "u_z", meaning: s("uz"), unit: "m/s" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("check")}</p>
    </>
  );
}

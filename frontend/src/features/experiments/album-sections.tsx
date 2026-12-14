/**
 * The text below the sticker album's play: `AlbumModel`, `AlbumComputed`,
 * `AlbumTrick`, and the setting they and the page share.
 *
 * Apart from `album-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `album-views.tsx` the
 * drawings.
 */

import { useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures } from "@/shared/ui/widget";
import { EXPECTED_HUE, FILL_HUE } from "./album-views";
import { beyond, each, spread } from "./simulate/album";

/** The album as set: its stickers, a packet's, and the collectors who swap. */
export interface Setting {
  stickers: number;
  packet: number;
  collectors: number;
}

export function AlbumModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.album.symbols.${key}`);
  const m = (key: string) => t(`experiments.album.model.${key}`);
  const n = { tex: "n", meaning: s("n"), unit: "1" };
  const k = { tex: "k", meaning: s("k"), unit: "1" };
  const hn = { tex: "H_n", meaning: s("h_n"), unit: "1" };
  const many = { tex: "m", meaning: s("m"), unit: "1" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \mathrm{E}(T) &= \frac{n}{n} + \frac{n}{n-1} + \dots + \frac{n}{1} \\ &= n\,H_n \approx n \ln n + \gamma\, n + \tfrac{1}{2} \end{aligned}`}
        reads={m("singles")}
        symbols={[
          { tex: String.raw`\mathrm{E}(T)`, meaning: s("e_t"), unit: "1" },
          n,
          hn,
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \operatorname{Var}(T) &= n^2 H_n^{(2)} - n\,H_n < \tfrac{\pi^2}{6}\, n^2 \\ H_n^{(2)} &= \sum_{i=1}^{n} \frac{1}{i^2} \end{aligned}`}
        reads={m("variance")}
        symbols={[
          { tex: String.raw`\operatorname{Var}(T)`, meaning: s("var_t"), unit: "1" },
          n,
          hn,
          { tex: String.raw`H_n^{(2)}`, meaning: s("h2_n"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\mathrm{E}(P) = \binom{n}{k} \sum_{j=1}^{n} (-1)^{j+1} \frac{\binom{n}{j}}{\binom{n}{k} - \binom{n-j}{k}}`}
        reads={m("packets")}
        symbols={[
          { tex: String.raw`\mathrm{E}(P)`, meaning: s("e_p"), unit: "1" },
          n,
          k,
          { tex: "j", meaning: s("j") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} m = 1: \quad f_p &= 1 - \left(1 - \tfrac{k}{n}\right)^{p} \\ f_p &= \frac{\mathrm{E}\left[\min(B_p, m)\right]}{m} \\ B_p &\sim \operatorname{Bin}\!\left(m\,p, \tfrac{k}{n}\right) \end{aligned}`}
        reads={m("share")}
        symbols={[
          { tex: "f_p", meaning: s("f_p"), unit: "1" },
          { tex: "p", meaning: s("p"), unit: "1" },
          many,
          { tex: "B_p", meaning: s("b_p"), unit: "1" },
          k,
          n,
        ]}
      />
      <Equation
        tex={String.raw`\mathrm{E}(R) \approx \sum_{r \ge 0} \Bigl(1 - P(B_r \ge m)^{n}\Bigr)`}
        reads={m("friends")}
        symbols={[
          { tex: String.raw`\mathrm{E}(R)`, meaning: s("e_r"), unit: "1" },
          { tex: "r", meaning: s("r"), unit: "1" },
          { tex: String.raw`P(B_r \ge m)`, meaning: s("b_r"), unit: "1" },
          many,
          n,
        ]}
      />
      <Equation
        tex={String.raw`P(T_P > t) \le n \left(1 - \tfrac{k}{n}\right)^{t}`}
        reads={m("tail")}
        symbols={[
          { tex: String.raw`P(T_P > t)`, meaning: s("short"), unit: "1" },
          { tex: "t", meaning: s("t"), unit: "1" },
          n,
          k,
        ]}
      />
    </>
  );
}

export function AlbumComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.album.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p_j(c) &= \frac{\binom{n-c}{j}\binom{c}{k-j}}{\binom{n}{k}} \\ E_c &= \frac{1 + \sum_{j \ge 1} p_j(c)\, E_{c+j}}{1 - p_0(c)} \\ E_n &= 0 \end{aligned}`}
        reads={c("chain")}
        symbols={[
          { tex: "p_j(c)", meaning: c("p_j"), unit: "1" },
          { tex: "E_c", meaning: c("e_c"), unit: "1" },
          { tex: "c", meaning: c("c"), unit: "1" },
          { tex: "j", meaning: c("j"), unit: "1" },
          { tex: "n", meaning: c("n"), unit: "1" },
          { tex: "k", meaning: c("k"), unit: "1" },
        ]}
      />
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`s = \lfloor (n - j)\, u \rfloor + 1`}
        reads={c("draw")}
        symbols={[
          { tex: "s", meaning: c("s"), unit: "1" },
          { tex: "n - j", meaning: c("left"), unit: "1" },
          { tex: "u", meaning: c("u"), unit: "1" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The groups' chart: packets each against the collectors, and the floor `n/k`. */
function GroupsChart({ rounds, floor }: { rounds: readonly number[]; floor: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.album.sweet.${key}`);
  const rows = rounds.map((r, i) => ({ x: i + 1, each: r, floor }));
  const series = [
    { key: "each", label: w("each"), color: hue(FILL_HUE) },
    { key: "floor", label: w("floor"), color: hue(EXPECTED_HUE), dashed: true },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: w("value"), includeZero: true, format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "x", title: w("collectors"), format: (v) => formatNumber(v, 0, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function AlbumTrick({ setting }: { setting: Setting }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.album.sweet.${key}`);
  // The chain forwards to twice the mean is the page's longest sum: a slider
  // dragged waits for it rather than stalling.
  const { stickers, packet, collectors } = useDeferredValue(setting);
  const rounds = useMemo(() => each(stickers, packet), [stickers, packet]);
  const half = useMemo(() => spread(stickers, packet, Math.floor(stickers / 2)).mean, [stickers, packet]);
  const twice = useMemo(() => beyond(stickers, packet, Math.floor(2 * rounds[0])), [stickers, packet, rounds]);
  return (
    <>
      <p>{w("last")}</p>
      <Equation
        tex={String.raw`\mathrm{E}_\text{last} = \frac{n}{k}`}
        reads={w("last_reads")}
        symbols={[
          { tex: String.raw`\mathrm{E}_\text{last}`, meaning: w("e_last"), unit: "1" },
          { tex: "n", meaning: w("n"), unit: "1" },
          { tex: "k", meaning: w("k"), unit: "1" },
        ]}
      />
      <p>{w("friends")}</p>
      <p>{w("ten")}</p>
      <p className="text-sm text-secondary">{w("chart_hint")}</p>
      <GroupsChart rounds={rounds} floor={stickers / packet} />
      <Figures
        title={t("experiments.album.sweet.figures", { stickers, packet })}
        tiles={[
          { key: "alone", label: w("alone"), value: rounds[0], digits: 0 },
          ...(collectors > 1
            ? [
                {
                  key: "group",
                  label: t("experiments.album.sweet.group", { collectors }),
                  value: rounds[collectors - 1],
                  digits: 0,
                },
              ]
            : []),
          { key: "half", label: w("half"), value: half, digits: 0 },
          { key: "last", label: w("last_tile"), value: stickers / packet, digits: 0 },
          { key: "twice", label: w("twice"), value: 100 * twice, digits: 3 },
        ]}
      />
      <p>{w("tail")}</p>
    </>
  );
}

/**
 * The text below the pi exhibit's play: `PiModel`, `PiComputed`, `PiTrick`.
 *
 * Apart from `pi-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `pi-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PiFind } from "@/shared/types";
import { Figures } from "@/shared/ui/widget";
import {
  DECIMALS,
  EXAMPLES,
  LONG_DATE,
  SHORT_DATE,
  STATION_DECIMALS,
  borders,
  expectedWait,
  foundChance,
} from "./simulate/pi";

export function PiModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.pi.symbols.${key}`);
  const n = { tex: "N", meaning: s("N"), unit: "1" };
  const k = { tex: "k", meaning: s("k"), unit: "1" };
  const lambda = { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1" };
  return (
    <>
      <p>{t("experiments.pi.model.intro")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{N - k + 1}{10^{k}}`}
        reads={t("experiments.pi.model.finds")}
        symbols={[lambda, n, k]}
      />
      <Equation
        tex={String.raw`P = 1 - e^{-\lambda}`}
        reads={t("experiments.pi.model.chance")}
        symbols={[{ tex: "P", meaning: s("P"), unit: "1" }, lambda]}
      />
      <Figures
        tiles={[
          {
            key: "six_page",
            label: t("experiments.pi.model.six_page"),
            value: 100 * foundChance(DECIMALS, SHORT_DATE),
            digits: 1,
          },
          {
            key: "eight_page",
            label: t("experiments.pi.model.eight_page"),
            value: 100 * foundChance(DECIMALS, LONG_DATE),
            digits: 1,
          },
          {
            key: "six_station",
            label: t("experiments.pi.model.six_station"),
            value: 100 * foundChance(STATION_DECIMALS, SHORT_DATE),
            digits: 3,
          },
          {
            key: "eight_station",
            label: t("experiments.pi.model.eight_station"),
            value: 100 * foundChance(STATION_DECIMALS, LONG_DATE),
            digits: 1,
          },
        ]}
      />
      <p>{t("experiments.pi.model.station")}</p>
      <p>{t("experiments.pi.model.real")}</p>
    </>
  );
}

export function PiComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pi.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      {/* On two lines and three: on one, each ran past a phone's screen. */}
      <Equation
        tex={String.raw`\begin{aligned} \frac{1}{\pi} &= \frac{\sqrt{10005}}{4270934400} \sum_{j=0}^{\infty} t_j, \\ t_j &= \frac{(-1)^j\,(6j)!\,(A + B\,j)}{(3j)!\,(j!)^3\,C^{3j}} \end{aligned}`}
        reads={c("series")}
        symbols={[
          { tex: "t_j", meaning: c("t"), unit: "1" },
          { tex: "j", meaning: c("j"), unit: "1" },
          { tex: "A, B, C", meaning: c("abc"), unit: "1" },
        ]}
      />
      <p>{c("split")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P_{ab} &= P_{am}\,P_{mb}, \quad Q_{ab} = Q_{am}\,Q_{mb}, \\ T_{ab} &= Q_{mb}\,T_{am} + P_{am}\,T_{mb}, \\ \pi &= \frac{426880\,\sqrt{10005}\;Q_{0n}}{T_{0n}} \end{aligned}`}
        reads={c("join")}
        symbols={[
          { tex: "P, Q, T", meaning: c("PQT"), unit: "1" },
          { tex: "a, m, b", meaning: c("amb"), unit: "1" },
          { tex: "n", meaning: c("n"), unit: "1" },
        ]}
      />
      <p>{c("kept")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The strings the page tabulates: their borders, their wait, and where the
 *  server found them in the million. */
export function PiTrick({ examples }: { examples: PiFind[] | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.pi.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.pi.sweet.trick")}</p>
      <Equation
        tex={String.raw`W = \sum_{L \in R} 10^{L}`}
        reads={t("experiments.pi.sweet.wait")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "1" },
          { tex: "R", meaning: s("R") },
          { tex: "L", meaning: s("L"), unit: "1" },
        ]}
      />
      <Table density="compact" aria-label={t("experiments.pi.sweet.table")}>
        <TableHead>
          <TableRow>
            <TableHeaderCell>{t("experiments.pi.sweet.string")}</TableHeaderCell>
            <TableHeaderCell>{t("experiments.pi.sweet.borders")}</TableHeaderCell>
            <TableHeaderCell align="end">{t("experiments.pi.sweet.waits")}</TableHeaderCell>
            <TableHeaderCell align="end">{t("experiments.pi.sweet.first")}</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {EXAMPLES.map((string) => {
            const found = examples?.find((e) => e.string === string);
            const ends = borders(string);
            return (
              <TableRow key={string}>
                <TableHeaderCell scope="row" size="sm">
                  <span className="font-mono">{string}</span>
                </TableHeaderCell>
                <TableCell className="tabular-nums">{ends.length > 0 ? ends.join(", ") : "–"}</TableCell>
                <TableCell align="end" className="tabular-nums">
                  {formatNumber(expectedWait(string), 0, locale)}
                </TableCell>
                <TableCell align="end" className="tabular-nums">
                  {found === undefined
                    ? "…"
                    : found.first === null
                      ? t("experiments.pi.sweet.none")
                      : formatNumber(found.first, 0, locale)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <p>{t("experiments.pi.sweet.clumps")}</p>
      <p>{t("experiments.pi.sweet.luck")}</p>
      <p>{t("experiments.pi.sweet.nines")}</p>
    </>
  );
}

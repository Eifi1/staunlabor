/**
 * The text below the play of the satnav's search: `RoutefinderModel` (the order of the times, the
 * guess for the rest and its price), `RoutefinderComputed` and `RoutefinderTrick`.
 *
 * Apart from `routefinder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { AimChart } from "./routefinder-views";
import { SURVEY } from "./simulate/routefinder";

const OTHERS: readonly Exhibit[] = ["salesman", "maze", "bridges"];

export function RoutefinderModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.routefinder.model.${key}`);
  const s = (key: string) => t(`experiments.routefinder.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`t_j = \min_i\left(t_i + \frac{\ell}{v_{ij}}\right)`}
        reads={m("settle")}
        symbols={[
          { tex: "t_j", meaning: s("tj") },
          { tex: "t_i", meaning: s("ti") },
          { tex: String.raw`\ell`, meaning: s("l") },
          { tex: "v_{ij}", meaning: s("vij") },
        ]}
      />
      <p>{m("why")}</p>
      <Equation
        tex={String.raw`f = t + \frac{n\,\ell}{g}`}
        reads={m("aim")}
        symbols={[
          { tex: "f", meaning: s("f") },
          { tex: "t", meaning: s("t") },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\ell`, meaning: s("l") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} N_0 &= 2\,D\,(D - 1) + 2 \\ N_1 &= D + 1 \end{aligned}`}
        reads={m("area")}
        symbols={[
          { tex: "N_0", meaning: s("N0") },
          { tex: "N_1", meaning: s("N1") },
          { tex: "D", meaning: s("D") },
        ]}
      />
      <Equation
        tex={String.raw`T' \le \frac{v_1}{v_0}\,T`}
        reads={m("hasty")}
        symbols={[
          { tex: "T'", meaning: s("Th") },
          { tex: "T", meaning: s("T") },
          { tex: "v_1", meaning: s("v1") },
          { tex: "v_0", meaning: s("v0") },
        ]}
      />
      <p>{m("hasty_numbers")}</p>
      <p>
        {m("others")}{" "}
        {OTHERS.map((exhibit, k) => (
          <span key={exhibit}>
            {k > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function RoutefinderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.routefinder.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("exact")}</p>
      <p>{c("average")}</p>
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** What was measured on Western Europe's roads: the plain search, and one with shortcuts worked out beforehand. */
function SurveyTable() {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.routefinder.survey.${key}`);
  const rows = [
    { key: "even", looked: SURVEY.even_looked, ms: SURVEY.even_ms, digits: 0 },
    { key: "shortcuts", looked: SURVEY.shortcuts_looked, ms: SURVEY.shortcuts_ms, digits: 2 },
  ];
  return (
    <table className="mx-auto w-full max-w-xl text-sm tabular-nums">
      <caption className="mb-1 text-left text-caption text-muted">{s("caption")}</caption>
      <thead className="text-left text-caption text-muted">
        <tr>
          <th className="py-1 pr-2 font-normal">{s("search")}</th>
          <th className="py-1 pr-2 text-right font-normal">{s("looked")}</th>
          <th className="py-1 text-right font-normal">{s("ms")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, looked, ms, digits }) => (
          <tr key={key} className="border-t border-subtle">
            <td className="py-1 pr-2">{s(key)}</td>
            <td className="py-1 pr-2 text-right">{formatNumber(looked, 0, locale)}</td>
            <td className="py-1 text-right">{formatNumber(ms, digits, locale)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RoutefinderTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.routefinder.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AimChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.routefinder.chart.caption")}
        </figcaption>
      </figure>
      <p>{s("price")}</p>
      <SurveyTable />
      <p>{s("answer")}</p>
    </>
  );
}

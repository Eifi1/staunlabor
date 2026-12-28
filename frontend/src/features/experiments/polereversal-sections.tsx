/**
 * The text below the play of the compass that turns round: `PolereversalModel`, `PolereversalComputed`, `PolereversalTrick`.
 *
 * Apart from `polereversal-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `polereversal-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { stripes } from "./simulate/polereversal";

/** The page's words, and an equation's symbol with its meaning and, where it has one, its unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.polereversal.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.polereversal.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function PolereversalModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.record")}</p>
      <Equation
        tex={String.raw`T = \frac{d}{v/2}`}
        reads={p("model.age")}
        symbols={[symbol("T", "T", "Ma"), symbol("d", "d", "km"), symbol("v", "v", "km/Myr")]}
      />
      <p>{p("model.scale")}</p>
      <Linked text={p("model.link_curie")} exhibit="curie" />
      <p>{p("model.discs")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot{x} &= y\,z - x \\ \dot{y} &= x\,(z - p) - y \end{aligned}`}
        reads={p("model.currents")}
        symbols={[symbol("x,\\, y", "xy"), symbol("z", "z"), symbol("p", "p")]}
      />
      <Equation
        tex={String.raw`\dot{z} = 1 - x\,y`}
        reads={p("model.speed")}
        symbols={[symbol("z", "z"), symbol("x\\,y", "brake")]}
      />
      <p>{p("model.wander")}</p>
      <Linked text={p("model.link_homopolar")} exhibit="homopolar" />
    </>
  );
}

export function PolereversalComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.ages")}</p>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`k^2 = \frac{p + \sqrt{p^2 + 4}}{2}`}
        reads={p("computed.balance")}
        symbols={[symbol("k", "k"), symbol("p", "p")]}
      />
      <p>{p("computed.rounding")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.no_core")}</p>
    </>
  );
}

/** Three ridges and their full rates, mm a year: the Mid-Atlantic Ridge, the northern East Pacific Rise and the one near Easter Island (a lower limit: over 150). */
const RIDGES = [
  { key: "atlantic", rate: 25 },
  { key: "pacific", rate: 110 },
  { key: "easter", rate: 150 },
] as const;

/** How far from the ridge the last reversal lies at three ridges, by their known speeds. */
function RidgeTable() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.polereversal.sweet.table.${key}`);
  return (
    <table className="mx-auto w-full max-w-md text-sm tabular-nums">
      <caption className="pb-1 text-caption text-muted">{c("caption")}</caption>
      <thead className="text-right text-caption text-muted">
        <tr>
          <th className="py-1 pr-2 text-left font-normal">{c("ridge")}</th>
          <th className="py-1 pr-2 font-normal">{c("speed")}</th>
          <th className="py-1 font-normal">{c("edge")}</th>
        </tr>
      </thead>
      <tbody>
        {RIDGES.map(({ key, rate }) => (
          <tr key={key} className="border-t border-subtle text-right">
            <td className="py-1 pr-2 text-left">{c(key)}</td>
            <td className="py-1 pr-2">{formatNumber(rate / 10, 1, locale)}</td>
            <td className="py-1">
              {formatNumber(stripes({ rate_mm: rate, ship_km: 0, apart: 0 })[0].far_km, 1, locale)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PolereversalTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.read")}</p>
      <Equation
        tex={String.raw`v = \frac{2\,d_1}{T_1}`}
        reads={p("sweet.speed")}
        symbols={[symbol("v", "v", "km/Myr"), symbol("d_1", "d1", "km"), symbol("T_1", "T1", "Ma")]}
      />
      <RidgeTable />
      <p>{p("sweet.history")}</p>
      <p>{p("sweet.chance")}</p>
      <Linked text={p("sweet.link_chaos")} exhibit="chaos" />
    </>
  );
}

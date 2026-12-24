/**
 * The text below the play of the day longer than the year: `MercuryModel`, `MercuryComputed`,
 * `MercuryTrick`.
 *
 * Apart from `mercury-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `mercury-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TurnsView } from "./mercury-views";
import { dayYears, PLANETS } from "./simulate/mercury";

type PlanetName = keyof typeof PLANETS;
const PLANET_NAMES = Object.keys(PLANETS) as PlanetName[];
/** Below so many days a time is told in hours. */
const HOURS_BELOW_D = 2;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.mercury.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.mercury.${key}`), symbol };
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

export function MercuryModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`D = \frac{T}{|n - 1|}`}
        reads={p("model.day")}
        symbols={[symbol("D", "D", "d"), symbol("T", "T", "d"), symbol("n", "n")]}
      />
      <p>{p("model.day_numbers")}</p>
      <Equation
        tex={String.raw`H = H_0 + 360^\circ \cdot n\,\frac{t}{T} - \nu`}
        reads={p("model.angle")}
        symbols={[
          symbol("H", "H", "°"),
          symbol("H_0", "H0", "°"),
          symbol("n", "n"),
          symbol("t", "t", "d"),
          symbol("T", "T", "d"),
          symbol(String.raw`\nu`, "nu", "°"),
        ]}
      />
      <Equation
        tex={String.raw`r = \sqrt{\frac{a\,b}{n}}\,, \qquad b = a\,\sqrt{1 - e^2}`}
        reads={p("model.still")}
        symbols={[
          symbol("r", "r", "km"),
          symbol("a", "a", "km"),
          symbol("b", "b", "km"),
          symbol("n", "n"),
          symbol("e", "e"),
        ]}
      />
      <p>{p("model.still_numbers")}</p>
      <p>{p("model.limit")}</p>
      <Linked text={p("model.why")} exhibit="moonbrake" />
    </>
  );
}

export function MercuryComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} E - e\,\sin E &= 2\pi\,\frac{t}{T} \\ \tan\frac{\nu}{2} &= \sqrt{\frac{1 + e}{1 - e}}\,\tan\frac{E}{2} \end{aligned}`}
        reads={p("computed.kepler")}
        symbols={[
          symbol("E", "E", "rad"),
          symbol("e", "e"),
          symbol("t", "t", "d"),
          symbol("T", "T", "d"),
          symbol(String.raw`\nu`, "nu", "°"),
        ]}
      />
      <Linked text={p("computed.areas")} exhibit="areas" />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** Four planets side by side: one turn, a year, and from noon to noon. */
function PlanetsTable() {
  const { p } = useWords();
  const locale = useLocale();
  const time = (days: number) =>
    days < HOURS_BELOW_D
      ? `${formatNumber(days * 24, 2, locale)} ${p("table.hours")}`
      : `${formatNumber(days, days < 100 ? 1 : 0, locale)} ${p("table.days")}`;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-caption text-muted">
          <tr>
            {["planet", "turn", "year", "day"].map((key) => (
              <th key={key} className="py-1 pr-3 font-normal">
                {p(`table.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PLANET_NAMES.map((name) => {
            const { year_d, turns } = PLANETS[name];
            const day = dayYears(turns);
            return (
              <tr key={name} className="border-t border-subtle">
                <td className="py-1 pr-3">{p(`planets.${name}`)}</td>
                <td className="py-1 pr-3">{time(year_d / Math.abs(turns))}</td>
                <td className="py-1 pr-3">{time(year_d)}</td>
                <td className="py-1 pr-3">{day === null ? "—" : time(day * year_d)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function MercuryTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.two")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TurnsView />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.near")}</p>
      <p>{p("sweet.answer")}</p>
      <PlanetsTable />
      <p>{p("sweet.history")}</p>
    </>
  );
}

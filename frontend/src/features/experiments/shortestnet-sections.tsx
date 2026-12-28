/**
 * The text below the play of the shortest network: `ShortestnetModel`, `ShortestnetComputed`, `ShortestnetTrick`.
 *
 * Apart from `shortestnet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `shortestnet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { wirings } from "./simulate/shortestnet";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.shortestnet.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.shortestnet.${key}`), symbol };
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

/** The numbers of towns whose networks the table counts. */
const COUNTED = [3, 4, 6, 8, 10, 12] as const;

/** How fast the number of possible networks grows with the towns. */
function WiringsTable() {
  const { p } = useWords();
  const locale = useLocale();
  return (
    <figure className="space-y-1" data-no-dock>
      <table className="mx-auto tabular-nums">
        <thead>
          <tr className="text-right">
            <th className="pr-6 font-normal">{p("table.towns")}</th>
            <th className="font-normal">{p("table.ways")}</th>
          </tr>
        </thead>
        <tbody>
          {COUNTED.map((towns) => (
            <tr key={towns} className="text-right">
              <td className="pr-6">{towns}</td>
              <td>{formatNumber(wirings(towns), 0, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-center text-caption text-muted">{p("table.caption")}</figcaption>
    </figure>
  );
}

export function ShortestnetModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`L = d + 2\sqrt{(a - d)^2 + c^2}`}
        reads={p("model.length")}
        symbols={[symbol("L", "L", "km"), symbol("d", "d", "km"), symbol("a", "a", "km"), symbol("c", "c", "km")]}
      />
      <p>{p("model.pull")}</p>
      <Equation
        tex={String.raw`2\cos\theta = 1`}
        reads={p("model.balance")}
        symbols={[symbol(String.raw`\theta`, "theta", "°")]}
      />
      <p>{p("model.film")}</p>
      <p>{p("model.two")}</p>
      <Linked text={p("model.link_film")} exhibit="film" />
    </>
  );
}

export function ShortestnetComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`d_0 = a - \frac{c}{\sqrt{3}}`}
        reads={p("computed.rest")}
        symbols={[symbol("d_0", "d0", "km"), symbol("a", "a", "km"), symbol("c", "c", "km")]}
      />
      <Equation
        tex={String.raw`L_0 = l + \sqrt{3}\,k`}
        reads={p("computed.shortest")}
        symbols={[symbol("L_0", "L0", "km"), symbol("l", "l", "km"), symbol("k", "k", "km")]}
      />
      <p>{p("computed.numbers")}</p>
      <Equation
        tex={String.raw`\frac{dd}{dt} = v\,(2\cos\theta - 1)`}
        reads={p("computed.pace")}
        symbols={[
          symbol("d", "d", "km"),
          symbol("t", "t", "s"),
          symbol("v", "v", "km/s"),
          symbol(String.raw`\theta`, "theta", "°"),
        ]}
      />
      <p>{p("computed.many")}</p>
      <Equation
        tex={String.raw`Z = 1 \cdot 3 \cdot 5 \cdots (2n - 5)`}
        reads={p("computed.count")}
        symbols={[symbol("Z", "Z"), symbol("n", "n")]}
      />
      <WiringsTable />
      <p>{p("computed.hard")}</p>
      <Linked text={p("computed.link_salesman")} exhibit="salesman" />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ShortestnetTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.nudge")}</p>
      <p>{p("sweet.price")}</p>
      <p>{p("sweet.most")}</p>
      <Linked text={p("sweet.link_honeycomb")} exhibit="honeycomb" />
    </>
  );
}

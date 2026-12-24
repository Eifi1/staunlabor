/**
 * The text below the play of the snow house: `IglooModel`, `IglooComputed`,
 * `IglooTrick`.
 *
 * Apart from `igloo-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `igloo-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Measured in snow houses people lived in, °C: outside, in the entrance's well, on the platform, in the middle, under
 *  the roof. Mathiassen 1928 and Stefánsson 1944, as Kershaw, Scott and Welch list them (Arctic 49, 1996, table 1);
 *  `test_experiment_igloo.py` holds the same rows. */
const MEASURED: readonly { key: string; celsius: readonly (number | null)[] }[] = [
  { key: "stefansson", celsius: [-45.6, -40, -6.7, 2.8, 13.9] },
  { key: "bare", celsius: [-41, -7, -1, 4, null] },
  { key: "rooms", celsius: [-34, -6, -3.1, 1.6, null] },
  { key: "skins", celsius: [-30, 0.5, 5.2, 9.8, null] },
];
const PLACES = ["outside", "door", "platform", "middle", "roof"];

/** The page's words, and a symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.igloo.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.igloo.${key}`), symbol };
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

/** What was measured from the entrance to the roof in four houses. */
function MeasuredTable() {
  const { p } = useWords();
  const locale = useLocale();
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto w-full max-w-xl text-sm tabular-nums">
        <caption className="pb-1 text-caption text-muted">{p("measured.caption")}</caption>
        <thead className="text-left text-caption text-muted">
          <tr>
            <th className="py-1 pr-3 font-normal">{p("measured.house")}</th>
            {PLACES.map((place) => (
              <th key={place} className="py-1 pr-3 font-normal">
                {p(`measured.${place}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MEASURED.map(({ key, celsius }) => (
            <tr key={key} className="border-t border-subtle">
              <td className="py-1 pr-3">{p(`measured.${key}`)}</td>
              {celsius.map((c, k) => (
                <td key={PLACES[k]} className="py-1 pr-3 whitespace-nowrap">
                  {c === null ? "–" : `${formatNumber(c, 1, locale)} °C`}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function IglooModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.air")}</p>
      <Equation
        tex={String.raw`k = 0.138 - 1.01\,\varrho + 3.233\,\varrho^2`}
        reads={p("model.conductivity")}
        symbols={[symbol("k", "k", "W/(m·K)"), symbol(String.raw`\varrho`, "rho", "g/cm³")]}
      />
      <p>{p("model.balance")}</p>
      <Equation
        tex={String.raw`Q = \frac{T_\mathrm{i} - T_\mathrm{a}}{R_\mathrm{i} + R_\mathrm{s} + R_\mathrm{a}}`}
        reads={p("model.flow")}
        symbols={[
          symbol("Q", "Q", "W"),
          symbol(String.raw`T_\mathrm{i}`, "Ti", "°C"),
          symbol(String.raw`T_\mathrm{a}`, "Ta", "°C"),
          symbol(String.raw`R_\mathrm{i},\ R_\mathrm{a}`, "Ria", "K/W"),
          symbol(String.raw`R_\mathrm{s}`, "Rs", "K/W"),
        ]}
      />
      <p>{p("model.people")}</p>
      <p>{p("model.melting")}</p>
      <Equation
        tex={String.raw`T_\mathrm{max} = R_\mathrm{i}\,Q`}
        reads={p("model.most")}
        symbols={[
          symbol(String.raw`T_\mathrm{max}`, "Tmax", "°C"),
          symbol(String.raw`R_\mathrm{i}`, "Ri", "K/W"),
          symbol("Q", "Q", "W"),
        ]}
      />
      <p>{p("model.glaze")}</p>
      <p>{p("model.entrance")}</p>
      <MeasuredTable />
      <p>{p("model.vent")}</p>
      <Linked text={p("model.thermos")} exhibit="thermos" />
      <Linked text={p("model.cellar")} exhibit="cellar" />
    </>
  );
}

export function IglooComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`R_\mathrm{s} = \frac{1}{2\pi k}\left(\frac{1}{r_1} - \frac{1}{r_2}\right)`}
        reads={p("computed.shell")}
        symbols={[
          symbol(String.raw`R_\mathrm{s}`, "Rs", "K/W"),
          symbol("k", "k", "W/(m·K)"),
          symbol("r_1", "r1", "m"),
          symbol("r_2", "r2", "m"),
        ]}
      />
      <p>{p("computed.films")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}d}{\mathrm{d}t} = -\frac{Q - Q_0(d)}{\varrho\,L\,A}`}
        reads={p("computed.melt")}
        symbols={[
          symbol("d", "d", "m"),
          symbol("t", "t", "s"),
          symbol("Q", "Q", "W"),
          symbol("Q_0(d)", "Q0", "W"),
          symbol(String.raw`\varrho`, "rho_kg", "kg/m³"),
          symbol("L", "L", "J/kg"),
          symbol("A", "A", "m²"),
        ]}
      />
      <p>{p("computed.real")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.myth")}</p>
    </>
  );
}

export function IglooTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.stop")}</p>
    </>
  );
}

/**
 * The text below the play of what a lightning rod protects:
 * `LightningrodModel`, `LightningrodComputed`, `LightningrodTrick`.
 *
 * Apart from `lightningrod-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `lightningrod-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CLASSES } from "./simulate/lightningrod";

/** The page's words, and a symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.lightningrod.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.lightningrod.${key}`), symbol };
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

/** The standard's four levels: the ball, the least current it stands for, and the share of flashes above that. */
function LevelTable() {
  const { p } = useWords();
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto w-full max-w-xl text-sm tabular-nums">
        <caption className="pb-1 text-caption text-muted">{p("levels.caption")}</caption>
        <thead className="text-left text-caption text-muted">
          <tr>
            <th className="py-1 pr-3 font-normal">{p("levels.level")}</th>
            <th className="py-1 pr-3 font-normal">{p("levels.radius")}</th>
            <th className="py-1 pr-3 font-normal">{p("levels.current")}</th>
            <th className="py-1 font-normal">{p("levels.share")}</th>
          </tr>
        </thead>
        <tbody>
          {CLASSES.map(([name, radius, current, share]) => (
            <tr key={name} className="border-t border-subtle">
              <td className="py-1 pr-3">{name}</td>
              <td className="py-1 pr-3">{radius} m</td>
              <td className="py-1 pr-3">{current} kA</td>
              <td className="py-1">{share} %</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LightningrodModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.leader")}</p>
      <p>{p("model.ball")}</p>
      <Equation
        tex={String.raw`r = 10\,I^{0.65}`}
        reads={p("model.current")}
        symbols={[symbol("r", "r", "m"), symbol("I", "I", "kA")]}
      />
      <LevelTable />
      <Equation
        tex={String.raw`p = r - \sqrt{r^2 - \left(\tfrac{d}{2}\right)^2}`}
        reads={p("model.sag")}
        symbols={[symbol("p", "p", "m"), symbol("r", "r", "m"), symbol("d", "d", "m")]}
      />
      <p>{p("model.sag_numbers")}</p>
      <Equation
        tex={String.raw`a = \sqrt{2\,r\,t - t^2}`}
        reads={p("model.reach")}
        symbols={[symbol("a", "a", "m"), symbol("r", "r", "m"), symbol("t", "t", "m")]}
      />
      <p>{p("model.attract")}</p>
      <p>{p("model.after")}</p>
      <Linked text={p("model.car")} exhibit="cage" />
      <Linked text={p("model.thunder")} exhibit="thunder" />
    </>
  );
}

export function LightningrodComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.section")}</p>
      <Equation
        tex={String.raw`y(x) = \max_i \Bigl[\,t_i + \sqrt{r^2 - (x - x_i)^2}\,\Bigr]`}
        reads={p("computed.rest")}
        symbols={[
          symbol("y(x)", "y", "m"),
          symbol("x", "x", "m"),
          symbol("x_i,\\ t_i", "ti", "m"),
          symbol("r", "r", "m"),
        ]}
      />
      <Equation
        tex={String.raw`s = \frac{b_1}{b}`}
        reads={p("computed.share")}
        symbols={[symbol("s", "s"), symbol("b_1", "broof", "m"), symbol("b", "b", "m")]}
      />
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.real")}</p>
    </>
  );
}

export function LightningrodTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.study")}</p>
    </>
  );
}

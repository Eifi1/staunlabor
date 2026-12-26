/**
 * The text below the play of the pop in the ear: `EarpopModel`, `EarpopComputed`, `EarpopTrick`.
 *
 * Apart from `earpop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `earpop-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { OneWayChart } from "./earpop-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Ride } from "./simulate/earpop";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.earpop.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.earpop.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function EarpopTrick({ start }: { start: Ride | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.valve")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <OneWayChart ride={start} />
        </figure>
      )}
      <p>{p("sweet.people")}</p>
      <p>{p("sweet.water")}</p>
    </>
  );
}

export function EarpopModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.room")}</p>
      <Equation
        tex={String.raw`F = (p_\mathrm{m} - p)\,A`}
        reads={p("model.push")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(String.raw`p_\mathrm{m}`, "pm", "Pa"),
          symbol("p", "p", "Pa"),
          symbol("A", "A", "m²"),
        ]}
      />
      <Linked text={p("model.to_magdeburg")} to="magdeburg" />
      <Equation
        tex={String.raw`\begin{aligned} p_\mathrm{m} - p &= \Delta p_\mathrm{o} \\ \Rightarrow\ p_\mathrm{m} &= p + \Delta p_\mathrm{c} \end{aligned}`}
        reads={p("model.pop")}
        symbols={[
          symbol(String.raw`p_\mathrm{m}`, "pm", "hPa"),
          symbol("p", "p", "hPa"),
          symbol(String.raw`\Delta p_\mathrm{o}`, "opens", "hPa"),
          symbol(String.raw`\Delta p_\mathrm{c}`, "shuts", "hPa"),
        ]}
      />
      <p>{p("model.down")}</p>
      <p>{p("model.muffled")}</p>
    </>
  );
}

export function EarpopComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`p = p_0\left(1 - \frac{L\,h}{T_0}\right)^{k}`}
        reads={p("computed.air")}
        symbols={[
          symbol("p", "p", "hPa"),
          symbol("p_0", "p0", "hPa"),
          symbol("h", "h", "m"),
          symbol("T_0", "T0", "K"),
          symbol("L", "L", "K/m"),
          symbol("k", "k"),
        ]}
      />
      <Linked text={p("computed.to_mountain")} to="mountain" />
      <Equation
        tex={String.raw`n = \left\lfloor \frac{D - \Delta p_\mathrm{o}}{\Delta p_\mathrm{o} - \Delta p_\mathrm{c}} \right\rfloor + 1`}
        reads={p("computed.count")}
        symbols={[
          symbol("n", "n"),
          symbol("D", "D", "hPa"),
          symbol(String.raw`\Delta p_\mathrm{o}`, "opens", "hPa"),
          symbol(String.raw`\Delta p_\mathrm{c}`, "shuts", "hPa"),
        ]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.chamber")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

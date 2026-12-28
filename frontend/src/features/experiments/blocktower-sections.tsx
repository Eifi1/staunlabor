/**
 * The text below the block tower's play: `BlocktowerModel`, `BlocktowerComputed`, `BlocktowerTrick`.
 *
 * Apart from `blocktower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `blocktower-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HoldChart } from "./blocktower-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/blocktower";

const BACK = String.raw`\eta_\downarrow`;
const INTO = String.raw`\eta_\uparrow`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.blocktower.symbols.${key}`),
    unit,
  });
  const raised = [symbol("m", "m", "kg"), symbol("g", "g", "m/s²"), symbol("h", "h", "m")];
  return { p: (key: string) => t(`experiments.blocktower.${key}`), symbol, raised };
}

export function BlocktowerModel() {
  const { p, symbol, raised } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation tex={String.raw`E = m\,g\,h`} reads={p("model.energy")} symbols={[symbol("E", "E", "J"), ...raised]} />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} E_\text{in} &= \frac{E}{\eta_\uparrow} \\ E_\text{out} &= \eta_\downarrow\,E \end{aligned}`}
        reads={p("model.losses")}
        symbols={[
          symbol(String.raw`E_\text{in}`, "Ein", "J"),
          symbol(String.raw`E_\text{out}`, "Eout", "J"),
          symbol("E", "E", "J"),
          symbol(INTO, "up"),
          symbol(BACK, "down"),
        ]}
      />
      <p>{p("model.tower")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function BlocktowerComputed() {
  const { p, symbol, raised } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`t = \frac{\eta_\downarrow\,m\,g\,h}{P}`}
        reads={p("computed.time")}
        symbols={[symbol("t", "t", "s"), symbol(BACK, "down"), ...raised, symbol("P", "P", "W")]}
      />
      <Equation
        tex={String.raw`N = \left\lceil \frac{T}{t} \right\rceil`}
        reads={p("computed.needed")}
        symbols={[symbol("N", "N"), symbol("T", "T", "s"), symbol("t", "t", "s")]}
      />
      <p>{p("computed.assumed")}</p>
    </>
  );
}

/** The answer, what a kilogram holds at each height beside a battery's cell, and why a lake does what a tower cannot. */
export function BlocktowerTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "reservoir" | "pedal" | "craneload") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HoldChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`h = \frac{e}{g}`}
        reads={p("sweet.height")}
        symbols={[symbol("h", "h", "m"), symbol("e", "e", "J/kg"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("sweet.lake")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.links")} {link("reservoir")}, {link("pedal")}, {link("craneload")}
      </p>
    </>
  );
}

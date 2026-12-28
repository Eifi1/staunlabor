/**
 * The text below the electromagnet's play: `ElectromagnetModel`, `ElectromagnetComputed`, `ElectromagnetTrick`.
 *
 * Apart from `electromagnet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `electromagnet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PullChart } from "./electromagnet-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/electromagnet";

const MU0 = String.raw`\mu_0`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.electromagnet.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.electromagnet.${key}`), symbol };
}

export function ElectromagnetModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`N I = H L + \frac{2g\,B}{\mu_0}`}
        reads={p("model.loop")}
        symbols={[
          symbol("N", "N"),
          symbol("I", "I", "A"),
          symbol("H", "H", "A/m"),
          symbol("L", "L", "m"),
          symbol("g", "g", "m"),
          symbol("B", "B", "T"),
          symbol(MU0, "mu0", "N/A²"),
        ]}
      />
      <p>{p("model.gap")}</p>
      <Equation
        tex={String.raw`B = \frac{H}{\alpha + \beta H}`}
        reads={p("model.steel")}
        symbols={[
          symbol("B", "B", "T"),
          symbol("H", "H", "A/m"),
          symbol(String.raw`\alpha`, "alpha", "A/(m·T)"),
          symbol(String.raw`\beta`, "beta", "1/T"),
        ]}
      />
      <Equation
        tex={String.raw`F = 2 \cdot \frac{B^2 A}{2\mu_0}`}
        reads={p("model.pull")}
        symbols={[symbol("F", "F", "N"), symbol("B", "B", "T"), symbol("A", "A", "m²"), symbol(MU0, "mu0", "N/A²")]}
      />
      <p>{p("model.real")}</p>
    </>
  );
}

export function ElectromagnetComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <p>{p("computed.body")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

function Answer() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <Equation
        tex={String.raw`\frac{F}{2A} = \frac{B^2}{2\mu_0}`}
        reads={p("sweet.pressure")}
        symbols={[symbol("F", "F", "N"), symbol("A", "A", "m²"), symbol("B", "B", "T"), symbol(MU0, "mu0", "N/A²")]}
      />
      <p>{p("sweet.beyond")}</p>
    </>
  );
}

function Heat() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.heat")}</p>
      <Equation
        tex={String.raw`P = \frac{\rho\,l\,(N I)^2}{A_\text{Cu}}`}
        reads={p("sweet.heat_reads")}
        symbols={[
          symbol("P", "P", "W"),
          symbol(String.raw`\rho`, "rho", "Ω·m"),
          symbol("l", "l", "m"),
          symbol("N", "N"),
          symbol("I", "I", "A"),
          symbol(String.raw`A_\text{Cu}`, "ACu", "m²"),
        ]}
      />
    </>
  );
}

// Kept as they are while the car hangs or falls: set anew with every frame, their formulas would be too.
const ANSWER = <Answer />;
const HEAT = <Heat />;

/** What more current brings and where it ends, the pull over the current, and what the current costs. */
export function ElectromagnetTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "domains" | "magnetswitch" | "coil") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      {ANSWER}
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PullChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.pull_caption")}</figcaption>
        </figure>
      )}
      {HEAT}
      <p>
        {p("sweet.links")} {link("domains")}, {link("magnetswitch")}, {link("coil")}
      </p>
    </>
  );
}

/**
 * The text below the play of the string of lights with a gap: `LightstringModel`, `LightstringComputed`, `LightstringTrick`.
 *
 * Apart from `lightstring-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `lightstring-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/lightstring";
import { VoltageChart } from "./lightstring-views";

const LEFT_V = String.raw`U_\text{L}`;
const LEFT_A = String.raw`I_\text{L}`;
const BRIDGE = String.raw`R_\text{B}`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.lightstring.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.lightstring.${key}`), symbol };
}

export function LightstringModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`U = n\,U_0`}
        reads={p("model.row")}
        symbols={[symbol("U", "U", "V"), symbol("n", "n"), symbol("U_0", "U0", "V")]}
      />
      <Equation
        tex={String.raw`I = \frac{n\,P}{U}`}
        reads={p("model.power")}
        symbols={[symbol("I", "I", "A"), symbol("n", "n"), symbol("P", "P", "W"), symbol("U", "U", "V")]}
      />
      <Equation
        tex={String.raw`I_\text{p} = (n-k)\,\frac{P}{U}`}
        reads={p("model.beside")}
        symbols={[
          symbol(String.raw`I_\text{p}`, "Ip", "A"),
          symbol("n", "n"),
          symbol("k", "k"),
          symbol("P", "P", "W"),
          symbol("U", "U", "V"),
        ]}
      />
      <p>{p("model.real")}</p>
    </>
  );
}

export function LightstringComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`I_\text{L} = I\left(\frac{U_\text{L}}{U_0}\right)^{0.6}`}
        reads={p("computed.current")}
        symbols={[
          symbol(LEFT_A, "IL", "A"),
          symbol("I", "I", "A"),
          symbol(LEFT_V, "UL", "V"),
          symbol("U_0", "U0", "V"),
        ]}
      />
      <Equation
        tex={String.raw`(n-k)\,U_\text{L} + k\,R_\text{B}\,I_\text{L} = U`}
        reads={p("computed.bridge")}
        symbols={[
          symbol("n", "n"),
          symbol("k", "k"),
          symbol(LEFT_V, "UL", "V"),
          symbol(BRIDGE, "RB", "Ω"),
          symbol(LEFT_A, "IL", "A"),
          symbol("U", "U", "V"),
        ]}
      />
      <p>{p("computed.limits")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, the bridge, and what the lamps left pay for it. */
export function LightstringTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "inrush" | "solar" | "fuse") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.skin")}</p>
      <Equation
        tex={String.raw`U_\text{L} = \frac{U}{n-k}`}
        reads={p("sweet.volts")}
        symbols={[symbol(LEFT_V, "UL", "V"), symbol("U", "U", "V"), symbol("n", "n"), symbol("k", "k")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L &= \left(\frac{U_\text{L}}{U_0}\right)^{3.4} \\ D &= \left(\frac{U_\text{L}}{U_0}\right)^{-16} \end{aligned}`}
        reads={p("sweet.powers")}
        symbols={[symbol("L", "L"), symbol("D", "D"), symbol(LEFT_V, "UL", "V"), symbol("U_0", "U0", "V")]}
      />
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <VoltageChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.string")}</p>
      <p>{p("sweet.next")}</p>
      <p>{p("sweet.pulled")}</p>
      <p>
        {p("sweet.links")} {link("inrush")}, {link("solar")}, {link("fuse")}
      </p>
    </>
  );
}

/**
 * The text below the play of the wheel half as fast as its jet: `PeltonModel`, `PeltonComputed`, `PeltonTrick`.
 *
 * Apart from `pelton-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `pelton-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./pelton-views";
import type { Wheel } from "./simulate/pelton";

const TEX = { rho: String.raw`\rho`, theta: String.raw`\theta`, eta: String.raw`\eta` } as const;

/** The page's words and a symbol's line in a legend. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (key: string, unit?: string, tex: string = key) => ({
    tex,
    meaning: t(`experiments.pelton.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.pelton.${key}`), symbol };
}

/** Where to read on: what cannot be slowed to a stop, and where the water comes from. */
function Neighbours() {
  const { t, p } = useWords();
  const links: [Exhibit, string][] = [
    ["windturbine", "to_windturbine"],
    ["reservoir", "to_reservoir"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function PeltonModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} w_\parallel &= u + k\,(v - u)\cos\theta \\ w_\perp &= k\,(v - u)\sin\theta \end{aligned}`}
        reads={p("model.after")}
        symbols={[
          symbol("wpar", "m/s", String.raw`w_\parallel`),
          symbol("wperp", "m/s", String.raw`w_\perp`),
          symbol("u", "m/s"),
          symbol("v", "m/s"),
          symbol("k"),
          symbol("theta", "°", TEX.theta),
        ]}
      />
      <p>{p("model.after_numbers")}</p>
      <Equation
        tex={String.raw`F = \rho\,Q\,(v - u)\,(1 - k\cos\theta)`}
        reads={p("model.push")}
        symbols={[
          symbol("F", "N"),
          symbol("rho", "kg/m³", TEX.rho),
          symbol("Q", "m³/s"),
          symbol("v", "m/s"),
          symbol("u", "m/s"),
          symbol("k"),
          symbol("theta", "°", TEX.theta),
        ]}
      />
      <Equation
        tex={String.raw`P = F\,u \;\propto\; u\,(v - u), \qquad u_\text{best} = \frac{v}{2}`}
        reads={p("model.power")}
        symbols={[
          symbol("P", "W"),
          symbol("F", "N"),
          symbol("u", "m/s"),
          symbol("v", "m/s"),
          symbol("ubest", "m/s", String.raw`u_\text{best}`),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\eta + \frac{w^2}{v^2} + (1 - k^2)\,\frac{(v - u)^2}{v^2} = 1`}
        reads={p("model.account")}
        symbols={[
          symbol("eta", undefined, TEX.eta),
          symbol("w", "m/s"),
          symbol("v", "m/s"),
          symbol("u", "m/s"),
          symbol("k"),
        ]}
      />
      <p>{p("model.account_numbers")}</p>
      <p>{p("model.real")}</p>
      <Neighbours />
    </>
  );
}

export function PeltonComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.order")}</p>
      <Equation
        tex={String.raw`v = \sqrt{2\,g\,H}, \qquad Q = \frac{\pi\,d^2}{4}\,v`}
        reads={p("computed.jet")}
        symbols={[symbol("v", "m/s"), symbol("g", "m/s²"), symbol("H", "m"), symbol("Q", "m³/s"), symbol("d", "m")]}
      />
      <Equation
        tex={String.raw`D = \frac{60\cdot 0.46\,v}{\pi\,n}`}
        reads={p("computed.circle")}
        symbols={[symbol("D", "m"), symbol("v", "m/s"), symbol("n", "1/min")]}
      />
      <p>{p("computed.free")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PeltonTrick({ start }: { start: Wheel | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.push")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}

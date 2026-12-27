/**
 * The text below the flush's play: `FlushModel`, `FlushComputed`, `FlushTrick`.
 * The page holds the state and the play, `flush-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LevelChart } from "./flush-views";
import type { Flush } from "./simulate/flush";

/** The valve that lets the same water in too slowly, mm. */
export const SLOW_MM = 40;

/** The page's words, and the symbols several equations share. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.flush.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.flush.${key}`),
    symbol,
    g: symbol("g", "g", "m/s²"),
    water: symbol("V", "V", "m³"),
    drain: symbol("a", "a", "m³/s"),
    share: symbol("s", "s"),
    tap: symbol("w", "w", "m³/s"),
    most: symbol("w_0", "w0", "m³/s"),
    bore: symbol("d", "d", "m"),
    above: symbol("y", "y", "m"),
    missing: symbol("m", "m", "m"),
    band: symbol("b", "b", "m"),
  };
}

export function FlushModel() {
  const { p, symbol, g, water, drain, share, tap, bore, above } = useWords();
  const poured = symbol("q", "q", "m³/s");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`q = \frac{\pi D^2}{4}\,\sqrt{2\,g\,h}`}
        reads={p("model.pour")}
        symbols={[poured, symbol("D", "D", "m"), g, symbol("h", "h", "m")]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}V}{\mathrm{d}t} = q + s\,w - a`}
        reads={p("model.balance")}
        symbols={[water, symbol("t", "t", "s"), poured, share, tap, drain]}
      />
      <Equation
        tex={String.raw`a = \left(\tfrac{2}{3}\right)^{3/2} \sqrt{g}\;d\;y^{3/2}`}
        reads={p("model.spill")}
        symbols={[drain, g, bore, above]}
      />
      <Equation
        tex={String.raw`a = \frac{\pi d^2}{4}\,\sqrt{\frac{2\,g\,(y + H)}{\zeta}}`}
        reads={p("model.draw")}
        symbols={[drain, bore, g, above, symbol("H", "H", "m"), symbol(String.raw`\zeta`, "zeta")]}
      />
      <p>{p("model.stop")}</p>
    </>
  );
}

export function FlushComputed() {
  const { p, symbol, water, share, tap, most, above, missing, band } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`V = \beta\,(y + y_0)^2`}
        reads={p("computed.bowl")}
        symbols={[water, symbol(String.raw`\beta`, "beta", "m"), above, symbol("y_0", "y0", "m")]}
      />
      <Equation
        tex={String.raw`w = w_0 \cdot \min\!\left(1,\ \frac{m}{b}\right)`}
        reads={p("computed.float")}
        symbols={[tap, most, missing, band]}
      />
      <Equation
        tex={String.raw`\begin{gathered} m = b\,e^{-t/\tau}, \\[0.4em] \tau = \frac{b\,A}{(1 - s)\,w_0} \end{gathered}`}
        reads={p("computed.closing")}
        symbols={[
          missing,
          band,
          symbol("t", "t_last", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("A", "A", "m²"),
          share,
          most,
        ]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FlushTrick({ start }: { start: Flush | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const slow = useMemo(() => start && { ...start, valve_mm: SLOW_MM }, [start]);
  const link = (exhibit: "siphon" | "governor") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {start && slow && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LevelChart quick={start} slow={slow} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.twice")}</p>
      <p>{p("sweet.maker")}</p>
      <p>
        {p("sweet.siphon")} {link("siphon")}
      </p>
      <p>
        {p("sweet.governor")} {link("governor")}
      </p>
    </>
  );
}

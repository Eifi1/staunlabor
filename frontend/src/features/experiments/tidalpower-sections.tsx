/**
 * The text below the tidal power station's play: `TidalpowerModel`, `TidalpowerComputed`, `TidalpowerTrick`.
 * The page holds the state and the play, `tidalpower-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Plant } from "./simulate/tidalpower";
import { WaitChart } from "./tidalpower-views";

/** The page's words, and the symbols several equations share. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.tidalpower.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.tidalpower.${key}`),
    symbol,
    rho: symbol(String.raw`\rho`, "rho", "kg/m³"),
    g: symbol("g", "g", "m/s²"),
    area: symbol("A", "A", "m²"),
    range: symbol("R", "R", "m"),
    flow: symbol("Q", "Q", "m³/s"),
    head: symbol("H", "H", "m"),
    rated: symbol("H_0", "H0", "m"),
    most: symbol("Q_0", "Q0", "m³/s"),
    time: symbol("t", "t", "s"),
  };
}

export function TidalpowerModel() {
  const { p, symbol, rho, g, area, range, flow, head, rated, most, time } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`W = \tfrac{1}{2}\,\rho\,g\,A\,R^2`}
        reads={p("model.energy")}
        symbols={[symbol("W", "W", "J"), rho, g, area, range]}
      />
      <Equation
        tex={String.raw`P = \eta\,\rho\,g\,Q\,H`}
        reads={p("model.power")}
        symbols={[symbol("P", "P", "W"), symbol(String.raw`\eta`, "eta"), rho, g, flow, head]}
      />
      <Equation
        tex={String.raw`Q = Q_0 \cdot \min\!\left(\sqrt{\frac{H}{H_0}},\ \frac{H_0}{H}\right)`}
        reads={p("model.turbines")}
        symbols={[flow, most, head, rated]}
      />
      <Equation
        tex={String.raw`A\,\frac{\mathrm{d}z}{\mathrm{d}t} = -Q`}
        reads={p("model.basin")}
        symbols={[area, symbol("z", "z", "m"), time, flow]}
      />
    </>
  );
}

export function TidalpowerComputed() {
  const { p, symbol, range, flow, head, rated, most, time } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`z_\mathrm{sea} = \frac{R}{2}\,\cos\frac{2\pi t}{T}`}
        reads={p("computed.sea")}
        symbols={[symbol(String.raw`z_\mathrm{sea}`, "zsea", "m"), range, time, symbol("T", "T", "s")]}
      />
      <Equation
        tex={String.raw`Q = -\left(k + \frac{Q_0}{\sqrt{H_0}}\right)\sqrt{-H}`}
        reads={p("computed.filling")}
        symbols={[flow, symbol("k", "k", "m³/(s·√m)"), most, rated, head]}
      />
      <p>{p("computed.rance")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TidalpowerTrick({ start }: { start: Plant | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const small = useMemo(() => start && { ...start, range_m: start.range_m / 2 }, [start]);
  const link = (exhibit: "tides" | "fundy" | "reservoir") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {start && small && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaitChart large={start} small={small} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.square")}</p>
      <p>{p("sweet.clock")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.tides")} {link("tides")}
      </p>
      <p>
        {p("sweet.fundy")} {link("fundy")}
      </p>
      <p>
        {p("sweet.reservoir")} {link("reservoir")}
      </p>
    </>
  );
}

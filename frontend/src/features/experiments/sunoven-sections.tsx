/**
 * The text below the solar cooker's play: `SunovenModel`, `SunovenComputed`, `SunovenTrick`.
 *
 * Apart from `sunoven-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `sunoven-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Cooker } from "./simulate/sunoven";
import { BalanceChart } from "./sunoven-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.sunoven.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.sunoven.${key}`), symbol };
}

export function SunovenModel() {
  const { p, symbol } = useWords();
  const [power, heat, loss] = [symbol("P", "P", "W"), symbol("C", "C", "J/K"), symbol("k", "k", "W/K")];
  const [now, air] = [symbol("T", "T", "°C"), symbol("T_a", "Ta", "°C")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`P = s\,G\,\frac{\pi D^2}{4}`}
        reads={p("model.power")}
        symbols={[power, symbol("s", "s"), symbol("G", "G", "W/m²"), symbol("D", "D", "m")]}
      />
      <p>{p("model.share")}</p>
      <Equation
        tex={String.raw`C\,\frac{dT}{dt} = P - k\,(T - T_a)`}
        reads={p("model.balance")}
        symbols={[heat, now, symbol("t", "t", "s"), power, loss, air]}
      />
      <Equation
        tex={String.raw`T_\text{max} = T_a + \frac{P}{k}`}
        reads={p("model.hottest")}
        symbols={[symbol(String.raw`T_\text{max}`, "Tmax", "°C"), air, power, loss]}
      />
      <p>{p("model.boil")}</p>
    </>
  );
}

export function SunovenComputed() {
  const { p, symbol } = useWords();
  const [heat, loss] = [symbol("C", "C", "J/K"), symbol("k", "k", "W/K")];
  const [top, air] = [symbol(String.raw`T_\text{max}`, "Tmax", "°C"), symbol("T_a", "Ta", "°C")];
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T(t) = {} & T_\text{max} \\ & - (T_\text{max} - T_0)\,e^{-k t/C} \end{aligned}`}
        reads={p("computed.way")}
        symbols={[symbol("T", "T", "°C"), symbol("t", "t", "s"), top, symbol("T_0", "T0", "°C"), loss, heat]}
      />
      <Equation
        tex={String.raw`t_\text{b} = \frac{C}{k}\,\ln\frac{T_\text{max} - T_a}{T_\text{max} - 100\,°\text{C}}`}
        reads={p("computed.time")}
        symbols={[symbol(String.raw`t_\text{b}`, "tb", "s"), heat, loss, top, air]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.hot")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SunovenTrick({ cooker }: { cooker: Cooker | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "pressurecooker" | "hotspot") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {cooker && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BalanceChart cooker={cooker} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.size")}</p>
      <p>{p("sweet.water")}</p>
      <p>
        {p("sweet.hotspot")} {link("hotspot")}
      </p>
      <p>
        {p("sweet.cooker")} {link("pressurecooker")}
      </p>
    </>
  );
}

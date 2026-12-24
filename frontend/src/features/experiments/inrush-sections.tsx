/**
 * The text below the bulb's play: `InrushModel`, `InrushComputed`, `InrushTrick`.
 *
 * Apart from `inrush-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `inrush-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LimitChart } from "./inrush-views";
import { chart, figures, type Setup } from "./simulate/inrush";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.inrush.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.inrush.${key}`), symbol };
}

/** The wire: its resistance, and what heats and cools it. */
function WireEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`R = R_0\left(\frac{T}{T_0}\right)^{1.214}`}
        reads={p("model.resistance")}
        symbols={[symbol("R", "R", "Ω"), symbol("R_0", "R0", "Ω"), symbol("T", "T", "K"), symbol("T_0", "T0", "K")]}
      />
      <Equation
        tex={String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = \frac{V^2}{R} - \sigma\,\varepsilon\,\delta A\,T^4`}
        reads={p("model.wire")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("c", "c", "J/(kg·K)"),
          symbol("V", "V", "V"),
          symbol(String.raw`\sigma`, "sigma", "W/(m²·K⁴)"),
          symbol(String.raw`\varepsilon`, "epsilon"),
          symbol(String.raw`\delta`, "delta"),
          symbol("A", "A", "m²"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.numbers")}</p>
    </>
  );
}

/** The thin place: heated harder, with less to warm; its steady heat, and its wear. */
function SpotEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.spot_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} d^2\,m\,c\,\frac{\mathrm{d}T_\mathrm{s}}{\mathrm{d}t} = {}&\frac{I^2\,R(T_\mathrm{s})}{d^2} \\ &- d\,\sigma\,\varepsilon\,\delta A\,T_\mathrm{s}^4 \end{aligned}`}
        reads={p("model.spot")}
        symbols={[
          symbol("d", "d"),
          symbol(String.raw`T_\mathrm{s}`, "Ts", "K"),
          symbol("I", "I", "A"),
          symbol("R", "Rs", "Ω"),
        ]}
      />
      <Equation
        tex={String.raw`T_\mathrm{s} = T\,d^{-3/3.86}`}
        reads={p("model.steady")}
        symbols={[symbol(String.raw`T_\mathrm{s}`, "Ts", "K"), symbol("T", "T", "K"), symbol("d", "d")]}
      />
      <Equation
        tex={String.raw`w = \exp\!\left[\frac{H}{R^*}\left(\frac{1}{T} - \frac{1}{T_\mathrm{s}}\right)\right]`}
        reads={p("model.wear")}
        symbols={[
          symbol("w", "w"),
          symbol("H", "H", "J/mol"),
          symbol("R^*", "Rgas", "J/(mol·K)"),
          symbol("T", "T", "K"),
          symbol(String.raw`T_\mathrm{s}`, "Ts", "K"),
        ]}
      />
      <p>{p("model.wear_numbers")}</p>
    </>
  );
}

export function InrushModel() {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <WireEquations />
      <SpotEquations />
      <p>{p("model.real")}</p>
      <p>
        {p("model.glow")} <TextLink href={exhibitEntry("glow").path}>{t("experiments.exhibits.glow.title")}</TextLink>
      </p>
    </>
  );
}

export function InrushComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`h = \min\!\left(\frac{t_\mathrm{e}}{1000},\ \frac{8\ \mathrm{K}}{|\dot T|_{\max}}\right)`}
        reads={p("computed.step")}
        symbols={[
          symbol("h", "h", "s"),
          symbol(String.raw`t_\mathrm{e}`, "te", "s"),
          symbol(String.raw`|\dot T|_{\max}`, "rate", "K/s"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function InrushTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  const drawn = useMemo(() => (start ? { points: chart(start), shown: figures(start) } : null), [start]);
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {drawn && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LimitChart points={drawn.points} shown={drawn.shown} />
          <figcaption className="text-center text-caption text-muted">{p("limit.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.gentle")}</p>
    </>
  );
}

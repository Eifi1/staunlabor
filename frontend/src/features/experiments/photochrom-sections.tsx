/**
 * The text below the darkening glasses' play: `PhotochromModel`, `PhotochromComputed`, `PhotochromTrick`.
 *
 * Apart from `photochrom-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `photochrom-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { WarmthChart } from "./photochrom-views";
import type { Lens } from "./simulate/photochrom";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.photochrom.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.photochrom.${key}`),
    symbol,
    open: symbol("x", "x"),
    balance: symbol(String.raw`x_\infty`, "xe"),
    opens: symbol("k_U", "kU", "1/s"),
    closes: symbol("k_T", "kT", "1/s"),
    warmth: symbol(String.raw`\theta`, "theta", "K"),
    kelvin: symbol("T", "T", "K"),
  };
}

export function PhotochromModel() {
  const { p, symbol, open, balance, opens, closes, warmth, kelvin } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\dot x = k_U\,(1 - x) - k_T\,x`}
        reads={p("model.rates")}
        symbols={[symbol(String.raw`\dot x`, "xdot", "1/s"), open, opens, closes]}
      />
      <Equation
        tex={String.raw`x_\infty = \frac{k_U}{k_U + k_T}`}
        reads={p("model.balance")}
        symbols={[balance, opens, closes]}
      />
      <Equation
        tex={String.raw`k_T = \frac{\ln 2}{t_h}\,e^{\theta\left(\frac{1}{T_0} - \frac{1}{T}\right)}`}
        reads={p("model.warmth")}
        symbols={[closes, symbol("t_h", "th", "s"), warmth, symbol("T_0", "T0", "K"), kelvin]}
      />
      <Equation
        tex={String.raw`L = L_0 \cdot 10^{-D\,x}`}
        reads={p("model.light")}
        symbols={[symbol("L", "L"), symbol("L_0", "L0"), symbol("D", "D"), open]}
      />
      <p>{p("model.dye")}</p>
      <p>{p("model.silver")}</p>
    </>
  );
}

export function PhotochromComputed() {
  const { p, symbol, open, balance, opens, closes, warmth, kelvin } = useWords();
  return (
    <>
      <p>{p("computed.numbers")}</p>
      <Equation
        tex={String.raw`x = x_\infty + (x_0 - x_\infty)\,e^{-(k_U + k_T)\,t}`}
        reads={p("computed.way")}
        symbols={[open, balance, symbol("x_0", "x0"), opens, closes, symbol("t", "t", "s")]}
      />
      <Equation
        tex={String.raw`\frac{1}{T'} = \frac{1}{T} + \frac{\ln 4}{\theta}`}
        reads={p("computed.quarter")}
        symbols={[symbol("T'", "Tq", "K"), kelvin, warmth]}
      />
      <p>{p("computed.collections")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PhotochromTrick({ lens }: { lens: Lens | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "glowstick" | "fluorescence") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {lens && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WarmthChart lens={lens} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.quarter")}</p>
      <p>{p("sweet.car")}</p>
      <p>
        {p("sweet.warmth")} {link("glowstick")}
      </p>
      <p>
        {p("sweet.uv")} {link("fluorescence")}
      </p>
    </>
  );
}

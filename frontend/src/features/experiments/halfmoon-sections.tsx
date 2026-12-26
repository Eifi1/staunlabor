/**
 * The text below the half moon's play: `HalfmoonModel`, `HalfmoonComputed`, `HalfmoonTrick`.
 *
 * Apart from `halfmoon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `halfmoon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GrainsView } from "./halfmoon-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.halfmoon.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.halfmoon.${key}`), symbol };
}

export function HalfmoonModel() {
  const { t, p, symbol } = useWords();
  const angle = symbol(String.raw`\alpha`, "alpha", "°");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`k = \frac{1 + \cos\alpha}{2}`}
        reads={p("model.lit")}
        symbols={[symbol("k", "k"), angle]}
      />
      <Equation
        tex={String.raw`K = \frac{\sin\alpha + (\pi - \alpha)\cos\alpha}{\pi}`}
        reads={p("model.chalk")}
        symbols={[symbol("K", "K"), symbol(String.raw`\alpha`, "alpha_rad", "rad")]}
      />
      <p>{p("model.chalk_numbers")}</p>
      <Equation
        tex={String.raw`M = 10^{-0.4\,\Delta m(\alpha)}`}
        reads={p("model.moon")}
        symbols={[symbol("M", "M"), symbol(String.raw`\Delta m`, "dm", "mag"), angle]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.surge_intro")}</p>
      <Equation
        tex={String.raw`Z = 1 + 0.35\left(1 - \frac{|\alpha|}{7^\circ}\right)`}
        reads={p("model.surge")}
        symbols={[symbol("Z", "Z"), angle]}
      />
      <p>{p("model.causes")}</p>
      <p>{p("model.left_out")}</p>
      <p>
        {p("model.phases")}{" "}
        <TextLink href={exhibitEntry("phases").path}>{t("experiments.exhibits.phases.title")}</TextLink>
      </p>
    </>
  );
}

export function HalfmoonComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\alpha = 360^\circ\,\frac{d}{S}`}
        reads={p("computed.phase")}
        symbols={[symbol(String.raw`\alpha`, "alpha", "°"), symbol("d", "d", "d"), symbol("S", "S", "d")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Delta m ={}& 2.9994\cdot10^{-2}\,\alpha \\ &- 1.6057\cdot10^{-4}\,\alpha^2 \\ &+ 3.1543\cdot10^{-6}\,\alpha^3 \\ &- 2.0667\cdot10^{-8}\,\alpha^4 \\ &+ 6.2553\cdot10^{-11}\,\alpha^5 \end{aligned}`}
        reads={p("computed.curve")}
        symbols={[symbol(String.raw`\Delta m`, "dm", "mag"), symbol(String.raw`\alpha`, "alpha_size", "°")]}
      />
      <p>{p("computed.two_curves")}</p>
      <Equation
        tex={String.raw`\begin{gathered} E = 10.76\cdot 10^{-0.4\,(m + 16.57)}, \\ m = -12.73 + \Delta m \end{gathered}`}
        reads={p("computed.lux")}
        symbols={[symbol("E", "E", "lx"), symbol("m", "m", "mag"), symbol(String.raw`\Delta m`, "dm", "mag")]}
      />
      <p>{p("computed.lux_numbers")}</p>
      <p>{p("computed.grains")}</p>
    </>
  );
}

export function HalfmoonTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <figure className="space-y-1">
          <GrainsView phase={0} label={p("view_full")} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.full")}</figcaption>
        </figure>
        <figure className="space-y-1">
          <GrainsView phase={-90} label={p("view_half")} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.half")}</figcaption>
        </figure>
      </div>
      <p>{p("sweet.own_shadow")}</p>
    </>
  );
}

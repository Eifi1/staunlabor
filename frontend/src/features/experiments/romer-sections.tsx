/**
 * The text below the late moon's play: `RomerModel`, `RomerComputed`, `RomerTrick`.
 *
 * Apart from `romer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `romer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { SumView } from "./romer-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.romer.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.romer.${key}`), symbol };
}

/** The clock at Jupiter and the light's way to the earth. */
function WayEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\frac{1}{T} = \frac{1}{T_\text{Io}} - \frac{1}{T_\text{J}}`}
        reads={p("model.shadow")}
        symbols={[
          symbol("T", "T", "h"),
          symbol(String.raw`T_\text{Io}`, "TIo", "h"),
          symbol(String.raw`T_\text{J}`, "TJ", "h"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} D^2 = R^2 + a^2 - 2\,R\,a\cos\varphi \\ \varphi = 360^\circ \cdot \frac{d}{S} \end{gathered}`}
        reads={p("model.way")}
        symbols={[
          symbol("D", "D", "m"),
          symbol("R", "R", "m"),
          symbol("a", "a", "m"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol("d", "d", "d"),
          symbol("S", "S", "d"),
        ]}
      />
    </>
  );
}

/** From the way to the lateness, and from the lateness to the speed. */
function LightEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\Delta t = \frac{D - (a - R)}{c}`}
        reads={p("model.late")}
        symbols={[
          symbol(String.raw`\Delta t`, "late", "s"),
          symbol("D", "D", "m"),
          symbol("a", "a", "m"),
          symbol("R", "R", "m"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("model.late_numbers")}</p>
      <Equation
        tex={String.raw`c = \frac{2R}{\Theta} = \frac{299.2 \cdot 10^{9}\ \text{m}}{998\ \text{s}}`}
        reads={p("model.speed")}
        symbols={[symbol("c", "c", "m/s"), symbol("R", "R", "m"), symbol(String.raw`\Theta`, "theta", "s")]}
      />
    </>
  );
}

export function RomerModel() {
  const { t, p } = useWords();
  return (
    <>
      <WayEquations />
      <LightEquations />
      <p>{p("model.spring")}</p>
      <p>{p("model.november")}</p>
      <p>
        {p("model.doppler")}{" "}
        <TextLink href={exhibitEntry("doppler").path}>{t("experiments.exhibits.doppler.title")}</TextLink>
      </p>
    </>
  );
}

export function RomerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`m = \Delta t - \Theta\,\frac{D - (a - R)}{2R}`}
        reads={p("computed.miss")}
        symbols={[
          symbol("m", "miss", "s"),
          symbol(String.raw`\Delta t`, "late", "s"),
          symbol(String.raw`\Theta`, "theta", "s"),
          symbol("D", "D", "m"),
          symbol("a", "a", "m"),
          symbol("R", "R", "m"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RomerTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SumView />
        <figcaption className="text-center text-caption text-muted">{p("sum.caption")}</figcaption>
      </figure>
      <p>{p("sweet.speed")}</p>
      <p>{p("sweet.history")}</p>
    </>
  );
}

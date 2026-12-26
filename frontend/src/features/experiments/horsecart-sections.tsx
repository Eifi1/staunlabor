/**
 * The text below the play about the horse and the cart: `HorsecartModel`, `HorsecartComputed`, `HorsecartTrick`.
 * The page holds the state and the play, `horsecart-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GripChart } from "./horsecart-views";
import type { Setup } from "./simulate/horsecart";

/** The page's words, and the symbols several equations share. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.horsecart.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.horsecart.${key}`),
    symbol,
    horse: symbol("m", "m", "kg"),
    cart: symbol("M", "M", "kg"),
    accel: symbol("a", "a", "m/s²"),
    push: symbol("F", "F", "N"),
    trace: symbol("T", "T", "N"),
    wheels: symbol("R", "R", "N"),
    gravity: symbol("g", "g", "m/s²"),
  };
}

export function HorsecartModel() {
  const { p, horse, cart, accel, push, trace, wheels } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m\,a &= F - T \\ M\,a &= T - R \end{aligned}`}
        reads={p("model.apart")}
        symbols={[horse, cart, accel, push, trace, wheels]}
      />
      <Equation
        tex={String.raw`a = \frac{F - R}{m + M}`}
        reads={p("model.together")}
        symbols={[accel, push, wheels, horse, cart]}
      />
    </>
  );
}

export function HorsecartComputed() {
  const { p, symbol, horse, cart, accel, trace, wheels, gravity } = useWords();
  return (
    <>
      <Equation tex={String.raw`T = R + M\,a`} reads={p("computed.trace")} symbols={[trace, wheels, cart, accel]} />
      <Equation
        tex={String.raw`R = c\,M\,g`}
        reads={p("computed.wheels")}
        symbols={[wheels, symbol("c", "c"), cart, gravity]}
      />
      <Equation
        tex={String.raw`F_\mathrm{max} = \mu_\mathrm{s}\,m\,g`}
        reads={p("computed.grip")}
        symbols={[
          symbol(String.raw`F_\mathrm{max}`, "Fmax", "N"),
          symbol(String.raw`\mu_\mathrm{s}`, "mus"),
          horse,
          gravity,
        ]}
      />
      <p>{p("computed.grounds")}</p>
      <p>{p("computed.walk")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HorsecartTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "tugofwar" | "fanboat") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.together")}</p>
      <p>{p("sweet.steady")}</p>
      <p>{p("sweet.ice")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <GripChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.chart_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.earth")}</p>
      <p>{p("sweet.newton")}</p>
      <p>
        {p("sweet.tugofwar")} {link("tugofwar")}
      </p>
      <p>
        {p("sweet.fanboat")} {link("fanboat")}
      </p>
    </>
  );
}

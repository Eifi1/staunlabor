/**
 * The text below the cogwheel page's play: `LightcogwheelModel`, `LightcogwheelComputed`, `LightcogwheelTrick`.
 *
 * Apart from `lightcogwheel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `lightcogwheel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and the symbols of its equations with their meanings and units. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.lightcogwheel.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.lightcogwheel.${key}`),
    symbol,
    light: symbol("c", "c", "km/s"),
    way: symbol("d", "d", "km"),
    teeth: symbol("N", "N"),
    turns: symbol("f", "f", "1/s"),
    order: symbol("k", "k"),
    widths: symbol("w", "w"),
  };
}

export function LightcogwheelModel() {
  const { p, symbol, light, way, teeth, turns } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`t = \frac{2\,d}{c}`}
        reads={p("model.travel")}
        symbols={[symbol("t", "t", "s"), way, light]}
      />
      <Equation
        tex={String.raw`\tau = \frac{1}{2\,N f}`}
        reads={p("model.tooth")}
        symbols={[symbol(String.raw`\tau`, "tau", "s"), teeth, turns]}
      />
      <Equation tex={String.raw`c = 4\,N\,d\,f`} reads={p("model.dark")} symbols={[light, teeth, way, turns]} />
      <p>{p("model.history")}</p>
    </>
  );
}

export function LightcogwheelComputed() {
  const { p, symbol, light, way, teeth, turns, widths } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`w = \frac{4\,N\,d\,f}{c}`}
        reads={p("computed.widths")}
        symbols={[widths, teeth, way, turns, light]}
      />
      <Equation
        tex={String.raw`B = \bigl|\,1 - (w \bmod 2)\,\bigr|`}
        reads={p("computed.brightness")}
        symbols={[symbol("B", "B"), widths]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, how well the eye can hit the darkness, and why a later one is better. */
export function LightcogwheelTrick() {
  const { p, symbol, light, way, teeth, turns, order } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "romer" | "lidar") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.fizeau")}</p>
      <p>{p("sweet.later")}</p>
      <Equation
        tex={String.raw`c = \frac{4\,N\,d\,f}{2k - 1}`}
        reads={p("sweet.order")}
        symbols={[light, teeth, way, turns, order]}
      />
      <Equation
        tex={String.raw`\frac{\Delta c}{c} = \frac{s}{2k - 1}`}
        reads={p("sweet.blur")}
        symbols={[symbol(String.raw`\Delta c`, "dc", "km/s"), light, symbol("s", "s"), order]}
      />
      <p>{p("sweet.cornu")}</p>
      <p>
        {p("sweet.links")} {link("romer")}, {link("lidar")}
      </p>
    </>
  );
}

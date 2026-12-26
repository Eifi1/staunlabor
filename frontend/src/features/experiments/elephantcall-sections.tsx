/**
 * The text below the play of the elephants' bass: `ElephantcallModel`, `ElephantcallComputed`, `ElephantcallTrick`.
 *
 * Apart from `elephantcall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `elephantcall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LevelChart } from "./elephantcall-views";
import { exhibitEntry } from "./exhibits";
import type { Call } from "./simulate/elephantcall";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.elephantcall.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.elephantcall.${key}`), symbol };
}

export function ElephantcallModel() {
  const { p, symbol } = useWords();
  const kept = symbol(String.raw`\theta_\text{m}`, "theta", "°");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`L = L_1 - 20 \lg \frac{D}{D_1} - a\,D`}
        reads={p("model.even")}
        symbols={[
          symbol("L", "L", "dB"),
          symbol("L_1", "L1", "dB"),
          symbol("D", "D", "m"),
          symbol("D_1", "D1", "m"),
          symbol("a", "a", "dB/m"),
        ]}
      />
      <p>{p("model.bend")}</p>
      <Equation
        tex={String.raw`\cos \theta_\text{m} = \frac{c_0}{c_H}`}
        reads={p("model.limit")}
        symbols={[kept, symbol("c_0", "c0", "m/s"), symbol("c_H", "cH", "m/s")]}
      />
      <Equation
        tex={String.raw`G = 10 \lg \frac{D \sin \theta_\text{m}}{H}`}
        reads={p("model.gain")}
        symbols={[symbol("G", "G", "dB"), symbol("D", "D", "m"), kept, symbol("H", "H", "m")]}
      />
      <p>{p("model.weak")}</p>
      <p>{p("model.sources")}</p>
    </>
  );
}

export function ElephantcallComputed() {
  const { p, symbol } = useWords();
  const place = symbol("x", "x");
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`W = \sqrt{\pi x}\,\left| \sum_{n} \frac{e^{\,i x z_n e^{i\pi/3}}}{z_n} \right|`}
        reads={p("computed.share")}
        symbols={[symbol("W", "W"), place, symbol("z_n", "zn"), symbol("i", "i")]}
      />
      <Equation
        tex={String.raw`x = \left( \frac{\pi f R}{c_0} \right)^{1/3} \frac{D}{R}`}
        reads={p("computed.place")}
        symbols={[
          place,
          symbol("f", "f", "Hz"),
          symbol("R", "R", "m"),
          symbol("c_0", "c0", "m/s"),
          symbol("D", "D", "m"),
        ]}
      />
      <p>{p("computed.range")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.waves")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ElephantcallTrick({ call }: { call: Call | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "nightsound" | "whalesong") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.lid")}</p>
      {call && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LevelChart call={call} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.noise")}</p>
      <p>{p("sweet.bass")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.links")} {link("nightsound")}, {link("whalesong")}
      </p>
    </>
  );
}

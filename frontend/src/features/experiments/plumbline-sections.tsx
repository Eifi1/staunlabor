/**
 * The text below the plumb line's play: `PlumblineModel`, `PlumblineComputed`, `PlumblineTrick`.
 *
 * Apart from `plumbline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `plumbline-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { EarthChart } from "./plumbline-views";
import { matchingKgM3, type Setup } from "./simulate/plumbline";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.plumbline.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.plumbline.${key}`), symbol };
}

export function PlumblineModel() {
  const { t, p, symbol } = useWords();
  const rock = symbol(String.raw`\rho`, "rho", "kg/m³");
  const earth = symbol(String.raw`\rho_E`, "rhoE", "kg/m³");
  const constant = symbol("G", "G", "m³/(kg·s²)");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`g = \tfrac{4}{3}\,\pi\,G\,\rho_E\,R`}
        reads={p("model.earth")}
        symbols={[symbol("g", "g", "m/s²"), constant, earth, symbol("R", "R", "m")]}
      />
      <Equation
        tex={String.raw`a = G\,\rho\,s`}
        reads={p("model.mountain")}
        symbols={[symbol("a", "a", "m/s²"), constant, rock, symbol("s", "s", "m")]}
      />
      <Equation
        tex={String.raw`\tan\theta = \frac{a}{g} = \frac{\rho\,s}{\tfrac{4}{3}\,\pi\,\rho_E\,R}`}
        reads={p("model.lean")}
        symbols={[symbol(String.raw`\theta`, "theta", "rad"), symbol("a", "a", "m/s²"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.place")}</p>
      <p>{p("model.stars")}</p>
      <Equation
        tex={String.raw`\zeta = \frac{D}{R} + 2\,\theta`}
        reads={p("model.apart")}
        symbols={[
          symbol(String.raw`\zeta`, "zeta", "rad"),
          symbol("D", "D", "m"),
          symbol("R", "R", "m"),
          symbol(String.raw`\theta`, "theta", "rad"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.left_out")}</p>
      <p>
        {p("model.balance")}{" "}
        <TextLink href={exhibitEntry("weighearth").path}>{t("experiments.exhibits.weighearth.title")}</TextLink>
      </p>
    </>
  );
}

export function PlumblineComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.columns")}</p>
      <Equation
        tex={String.raw`s = \sum \frac{h}{\sqrt{r^2 + h^2}}\,\cos\varphi\;\Delta r\,\Delta\varphi`}
        reads={p("computed.sum")}
        symbols={[
          symbol("s", "s", "m"),
          symbol("h", "h", "m"),
          symbol("r", "r", "m"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\Delta r`, "dr", "m"),
          symbol(String.raw`\Delta\varphi`, "dphi", "rad"),
        ]}
      />
      <p>{p("computed.plain")}</p>
      <p>{p("computed.fitted")}</p>
    </>
  );
}

export function PlumblineTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.ratio")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <EarthChart start={start} matching={matchingKgM3(start)} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption_earth")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.core")}</p>
      <p>{p("sweet.sure")}</p>
    </>
  );
}

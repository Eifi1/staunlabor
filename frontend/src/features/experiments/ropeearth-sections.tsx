/**
 * The text below the play of a rope round the Earth: `RopeearthModel`, `RopeearthComputed`, `RopeearthTrick`.
 *
 * Apart from `ropeearth-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `ropeearth-views.tsx` the drawings.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SliderField } from "@/shared/ui/slider-field";
import { exhibitEntry } from "./exhibits";
import { CornerView } from "./ropeearth-views";

/** The square's side in the drawing's units, at 0 and at 100 % of the slider. */
const SQUARE = { least: 10, most: 130 } as const;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.ropeearth.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.ropeearth.${key}`), symbol };
}

export function RopeearthModel() {
  const { t, p, symbol } = useWords();
  const [radius, height, extra] = [symbol("R", "R", "m"), symbol("h", "h", "m"), symbol("d", "d", "m")];
  const theta = symbol(String.raw`\theta`, "theta", "rad");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`2\pi\,(R + h) = 2\pi R + d`}
        reads={p("model.girth")}
        symbols={[radius, height, extra]}
      />
      <p>{p("model.drops")}</p>
      <Equation tex={String.raw`h = \frac{d}{2\pi}`} reads={p("model.gap")} symbols={[height, extra]} />
      <p>{p("model.flight")}</p>
      <p>{p("model.point")}</p>
      <Equation
        tex={String.raw`2R\,(\tan\theta - \theta) = d`}
        reads={p("model.tangent")}
        symbols={[radius, theta, extra]}
      />
      <Equation
        tex={String.raw`h = R\left(\frac{1}{\cos\theta} - 1\right)`}
        reads={p("model.height")}
        symbols={[height, radius, theta]}
      />
      <p>{p("model.rough_intro")}</p>
      <Equation
        tex={String.raw`h \approx \frac{1}{2}\,R^{1/3}\left(\frac{3d}{2}\right)^{2/3}`}
        reads={p("model.rough")}
        symbols={[height, radius, extra]}
      />
      <p>{p("model.sun")}</p>
      <p>
        {p("model.link_eratosthenes")}{" "}
        <TextLink href={exhibitEntry("eratosthenes").path}>{t("experiments.exhibits.eratosthenes.title")}</TextLink>
      </p>
    </>
  );
}

export function RopeearthComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.solve")}</p>
      <Equation
        tex={String.raw`\begin{aligned} f &= t - \arctan t - \frac{d}{2R} \\ t' &= t - \frac{1 + t^2}{t^2}\,f \end{aligned}`}
        reads={p("computed.newton")}
        symbols={[
          symbol("t", "t"),
          symbol("f", "f"),
          symbol("t'", "next"),
          symbol("d", "d", "m"),
          symbol("R", "R", "m"),
        ]}
      />
      <p>{p("computed.digits")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RopeearthTrick() {
  const { p } = useWords();
  const [percent, setPercent] = useState(60);
  return (
    <>
      <p>{p("sweet.turn")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
        <CornerView side={SQUARE.least + ((SQUARE.most - SQUARE.least) * percent) / 100} />
        <SliderField
          label={p("corner.slider")}
          unit="%"
          value={percent}
          min={0}
          max={100}
          step={1}
          digits={0}
          onChange={(v) => setPercent(Math.min(100, Math.max(0, Math.round(v))))}
        />
        <figcaption className="text-center text-caption text-muted">{p("corner.caption")}</figcaption>
      </figure>
      <p>{p("sweet.same")}</p>
      <p>{p("sweet.point")}</p>
    </>
  );
}

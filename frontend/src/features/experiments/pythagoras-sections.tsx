/**
 * The text below the play of two squares that fill a third: `PythagorasModel`, `PythagorasComputed`, `PythagorasTrick`.
 *
 * Apart from `pythagoras-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `pythagoras-views.tsx` the drawings.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SliderField } from "@/shared/ui/slider-field";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShearView } from "./pythagoras-views";
import type { Setup } from "./simulate/pythagoras";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.pythagoras.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.pythagoras.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function PythagorasModel() {
  const { p, symbol } = useWords();
  const sides = [symbol("a, b", "ab", "cm"), symbol("c", "c", "cm")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation tex={String.raw`a^2 + b^2 = c^2`} reads={p("model.theorem")} symbols={sides} />
      <p>{p("model.other")}</p>
      <Equation
        tex={String.raw`c^2 = a^2 + b^2 - 2ab\cos\gamma`}
        reads={p("model.cosines")}
        symbols={[...sides, symbol(String.raw`\gamma`, "gamma", "°")]}
      />
      <p>{p("model.shapes")}</p>
      <Equation
        tex={String.raw`k\,a^2 + k\,b^2 = k\,c^2`}
        reads={p("model.similar")}
        symbols={[symbol("k", "k"), ...sides]}
      />
      <p>{p("model.strips")}</p>
      <Linked text={p("model.link_scaling")} exhibit="scaling" />
      <p>{p("model.history")}</p>
      <Linked text={p("model.link_papersize")} exhibit="papersize" />
    </>
  );
}

export function PythagorasComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.level")}</p>
      <Equation
        tex={String.raw`\Delta V = S\,\sqrt{2\,g\,h}\;\Delta t`}
        reads={p("computed.pour")}
        symbols={[
          symbol(String.raw`\Delta V`, "dV", "cm³"),
          symbol("S", "S", "cm²"),
          symbol("g", "g", "cm/s²"),
          symbol("h", "h", "cm"),
          symbol(String.raw`\Delta t`, "dt", "s"),
        ]}
      />
      <p>{p("computed.full")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PythagorasTrick({ start }: { start: Setup | undefined }) {
  const { p, symbol } = useWords();
  const [percent, setPercent] = useState(0);
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
          <ShearView a={start.a_cm} b={start.b_cm} stage={(3 * percent) / 100} />
          <SliderField
            label={p("shear.slider")}
            unit="%"
            value={percent}
            min={0}
            max={100}
            step={1}
            digits={0}
            onChange={(v) => setPercent(Math.min(100, Math.max(0, Math.round(v))))}
          />
          <figcaption className="text-center text-caption text-muted">{p("shear.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} a^2 &= p\,c \\ b^2 &= q\,c \\ p + q &= c \end{aligned}`}
        reads={p("sweet.strips")}
        symbols={[symbol("a, b", "ab", "cm"), symbol("c", "c", "cm"), symbol("p, q", "pq", "cm")]}
      />
      <p>{p("sweet.only")}</p>
    </>
  );
}

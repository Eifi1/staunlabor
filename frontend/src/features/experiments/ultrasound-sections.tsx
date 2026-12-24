/**
 * The text below the play of the picture made of echoes: `UltrasoundModel`, `UltrasoundComputed`,
 * `UltrasoundTrick`.
 *
 * Apart from `ultrasound-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `ultrasound-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TradeChart } from "./ultrasound-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.ultrasound.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.ultrasound.${key}`), symbol };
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

export function UltrasoundModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`z = \frac{c\,t}{2}`}
        reads={p("model.depth")}
        symbols={[symbol("z", "z", "m"), symbol("c", "c", "m/s"), symbol("t", "t", "s")]}
      />
      <p>{p("model.depth_numbers")}</p>
      <Equation
        tex={String.raw`R = \left(\frac{Z_2 - Z_1}{Z_2 + Z_1}\right)^2`}
        reads={p("model.step")}
        symbols={[symbol("R", "R"), symbol("Z_1", "Z1", "kg/(m²·s)"), symbol("Z_2", "Z2", "kg/(m²·s)")]}
      />
      <p>{p("model.step_numbers")}</p>
      <p>{p("model.gel")}</p>
      <Equation
        tex={String.raw`L = 2\,\alpha\,f\,z`}
        reads={p("model.loss")}
        symbols={[
          symbol("L", "L", "dB"),
          symbol(String.raw`\alpha`, "alpha", "dB/(cm·MHz)"),
          symbol("f", "f", "MHz"),
          symbol("z", "z", "cm"),
        ]}
      />
      <p>{p("model.loss_numbers")}</p>
      <Equation
        tex={String.raw`\Delta = \frac{N\,\lambda}{2}\,, \qquad \lambda = \frac{c}{f}`}
        reads={p("model.detail")}
        symbols={[
          symbol(String.raw`\Delta`, "Delta", "m"),
          symbol("N", "N"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("c", "c", "m/s"),
          symbol("f", "f", "Hz"),
        ]}
      />
      <Equation
        tex={String.raw`\tau = \frac{d\,\sin\theta}{c}`}
        reads={p("model.steer")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("d", "d", "m"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("model.steer_numbers")}</p>
      <Linked text={p("model.bat")} exhibit="bat" />
    </>
  );
}

export function UltrasoundComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.line")}</p>
      <p>{p("computed.own")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function UltrasoundTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.two")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TradeChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.trade")}</p>
      <p>{p("sweet.shadow")}</p>
      <Linked text={p("sweet.mri")} exhibit="mri" />
    </>
  );
}

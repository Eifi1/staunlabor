/**
 * The text below the play of the magnitudes: `MagnitudeModel`, `MagnitudeComputed`, `MagnitudeTrick`.
 *
 * Apart from `magnitude-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `magnitude-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { StepView } from "./magnitude-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.magnitude.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.magnitude.${key}`), symbol };
}

export function MagnitudeModel() {
  const { t, p, symbol } = useWords();
  const [moment, magnitude] = [symbol("M_0", "M0", "N·m"), symbol("M", "M")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`M_0 = \mu\,A\,D`}
        reads={p("model.moment")}
        symbols={[moment, symbol(String.raw`\mu`, "mu", "Pa"), symbol("A", "A", "m²"), symbol("D", "D", "m")]}
      />
      <p>{p("model.scale")}</p>
      <Equation
        tex={String.raw`M = \tfrac{2}{3}\left(\log_{10} M_0 - 9.1\right)`}
        reads={p("model.magnitude")}
        symbols={[magnitude, moment]}
      />
      <p>{p("model.waves")}</p>
      <Equation
        tex={String.raw`\log_{10} E = 4.8 + 1.5\,M`}
        reads={p("model.energy")}
        symbols={[symbol("E", "E", "J"), magnitude]}
      />
      <Equation
        tex={String.raw`\frac{E_1}{E_2} = 10^{\,1.5\,(M_1 - M_2)}`}
        reads={p("model.ratio")}
        symbols={[symbol("E_1, E_2", "E12", "J"), symbol("M_1, M_2", "M12")]}
      />
      <p>{p("model.swing")}</p>
      <p>{p("model.often_intro")}</p>
      <Equation
        tex={String.raw`\log_{10} N = a - b\,M`}
        reads={p("model.often")}
        symbols={[symbol("N", "N", "1/a"), symbol("a", "a"), symbol("b", "b"), magnitude]}
      />
      <p>{p("model.counted")}</p>
      <p>
        {p("model.link_quake")}{" "}
        <TextLink href={exhibitEntry("quake").path}>{t("experiments.exhibits.quake.title")}</TextLink>
      </p>
    </>
  );
}

export function MagnitudeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.fault")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M_0 &= \frac{16}{7}\,\Delta\sigma\,r^3 \\ A &= \pi r^2 \\ D &= \frac{M_0}{\mu A} \end{aligned}`}
        reads={p("computed.round")}
        symbols={[
          symbol("M_0", "M0", "N·m"),
          symbol(String.raw`\Delta\sigma`, "stress", "Pa"),
          symbol("r", "r", "m"),
          symbol("A", "A", "m²"),
          symbol("D", "D", "m"),
          symbol(String.raw`\mu`, "mu", "Pa"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.place")}</p>
    </>
  );
}

export function MagnitudeTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.three")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
        <StepView />
        <figcaption className="text-center text-caption text-muted">{p("step.caption")}</figcaption>
      </figure>
      <p>{p("sweet.product")}</p>
      <p>{p("sweet.small")}</p>
    </>
  );
}

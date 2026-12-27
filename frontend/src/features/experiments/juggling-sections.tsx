/**
 * The text below the juggler's play: `JugglingModel`, `JugglingComputed`, `JugglingTrick`.
 *
 * Apart from `juggling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `juggling-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { HeightsChart } from "./juggling-views";
import type { Setup } from "./simulate/juggling";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.juggling.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.juggling.${key}`), symbol };
}

/** Shannon's theorem, a throw's flight and its height. */
function HeightEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`(F + D)\,H = (V + D)\,N`}
        reads={p("model.shannon")}
        symbols={[
          symbol("F", "F", "s"),
          symbol("D", "D", "s"),
          symbol("H", "H"),
          symbol("V", "V", "s"),
          symbol("N", "N"),
        ]}
      />
      <Equation
        tex={String.raw`F = n\,\tau - D, \qquad \tau = \frac{V + D}{H}`}
        reads={p("model.flight")}
        symbols={[symbol("n", "n"), symbol(String.raw`\tau`, "tau", "s")]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`h = \frac{g}{2}\left(\frac{F}{2}\right)^2 = \frac{g\,F^2}{8}`}
        reads={p("model.height")}
        symbols={[symbol("h", "h", "m"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.height_numbers")}</p>
    </>
  );
}

/** Which rows work, and how many balls they take. */
function RowEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.rows_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (i + a_i) \bmod p \neq (j + a_j) \bmod p \\ (i \neq j) \end{gathered}`}
        reads={p("model.rule")}
        symbols={[
          symbol("a_i", "a"),
          symbol("i", "i"),
          symbol("j", "j"),
          symbol("p", "p"),
          symbol(String.raw`\bmod p`, "mod"),
        ]}
      />
      <Equation
        tex={String.raw`N = \frac{a_0 + a_1 + \dots + a_{p-1}}{p}`}
        reads={p("model.mean")}
        symbols={[symbol("N", "N")]}
      />
      <p>{p("model.rows_numbers")}</p>
    </>
  );
}

export function JugglingModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.juggling.model.intro")}</p>
      <HeightEquations />
      <RowEquations />
      <p>
        {t("experiments.juggling.model.tapping")}{" "}
        <TextLink href={exhibitEntry("tapping").path}>{t("experiments.exhibits.tapping.title")}</TextLink>
      </p>
    </>
  );
}

export function JugglingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\frac{h_5}{h_3} = \left(\frac{5 - 2k}{3 - 2k}\right)^2, \quad k = \frac{D}{V + D}`}
        reads={p("computed.ratio")}
        symbols={[symbol("h_5", "h5", "m"), symbol("h_3", "h3", "m"), symbol("k", "k")]}
      />
      <Equation
        tex={String.raw`\Delta x = 2\,h\,\sin 2\delta \approx 4\,h\,\delta`}
        reads={p("computed.aim")}
        symbols={[symbol(String.raw`\Delta x`, "dx", "m"), symbol(String.raw`\delta`, "delta", "rad")]}
      />
      <p>{p("computed.aim_numbers")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function JugglingTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HeightsChart setup={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.price")}</p>
      <p>{p("sweet.learn")}</p>
    </>
  );
}

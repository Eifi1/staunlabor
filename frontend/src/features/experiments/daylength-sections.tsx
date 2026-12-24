/**
 * The text below the play of the wind that makes the day longer:
 * `DaylengthModel`, `DaylengthComputed`, `DaylengthTrick`.
 *
 * Apart from `daylength-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `daylength-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CausesChart } from "./daylength-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and a symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.daylength.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.daylength.${key}`), symbol };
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

export function DaylengthModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`I\,\Delta\omega + M = 0`}
        reads={p("model.store")}
        symbols={[
          symbol("I", "I", "kg·m²"),
          symbol(String.raw`\Delta\omega`, "domega", "rad/s"),
          symbol("M", "M", "kg·m²/s"),
        ]}
      />
      <Equation
        tex={String.raw`M = \tfrac{2}{3}\,m\,a\,u`}
        reads={p("model.wind")}
        symbols={[symbol("M", "M", "kg·m²/s"), symbol("m", "m", "kg"), symbol("a", "a", "m"), symbol("u", "u", "m/s")]}
      />
      <p>{p("model.wind_numbers")}</p>
      <Equation
        tex={String.raw`\Delta T = T\,\frac{M}{I\,\omega}`}
        reads={p("model.day")}
        symbols={[
          symbol(String.raw`\Delta T`, "dT", "s"),
          symbol("T", "T", "s"),
          symbol("M", "M", "kg·m²/s"),
          symbol("I", "I", "kg·m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
        ]}
      />
      <p>{p("model.day_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\Delta T}{T} = \frac{\Delta I}{I}`}
        reads={p("model.mass")}
        symbols={[
          symbol(String.raw`\Delta T`, "dT", "s"),
          symbol("T", "T", "s"),
          symbol(String.raw`\Delta I`, "dI", "kg·m²"),
          symbol("I", "I", "kg·m²"),
        ]}
      />
      <p>{p("model.leap")}</p>
      <Linked text={p("model.moon")} exhibit="moonbrake" />
    </>
  );
}

export function DaylengthComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta T(d) = s\,\Bigl[\,2.36 &+ 0.34\cos\tfrac{2\pi(d - 34)}{365} \\ &+ 0.29\cos\tfrac{4\pi(d - 128)}{365}\Bigr] \end{aligned}`}
        reads={p("computed.season")}
        symbols={[symbol(String.raw`\Delta T(d)`, "dTd", "ms"), symbol("s", "s"), symbol("d", "d")]}
      />
      <Equation
        tex={String.raw`U(d) = \int_{1}^{d} \bigl[\Delta T(d') - 2.36\bigr]\,\mathrm{d}d'`}
        reads={p("computed.clock")}
        symbols={[symbol("U(d)", "U", "ms"), symbol(String.raw`\Delta T(d')`, "dTd", "ms"), symbol("d, d'", "d")]}
      />
      <p>{p("computed.backwards")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DaylengthTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CausesChart />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
    </>
  );
}

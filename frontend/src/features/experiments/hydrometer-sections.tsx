/**
 * The text below the hydrometer page's play: `HydrometerModel`, `HydrometerComputed`, `HydrometerTrick`.
 *
 * Apart from `hydrometer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hydrometer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { StemsView } from "./hydrometer-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hydrometer.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hydrometer.${key}`), symbol };
}

export function HydrometerModel() {
  const { p, symbol } = useWords();
  const mass = symbol("m", "m", "g");
  const water = symbol(String.raw`\rho_\text{W}`, "rhoW", "g/cm³");
  const juice = symbol(String.raw`\rho`, "rho", "g/cm³");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m = \rho\,V`}
        reads={p("model.float")}
        symbols={[mass, juice, symbol("V", "V", "cm³")]}
      />
      <Equation
        tex={String.raw`h = \frac{m}{A}\left(\frac{1}{\rho_\text{W}} - \frac{1}{\rho}\right)`}
        reads={p("model.rise")}
        symbols={[symbol("h", "h", "cm"), mass, symbol("A", "A", "cm²"), water, juice]}
      />
      <Equation
        tex={String.raw`n = 1000\left(\frac{\rho}{\rho_\text{W}} - 1\right)`}
        reads={p("model.degrees")}
        symbols={[symbol("n", "n", "°Oe"), juice, water]}
      />
      <p>{p("model.sugar")}</p>
      <p>{p("model.harvest")}</p>
      <p>{p("model.wine")}</p>
    </>
  );
}

export function HydrometerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.table")}</p>
      <p>{p("computed.warm")}</p>
      <Equation
        tex={String.raw`\rho_t = \rho_{20} - c(t, \rho_t)`}
        reads={p("computed.correction")}
        symbols={[
          symbol(String.raw`\rho_t`, "rhot", "g/cm³"),
          symbol(String.raw`\rho_{20}`, "rho20", "g/cm³"),
          symbol("c", "c", "g/cm³"),
          symbol("t", "t", "°C"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The thin stem as a magnifier, what it costs, and the neighbours. */
export function HydrometerTrick() {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "crown" | "diver" | "sugarlight") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StemsView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`b = \frac{m\,\rho_\text{W}}{1000\,A\,\rho^2}`}
        reads={p("sweet.degree")}
        symbols={[
          symbol("b", "b", "cm"),
          symbol("m", "m", "g"),
          symbol(String.raw`\rho_\text{W}`, "rhoW", "g/cm³"),
          symbol("A", "A", "cm²"),
          symbol(String.raw`\rho`, "rho", "g/cm³"),
        ]}
      />
      <p>{p("sweet.set")}</p>
      <p>
        {p("sweet.links")} {link("crown")}, {link("diver")}, {link("sugarlight")}
      </p>
    </>
  );
}

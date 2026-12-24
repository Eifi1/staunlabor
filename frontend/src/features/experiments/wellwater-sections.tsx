/**
 * The text below the play of the well that flows by itself: `WellwaterModel`, `WellwaterComputed`, `WellwaterTrick`.
 *
 * Apart from `wellwater-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `wellwater-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { HoseView } from "./wellwater-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.wellwater.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.wellwater.${key}`), symbol };
}

/** The pressure line, the water's speed and its years. */
function WayEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`h_0(x) = H - i\,x`}
        reads={p("model.line")}
        symbols={[symbol("h_0", "h0", "m"), symbol("H", "H", "m"), symbol("i", "i"), symbol("x", "x", "m")]}
      />
      <p>{p("model.flowing")}</p>
      <Equation
        tex={String.raw`v = \frac{K\,i}{n}, \qquad t = \frac{x}{v}`}
        reads={p("model.darcy")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("K", "K", "m/s"),
          symbol("i", "i"),
          symbol("n", "n"),
          symbol("t", "t", "s"),
          symbol("x", "x", "m"),
        ]}
      />
      <p>{p("model.years")}</p>
    </>
  );
}

/** One well's cone, and the neighbour's. */
function ConeEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`s = \frac{Q}{2\pi T}\,\ln\frac{R}{r}, \qquad T = K\,b`}
        reads={p("model.cone")}
        symbols={[
          symbol("s", "s", "m"),
          symbol("Q", "Q", "m³/s"),
          symbol("T", "T", "m²/s"),
          symbol("R", "R", "m"),
          symbol("r", "r", "m"),
          symbol("b", "b", "m"),
          symbol("K", "K", "m/s"),
        ]}
      />
      <p>{p("model.neighbour")}</p>
      <p>{p("model.franklin")}</p>
    </>
  );
}

export function WellwaterModel() {
  const { t, p } = useWords();
  const links = [
    ["siphon", "to_siphon"],
    ["vessel", "to_vessel"],
    ["limescale", "to_limescale"],
  ] as const;
  return (
    <>
      <WayEquations />
      <ConeEquations />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function WellwaterComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`h(x) = h_0(x) - \sum_{j=1}^{2} \frac{Q_j}{2\pi T}\,\ln\frac{x + x_j}{|x - x_j|}`}
        reads={p("computed.image")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("h_0", "h0", "m"),
          symbol("Q_j", "Qj", "m³/s"),
          symbol("x_j", "xj", "m"),
          symbol("T", "T", "m²/s"),
          symbol("x", "x", "m"),
        ]}
      />
      <Equation
        tex={String.raw`Q_2 = \max\!\left(0,\ \frac{h_0(x_2) - z_2 - g_{12}\,Q_1}{g_{22}}\right)`}
        reads={p("computed.neighbour")}
        symbols={[
          symbol("Q_1, Q_2", "Q12", "m³/s"),
          symbol("x_2", "x2", "m"),
          symbol("z_2", "z2", "m"),
          symbol("g_{12}", "g12", "s/m²"),
          symbol("g_{22}", "g22", "s/m²"),
          symbol("h_0", "h0", "m"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WellwaterTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.hose")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HoseView />
        <figcaption className="text-center text-caption text-muted">{p("hose.caption")}</figcaption>
      </figure>
      <p>{p("sweet.valley")}</p>
      <p>{p("sweet.rain")}</p>
    </>
  );
}

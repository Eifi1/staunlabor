/**
 * The text below the hailstone's play: `HailstoneModel`, `HailstoneComputed`, `HailstoneTrick`.
 *
 * Apart from `hailstone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hailstone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { EightView } from "./hailstone-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hailstone.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hailstone.${key}`), symbol };
}

export function HailstoneModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v = \sqrt{\frac{4\,\rho_i\,d\,g}{3\,\rho_a\,c_w}}`}
        reads={p("model.speed")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("d", "d", "m"),
          symbol(String.raw`\rho_i`, "rho_i", "kg/m³"),
          symbol(String.raw`\rho_a`, "rho_a", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("c_w", "cw"),
        ]}
      />
      <p>{p("model.mass")}</p>
      <Equation
        tex={String.raw`\begin{gathered} E = \frac{m\,v^2}{2}, \quad m = \frac{\pi}{6}\,\rho_i\,d^3 \\ E = \frac{\pi\,\rho_i^2\,g}{9\,\rho_a\,c_w}\,d^4 \end{gathered}`}
        reads={p("model.energy")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
          symbol("d", "d", "m"),
          symbol(String.raw`\rho_i`, "rho_i", "kg/m³"),
          symbol(String.raw`\rho_a`, "rho_a", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("c_w", "cw"),
        ]}
      />
      <p>{p("model.numbers")}</p>
    </>
  );
}

export function HailstoneComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`u^2 = v^2\,\bigl(1 - e^{-2\,g\,h/v^2}\bigr)`}
        reads={p("computed.nearly")}
        symbols={[symbol("u", "u", "m/s"), symbol("v", "v", "m/s"), symbol("h", "h", "m"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("computed.dent_intro")}</p>
      <Equation
        tex={String.raw`\pi\,\sigma\,t\,(a\,w^2 + b\,t\,w) = 0.0655\,E`}
        reads={p("computed.dent")}
        symbols={[
          symbol("w", "w", "m"),
          symbol("t", "t", "m"),
          symbol(String.raw`\sigma`, "sigma", "Pa"),
          symbol("a", "A"),
          symbol("b", "B"),
          symbol("E", "E", "J"),
        ]}
      />
      <p>{p("computed.tested")}</p>
      <p>{p("computed.real")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HailstoneTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <EightView />
        <figcaption className="text-center text-caption text-muted">{p("eight.caption")}</figcaption>
      </figure>
      <p>{p("sweet.eight")}</p>
      <p>{p("sweet.dent")}</p>
      <p>
        {p("sweet.link")}{" "}
        <TextLink href={exhibitEntry("raindrop").path}>{t("experiments.exhibits.raindrop.title")}</TextLink>
      </p>
    </>
  );
}

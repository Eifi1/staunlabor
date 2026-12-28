/**
 * The text below the flat clouds' play: `CloudformModel`, `CloudformComputed`, `CloudformTrick`.
 *
 * Apart from `cloudform-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `cloudform-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

const LAPSE = String.raw`\Gamma_\text{d}`;
const DEW_LAPSE = String.raw`\Gamma_\tau`;

/** The page's words, an equation's symbol with its meaning and unit, and a link to another exhibit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cloudform.symbols.${key}`),
    unit,
  });
  const link = (exhibit: "mountain" | "foehn" | "fogmirror") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return { p: (key: string) => t(`experiments.cloudform.${key}`), symbol, link };
}

export function CloudformModel() {
  const { p, symbol, link } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = T_0 - \Gamma_\text{d}\,z,\quad \Gamma_\text{d} = \frac{g}{c_p}`}
        reads={p("model.lapse")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol(LAPSE, "Gd", "K/m"),
          symbol("z", "z", "m"),
          symbol("g", "g", "m/s²"),
          symbol("c_p", "cp", "J/(kg·K)"),
        ]}
      />
      <p>{p("model.dew")}</p>
      <Equation
        tex={String.raw`e_\text{s}(T_\text{b}) = e_\text{s}(T_\text{d})\left(\frac{T_\text{b}}{T_0}\right)^{c_p/R}`}
        reads={p("model.meet")}
        symbols={[
          symbol(String.raw`e_\text{s}`, "es", "Pa"),
          symbol(String.raw`T_\text{b}`, "Tb", "K"),
          symbol(String.raw`T_\text{d}`, "Td", "K"),
          symbol("T_0", "T0", "K"),
          symbol("c_p", "cp", "J/(kg·K)"),
          symbol("R", "R", "J/(kg·K)"),
        ]}
      />
      <p>
        {p("model.above")} {link("mountain")}
      </p>
    </>
  );
}

export function CloudformComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} e_\text{s} &= 610.94\,\text{Pa}\cdot e^{x} \\ x &= \frac{17.625\,\vartheta}{\vartheta + 243.04\,^\circ\text{C}} \end{aligned}`}
        reads={p("computed.magnus")}
        symbols={[
          symbol(String.raw`e_\text{s}`, "es", "Pa"),
          symbol("x", "x"),
          symbol(String.raw`\vartheta`, "theta", "°C"),
        ]}
      />
      <p>{p("computed.cloud")}</p>
      <p>{p("computed.top")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** Why the base is flat, the rule for its height, and what measured clouds say to it. */
export function CloudformTrick() {
  const { p, symbol, link } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h &\approx \frac{T_0 - T_\text{d}}{\Gamma_\text{d} - \Gamma_\tau} \\ &\approx 125\,\tfrac{\text{m}}{\text{K}}\,(T_0 - T_\text{d}) \end{aligned}`}
        reads={p("sweet.rule")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("T_0", "T0", "°C"),
          symbol(String.raw`T_\text{d}`, "Td", "°C"),
          symbol(LAPSE, "Gd", "K/m"),
          symbol(DEW_LAPSE, "Gt", "K/m"),
        ]}
      />
      <p>{p("sweet.measured")}</p>
      <p>{p("sweet.edge")}</p>
      <p>
        {p("sweet.links")} {link("foehn")}, {link("fogmirror")}
      </p>
    </>
  );
}

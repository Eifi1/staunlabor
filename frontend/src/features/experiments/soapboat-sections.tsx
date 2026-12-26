/**
 * The text below the play of the boat driven by soap: `SoapboatModel`, `SoapboatComputed`, `SoapboatTrick`.
 *
 * Apart from `soapboat-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `soapboat-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.soapboat.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.soapboat.${key}`), symbol };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function SoapboatModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.skin_intro")}</p>
      <Equation
        tex={String.raw`F = (\gamma_1 - \gamma_2)\,w`}
        reads={p("model.pull")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(String.raw`\gamma_1`, "front", "N/m"),
          symbol(String.raw`\gamma_2`, "back", "N/m"),
          symbol("w", "w", "m"),
        ]}
      />
      <p>{p("model.soap")}</p>
      <Equation
        tex={String.raw`\begin{aligned} R = {} & 0.664\,w\,\sqrt{\varrho\,\mu\,L\,v^3} \\ & + \tfrac{1}{2}\,\varrho\,w\,d\,v^2 \end{aligned}`}
        reads={p("model.drag")}
        symbols={[
          symbol("R", "R", "N"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol(String.raw`\mu`, "mu", "Pa·s"),
          symbol("L", "L", "m"),
          symbol("d", "d", "m"),
          symbol("v", "v", "m/s"),
          symbol("w", "w", "m"),
        ]}
      />
      <p>{p("model.even")}</p>
      <p>{p("model.end")}</p>
      <p>{p("model.camphor")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_wineglass")} exhibit="wineglass" />
      <Linked text={p("model.to_soap")} exhibit="soap" />
    </>
  );
}

export function SoapboatComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m\,\dot{v} = (1 - s)\,D\,w - R \\ m = \varrho\,w\,L\,d \end{gathered}`}
        reads={p("computed.motion")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
          symbol("s", "s"),
          symbol("D", "D", "N/m"),
          symbol("R", "R", "N"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("w", "w", "m"),
          symbol("L", "L", "m"),
          symbol("d", "d", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\dot{s} = \frac{c}{A} - k\,s, \qquad s \le 1`}
        reads={p("computed.cover")}
        symbols={[symbol("s", "s"), symbol("c", "c", "m²/s"), symbol("A", "A", "m²"), symbol("k", "k", "1/s")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SoapboatTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.pull")}</p>
      <p>{p("sweet.width")}</p>
      <Equation
        tex={String.raw`D = 0.664\,\sqrt{\varrho\,\mu\,L\,v^3} + \tfrac{1}{2}\,\varrho\,d\,v^2`}
        reads={p("sweet.no_width")}
        symbols={[
          symbol("D", "D", "N/m"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol(String.raw`\mu`, "mu", "Pa·s"),
          symbol("L", "L", "m"),
          symbol("v", "v", "m/s"),
          symbol("d", "d", "m"),
        ]}
      />
      <p>{p("sweet.light")}</p>
      <Linked text={p("sweet.to_oilfilm")} exhibit="oilfilm" />
    </>
  );
}

/**
 * The text below the play of the drop that jumps back: `DropjetModel`, `DropjetComputed`, `DropjetTrick`.
 *
 * Apart from `dropjet-page.tsx` (the size limits): the page holds the state and the play, `dropjet-views.tsx` the drawings.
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
    meaning: t(`experiments.dropjet.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.dropjet.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function DropjetModel() {
  const { p, symbol } = useWords();
  const speed = symbol("V", "V", "m/s");
  const across = symbol("D", "D", "m");
  const g = symbol("g", "g", "m/s²");
  const density = symbol(String.raw`\rho`, "rho", "kg/m³");
  return (
    <>
      <p>{p("model.crater_intro")}</p>
      <Equation
        tex={String.raw`\frac{\pi}{4}\,\rho\,g\,R^4 = \Phi\,\frac{m\,V^2}{2}`}
        reads={p("model.crater")}
        symbols={[density, g, symbol("R", "R", "m"), symbol(String.raw`\Phi`, "Phi"), symbol("m", "m", "kg"), speed]}
      />
      <p>{p("model.shut")}</p>
      <p>{p("model.froude_intro")}</p>
      <Equation
        tex={String.raw`\mathrm{Fr} = \frac{V^2}{g\,D}`}
        reads={p("model.froude")}
        symbols={[symbol(String.raw`\mathrm{Fr}`, "Fr"), speed, g, across]}
      />
      <p>{p("model.regimes")}</p>
      <p>{p("model.rule_intro")}</p>
      <Equation
        tex={String.raw`V_\mathrm{j} \approx 8\,\sqrt{\frac{\gamma}{\rho\,D}}`}
        reads={p("model.rule")}
        symbols={[
          symbol(String.raw`V_\mathrm{j}`, "Vj", "m/s"),
          symbol(String.raw`\gamma`, "gamma", "N/m"),
          density,
          across,
        ]}
      />
      <p>{p("model.left_out")}</p>
      <Linked text={p("model.to_tapbeads")} exhibit="tapbeads" />
      <Linked text={p("model.to_raindrop")} exhibit="raindrop" />
      <Linked text={p("model.to_superball")} exhibit="superball" />
    </>
  );
}

export function DropjetComputed() {
  const { p, symbol } = useWords();
  const speed = symbol("V", "V", "m/s");
  return (
    <>
      <p>{p("computed.fall_intro")}</p>
      <Equation
        tex={String.raw`V^2 = V_\infty^2\left(1 - e^{-2gh/V_\infty^2}\right)`}
        reads={p("computed.fall")}
        symbols={[speed, symbol(String.raw`V_\infty`, "Vend", "m/s"), symbol("g", "g", "m/s²"), symbol("h", "h", "m")]}
      />
      <p>{p("computed.points")}</p>
      <p>{p("computed.radius")}</p>
      <p>{p("computed.share_intro")}</p>
      <Equation
        tex={String.raw`\frac{E_\mathrm{j}}{E} = \left(\frac{d}{D}\right)^3 \left(\frac{V_\mathrm{j}}{V}\right)^2`}
        reads={p("computed.share")}
        symbols={[
          symbol(String.raw`E_\mathrm{j}`, "Ej", "J"),
          symbol("E", "E", "J"),
          symbol("d", "d", "m"),
          symbol("D", "D", "m"),
          symbol(String.raw`V_\mathrm{j}`, "Vj", "m/s"),
          speed,
        ]}
      />
      <p>{p("computed.rise")}</p>
      <p>{p("computed.drawn")}</p>
    </>
  );
}

export function DropjetTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.needle")}</p>
      <p>{p("sweet.plateau")}</p>
    </>
  );
}

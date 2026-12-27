/**
 * The text below the play of water that swells as it cools: `FourdegreesModel`, `FourdegreesComputed`, `FourdegreesTrick`.
 *
 * Apart from `fourdegrees-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `fourdegrees-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LatticeView } from "./fourdegrees-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fourdegrees.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.fourdegrees.${key}`), symbol };
}

export function FourdegreesModel() {
  const { p, symbol } = useWords();
  const densest = symbol(String.raw`\rho_\text{m}`, "rhom", "kg/m³");
  const density = symbol(String.raw`\rho(T)`, "rho", "kg/m³");
  const gamma = symbol(String.raw`\gamma`, "gamma", "1/K");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h = h_0 + \frac{V_0}{A}\Big( &\frac{\rho_\text{m}}{\rho(T)} - 1 \\ &- \gamma\,(T - T_\text{m})\Big) \end{aligned}`}
        reads={p("model.level")}
        symbols={[
          symbol("h", "h", "mm"),
          symbol("h_0", "h0", "mm"),
          symbol("V_0", "V0", "mm³"),
          symbol("A", "A", "mm²"),
          density,
          densest,
          gamma,
          symbol("T", "T", "°C"),
          symbol(String.raw`T_\text{m}`, "Tm", "°C"),
        ]}
      />
      <p>{p("model.turn_intro")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}}{\mathrm{d}T}\,\frac{\rho_\text{m}}{\rho(T)} = \gamma`}
        reads={p("model.turn")}
        symbols={[density, densest, gamma]}
      />
      <p>{p("model.freeze_intro")}</p>
      <Equation
        tex={String.raw`\frac{V}{V_0} = \rho_\text{m}\left(\frac{f}{\rho_\text{i}} + \frac{1 - f}{\rho_\text{w}}\right)`}
        reads={p("model.freeze")}
        symbols={[
          symbol("V", "V", "mL"),
          symbol("V_0", "V0", "mL"),
          densest,
          symbol("f", "f"),
          symbol(String.raw`\rho_\text{i}`, "rhoi", "kg/m³"),
          symbol(String.raw`\rho_\text{w}`, "rhow", "kg/m³"),
        ]}
      />
      <p>{p("model.bottle")}</p>
    </>
  );
}

export function FourdegreesComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\frac{\rho(T)}{\rho_\text{m}} = 1 - \frac{(T - T_\text{m})^2\,(T + a)}{b\,(T + c)}`}
        reads={p("computed.density")}
        symbols={[
          symbol(String.raw`\rho(T)`, "rho", "kg/m³"),
          symbol(String.raw`\rho_\text{m}`, "rhom", "kg/m³"),
          symbol("T", "T", "°C"),
          symbol(String.raw`T_\text{m}`, "Tm", "°C"),
          symbol("a, c", "ac", "°C"),
          symbol("b", "b", "K²"),
        ]}
      />
      <p>{p("computed.readings")}</p>
      <p>{p("computed.lattice_intro")}</p>
      <Equation
        tex={String.raw`\rho_\text{i} = \frac{m}{8\,(L/\sqrt{3})^3}, \quad \rho_\text{d} = \frac{\sqrt{2}\,m}{L^3}`}
        reads={p("computed.lattice")}
        symbols={[
          symbol(String.raw`\rho_\text{i}`, "rhoi", "kg/m³"),
          symbol(String.raw`\rho_\text{d}`, "rhod", "kg/m³"),
          symbol("m", "m", "kg"),
          symbol("L", "L", "m"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** Other pages about cold water and ice, each with the words that lead to it. */
const LINKS = ["lakefreeze", "heavywater", "supercooling"] as const;

export function FourdegreesTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LatticeView />
        <figcaption className="text-center text-caption text-muted">{p("lattice.caption")}</figcaption>
      </figure>
      <p>{p("sweet.four")}</p>
      <p>{p("sweet.scale")}</p>
      {LINKS.map((id) => (
        <p key={id}>
          {p(`sweet.${id}`)} <TextLink href={exhibitEntry(id).path}>{t(`experiments.exhibits.${id}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

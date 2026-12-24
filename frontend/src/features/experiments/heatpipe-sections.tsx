/**
 * The text below the heat pipe's play: `HeatpipeModel`, `HeatpipeComputed`, `HeatpipeTrick`.
 *
 * Apart from `heatpipe-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `heatpipe-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MeasuredChart } from "./heatpipe-views";

const FLOW = String.raw`\dot m`;
const LIMIT = String.raw`Q_\mathrm{max}`;
const TILT = String.raw`\varphi`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.heatpipe.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.heatpipe.${key}`), symbol };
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

export function HeatpipeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`Q = \dot m\,h`}
        reads={p("model.carry")}
        symbols={[symbol("Q", "Q", "W"), symbol(FLOW, "flow", "kg/s"), symbol("h", "h", "J/kg")]}
      />
      <Equation
        tex={String.raw`\Delta p = \frac{2\sigma}{r} - \rho\,g\,L\,\sin\varphi`}
        reads={p("model.pull")}
        symbols={[
          symbol(String.raw`\Delta p`, "dp", "Pa"),
          symbol(String.raw`\sigma`, "sigma", "N/m"),
          symbol("r", "r", "m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("L", "L", "m"),
          symbol(TILT, "phi", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\dot m_\mathrm{max} = \frac{\rho\,\kappa\,a}{\mu\,\ell}\,\Delta p`}
        reads={p("model.darcy")}
        symbols={[
          symbol(String.raw`\dot m_\mathrm{max}`, "mmax", "kg/s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\kappa`, "kappa", "m²"),
          symbol("a", "a", "m²"),
          symbol(String.raw`\mu`, "mu", "Pa·s"),
          symbol(String.raw`\ell`, "way", "m"),
          symbol(String.raw`\Delta p`, "dp", "Pa"),
        ]}
      />
      <p>{p("model.warm")}</p>
      <Linked text={p("model.bird")} exhibit="bird" />
    </>
  );
}

export function HeatpipeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} Q_\mathrm{max} &= \frac{\rho\,h\,\kappa\,a}{\mu\,\ell}\;\cdot \\ &\quad \left(\frac{2\sigma}{r} - \rho\,g\,L\,\sin\varphi\right) \end{aligned}`}
        reads={p("computed.limit")}
        symbols={[
          symbol(LIMIT, "Qmax", "W"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("h", "h", "J/kg"),
          symbol(String.raw`\kappa`, "kappa", "m²"),
          symbol("a", "a", "m²"),
          symbol(String.raw`\mu`, "mu", "Pa·s"),
          symbol(String.raw`\ell`, "way", "m"),
          symbol(String.raw`\sigma`, "sigma", "N/m"),
          symbol("r", "r", "m"),
          symbol("g", "g", "m/s²"),
          symbol("L", "L", "m"),
          symbol(TILT, "phi", "°"),
        ]}
      />
      <p>{p("computed.fitted")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredChart />
        <figcaption className="text-center text-caption text-muted">{p("measured.caption")}</figcaption>
      </figure>
      <p>{p("computed.rough")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HeatpipeTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`Q = \frac{\lambda\,A\,\Delta T}{\ell}`}
        reads={p("sweet.rod")}
        symbols={[
          symbol("Q", "Q", "W"),
          symbol(String.raw`\lambda`, "lambda", "W/(m·K)"),
          symbol("A", "A", "m²"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol(String.raw`\ell`, "way", "m"),
        ]}
      />
      <p>{p("sweet.price")}</p>
      <Linked text={p("sweet.wire")} exhibit="wire" />
    </>
  );
}

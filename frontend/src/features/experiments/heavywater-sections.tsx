/**
 * The text below the play of the ice cube that sinks: `HeavywaterModel`, `HeavywaterComputed`, `HeavywaterTrick`.
 *
 * Apart from `heavywater-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `heavywater-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StepsView } from "./heavywater-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.heavywater.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.heavywater.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function HeavywaterModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`s = \frac{\rho_\mathrm{i}}{\rho_\mathrm{w}}`}
        reads={p("model.float")}
        symbols={[
          symbol("s", "s"),
          symbol(String.raw`\rho_\mathrm{i}`, "rho_i", "kg/m³"),
          symbol(String.raw`\rho_\mathrm{w}`, "rho_w", "kg/m³"),
        ]}
      />
      <p>{p("model.neutron")}</p>
      <Equation
        tex={String.raw`\frac{\rho_\mathrm{D}}{\rho_\mathrm{H}} \approx \frac{M_\mathrm{D}}{M_\mathrm{H}} = \frac{20.03}{18.02} = 1.11`}
        reads={p("model.places")}
        symbols={[
          symbol(String.raw`\rho_\mathrm{D}`, "rho_D", "kg/m³"),
          symbol(String.raw`\rho_\mathrm{H}`, "rho_H", "kg/m³"),
          symbol(String.raw`M_\mathrm{D}`, "M_D", "g/mol"),
          symbol(String.raw`M_\mathrm{H}`, "M_H", "g/mol"),
        ]}
      />
      <p>{p("model.balance")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p_\mathrm{HDO} &= 2\,d\,(1 - d) \\ p_\mathrm{D_2O} &= d^2 \end{aligned}`}
        reads={p("model.partners")}
        symbols={[
          symbol(String.raw`p_\mathrm{HDO}`, "p_hdo"),
          symbol(String.raw`p_\mathrm{D_2O}`, "p_d2o"),
          symbol("d", "d"),
        ]}
      />
      <p>{p("model.sea")}</p>
      <p>{p("model.melt")}</p>
      <p>{p("model.history")}</p>
      <p>
        {p("model.more")} <ExhibitLink to="iceberg" />, <ExhibitLink to="lakefreeze" />, <ExhibitLink to="diver" />
      </p>
    </>
  );
}

export function HeavywaterComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \rho(x) = \frac{M(x)}{V(x)} \\[4pt] \begin{aligned} M(x) &= (1-x)\,M_\mathrm{H} + x\,M_\mathrm{D} \\ V(x) &= (1-x)\,V_\mathrm{H} + x\,V_\mathrm{D} \end{aligned} \end{gathered}`}
        reads={p("computed.mix")}
        symbols={[
          symbol("x", "x"),
          symbol(String.raw`\rho(x)`, "rho_x", "g/cm³"),
          symbol(String.raw`M_\mathrm{H}`, "M_H", "g/mol"),
          symbol(String.raw`M_\mathrm{D}`, "M_D", "g/mol"),
          symbol(String.raw`V_\mathrm{H}`, "V_H", "cm³/mol"),
          symbol(String.raw`V_\mathrm{D}`, "V_D", "cm³/mol"),
        ]}
      />
      <Equation
        tex={String.raw`x^* = \frac{\rho_\mathrm{w}\,V_\mathrm{H} - M_\mathrm{H}}{\Delta M - \rho_\mathrm{w}\,\Delta V}`}
        reads={p("computed.hover")}
        symbols={[
          symbol("x^*", "x_star"),
          symbol(String.raw`\rho_\mathrm{w}`, "rho_w", "g/cm³"),
          symbol(String.raw`V_\mathrm{H}`, "V_H_ice", "cm³/mol"),
          symbol(String.raw`M_\mathrm{H}`, "M_H", "g/mol"),
          symbol(String.raw`\Delta M`, "delta_M", "g/mol"),
          symbol(String.raw`\Delta V`, "delta_V", "cm³/mol"),
        ]}
      />
      <Equation
        tex={String.raw`v_\infty = \sqrt{\frac{2\,|\Delta\rho|\,g\,a}{c\,\rho_\mathrm{w}}}`}
        reads={p("computed.speed")}
        symbols={[
          symbol(String.raw`v_\infty`, "v", "m/s"),
          symbol(String.raw`\Delta\rho`, "delta_rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("a", "a", "m"),
          symbol("c", "c"),
          symbol(String.raw`\rho_\mathrm{w}`, "rho_w", "kg/m³"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HeavywaterTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.race")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <StepsView />
        <figcaption className="text-center text-caption text-muted">{p("steps_caption")}</figcaption>
      </figure>
      <p>{p("sweet.own")}</p>
    </>
  );
}

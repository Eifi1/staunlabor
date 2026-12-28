/**
 * The text below the play of the chimney that draws: `ChimneydraftModel`, `ChimneydraftComputed`, `ChimneydraftTrick`.
 *
 * Apart from `chimneydraft-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `chimneydraft-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HeatChart } from "./chimneydraft-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Chimney } from "./simulate/chimneydraft";

/** Where to read on: warm air that carries a basket, and a tube whose own draught makes it sing. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["balloon", "to_balloon"],
    ["rijke", "to_rijke"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.chimneydraft.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

/** The two columns' difference, and what it is used up by. */
function PullEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chimneydraft.model.${key}`);
  const s = (key: string) => t(`experiments.chimneydraft.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Delta p = g\,H\,(\rho_o - \rho_i)`}
        reads={m("pull")}
        symbols={[
          { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "Pa" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: String.raw`\rho_o`, meaning: s("rhoo"), unit: "kg/m³" },
          { tex: String.raw`\rho_i`, meaning: s("rhoi"), unit: "kg/m³" },
        ]}
      />
      <p>{m("pull_numbers")}</p>
      <p>{m("way_intro")}</p>
      <Equation
        tex={String.raw`\Delta p = \frac{\rho_i\,v^2}{2}\left(\zeta + \lambda\,\frac{H}{D}\right)`}
        reads={m("way")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{m("way_numbers")}</p>
    </>
  );
}

/** The speed and its limit, and the heat at which the most air passes. */
function FlowEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chimneydraft.model.${key}`);
  const s = (key: string) => t(`experiments.chimneydraft.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} v &= \sqrt{\frac{2\,g\,H\,(T_i/T_o - 1)}{\zeta + \lambda\,H/D}} \\ v_{\max} &= \sqrt{\frac{2\,g\,D}{\lambda}\left(\frac{T_i}{T_o} - 1\right)} \end{aligned}`}
        reads={m("speed")}
        symbols={[
          { tex: "T_i", meaning: s("Ti"), unit: "K" },
          { tex: "T_o", meaning: s("To"), unit: "K" },
          { tex: String.raw`v_{\max}`, meaning: s("vmax"), unit: "m/s" },
        ]}
      />
      <p>{m("speed_numbers")}</p>
      <p>{m("best_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot m = \rho_i\,v\,A &\propto \sqrt{\rho_i\,(\rho_o - \rho_i)} \\ \dot m_{\max}:\quad \rho_i &= \tfrac12\,\rho_o, \quad T_i = 2\,T_o \end{aligned}`}
        reads={m("best")}
        symbols={[
          { tex: String.raw`\dot m`, meaning: s("m"), unit: "kg/s" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <p>{m("best_numbers")}</p>
    </>
  );
}

export function ChimneydraftModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chimneydraft.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PullEquations />
      <FlowEquations />
      <p>{m("summer")}</p>
      <p>{m("tower")}</p>
      <Neighbours />
    </>
  );
}

export function ChimneydraftComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.chimneydraft.computed.${key}`);
  const s = (key: string) => t(`experiments.chimneydraft.symbols.${key}`);
  return (
    <>
      <p>{c("order")}</p>
      <Equation
        tex={String.raw`\rho = \frac{p\,M}{R\,T}`}
        reads={c("density")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick, with the heat's chart for the chimney the reader has set. */
export function ChimneydraftTrick({ chimney }: { chimney: Chimney | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.chimneydraft.sweet.trick")}</p>
      <p>{t("experiments.chimneydraft.sweet.numbers")}</p>
      <p>{t("experiments.chimneydraft.sweet.heat")}</p>
      {chimney && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HeatChart chimney={chimney} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.chimneydraft.heat.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

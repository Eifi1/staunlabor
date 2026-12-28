/**
 * The text below the play of the lid's page: `PotlidModel`, `PotlidComputed`, `PotlidTrick`.
 *
 * Apart from `potlid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `potlid-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { KeepChart } from "./potlid-views";
import type { Setup } from "./simulate/potlid";

const PHI_V = String.raw`\Phi_V`;
const RHO_S = String.raw`\varrho_S`;
const RHO_R = String.raw`\varrho_R`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.potlid.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.potlid.${key}`), symbol };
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

export function PotlidModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`P = \Phi_V + \Phi_O + \Phi_W`}
        reads={p("model.balance")}
        symbols={[
          symbol("P", "P", "W"),
          symbol(PHI_V, "PhiV", "W"),
          symbol(String.raw`\Phi_O`, "PhiO", "W"),
          symbol(String.raw`\Phi_W`, "PhiW", "W"),
        ]}
      />
      <p>{p("model.shares")}</p>
      <Equation
        tex={String.raw`\Phi_V = L\,A\,\beta\,(\varrho_S - \varrho_R)`}
        reads={p("model.vapour")}
        symbols={[
          symbol(PHI_V, "PhiV", "W"),
          symbol("L", "L", "J/kg"),
          symbol("A", "A", "m²"),
          symbol(String.raw`\beta`, "beta", "m/s"),
          symbol(RHO_S, "rhoS", "kg/m³"),
          symbol(RHO_R, "rhoR", "kg/m³"),
        ]}
      />
      <p>{p("model.steep")}</p>
      <p>{p("model.lid")}</p>
      <p>{p("model.heating")}</p>
    </>
  );
}

export function PotlidComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\beta = \frac{D}{d} \cdot 0.230\,\mathrm{Sc}^{1/3}\,\mathrm{Ra}^{0.321}`}
        reads={p("computed.sherwood")}
        symbols={[
          symbol(String.raw`\beta`, "beta", "m/s"),
          symbol("D", "D", "m²/s"),
          symbol("d", "d", "m"),
          symbol(String.raw`\mathrm{Sc}`, "Sc"),
          symbol(String.raw`\mathrm{Ra}`, "Ra"),
        ]}
      />
      <Equation
        tex={String.raw`\mathrm{Ra} = \frac{g\,\Delta\varrho\,d^3}{\varrho\,\nu\,a}`}
        reads={p("computed.rayleigh")}
        symbols={[
          symbol(String.raw`\mathrm{Ra}`, "Ra"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\Delta\varrho`, "dRho", "kg/m³"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("d", "d", "m"),
          symbol(String.raw`\nu`, "nu", "m²/s"),
          symbol("a", "a", "m²/s"),
        ]}
      />
      <p>{p("computed.others")}</p>
      <Equation
        tex={String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = P - \Phi(T)`}
        reads={p("computed.warming")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("c", "c", "J/(kg·K)"),
          symbol("T", "T", "°C"),
          symbol("t", "t", "s"),
          symbol("P", "P", "W"),
          symbol(String.raw`\Phi(T)`, "Phi", "W"),
        ]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PotlidTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <KeepChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.boil")}</p>
      <p>{p("sweet.quick")}</p>
      <Linked text={p("sweet.link_pressure")} exhibit="pressurecooker" />
      <Linked text={p("sweet.link_tower")} exhibit="coolingtower" />
    </>
  );
}

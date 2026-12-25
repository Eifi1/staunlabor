/**
 * The text below the rope into space's play: `SpaceelevatorModel`, `SpaceelevatorComputed`, `SpaceelevatorTrick`. The page
 * holds the state and the play, `spaceelevator-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TaperChart } from "./spaceelevator-views";

/** The pull on a kilogram that turns with the Earth, and where it is naught. */
function PullEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spaceelevator.model.${key}`);
  const s = (key: string) => t(`experiments.spaceelevator.symbols.${key}`);
  return (
    <Equation
      tex={String.raw`a(r) = \frac{GM}{r^2} - \omega^2 r, \qquad r_g = \sqrt[3]{\frac{GM}{\omega^2}}`}
      reads={m("pull")}
      symbols={[
        { tex: "a", meaning: s("a"), unit: "m/s²" },
        { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
        { tex: "r", meaning: s("r"), unit: "m" },
        { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
        { tex: "r_g", meaning: s("rg"), unit: "m" },
      ]}
    />
  );
}

/** The even rope's stress, the tapered rope's slice in balance, and the ratio that follows. */
function RopeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spaceelevator.model.${key}`);
  const s = (key: string) => t(`experiments.spaceelevator.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \sigma(r) &= \varrho\,W(r), \\ W(r) &= \int_R^r a(s)\,\mathrm{d}s \end{aligned}`}
        reads={m("even")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "W", meaning: s("W"), unit: "J/kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <p>{m("thicker")}</p>
      <Equation
        tex={String.raw`T\,\mathrm{d}A = \varrho\,A\,a(r)\,\mathrm{d}r`}
        reads={m("slice")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "Pa" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{A_g}{A_0} = e^{\,\varrho\,W(r_g)/T}`}
        reads={m("ratio")}
        symbols={[
          { tex: "A_g", meaning: s("Ag"), unit: "m²" },
          { tex: "A_0", meaning: s("A0"), unit: "m²" },
          { tex: "W(r_g)", meaning: s("Wg"), unit: "J/kg" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "T", meaning: s("T"), unit: "Pa" },
        ]}
      />
    </>
  );
}

/** Where to read on: the satellite that stands still, the rope between two posts, and the way into space that works. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["geostation", "to_geostation"],
    ["suspension", "to_suspension"],
    ["staging", "to_staging"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.spaceelevator.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SpaceelevatorModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spaceelevator.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PullEquations />
      <RopeEquations />
      <p>{m("materials")}</p>
      <p>{m("measured")}</p>
      <p>{m("cabin")}</p>
      <Neighbours />
    </>
  );
}

export function SpaceelevatorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.spaceelevator.computed.${key}`);
  const s = (key: string) => t(`experiments.spaceelevator.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} A_0 = \frac{m\,a(R)}{T} \\ M = \varrho \int_R^{r_e} A(r)\,\mathrm{d}r \end{gathered}`}
        reads={c("mass")}
        symbols={[
          { tex: "A_0", meaning: s("A0"), unit: "m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "r_e", meaning: s("re"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "Pa" },
        ]}
      />
      <Equation
        tex={String.raw`m_c = \frac{A(r_e)\,T}{-a(r_e)}`}
        reads={c("counter")}
        symbols={[
          { tex: "m_c", meaning: s("mc"), unit: "kg" },
          { tex: "r_e", meaning: s("re"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "T", meaning: s("T"), unit: "Pa" },
        ]}
      />
      <p>{c("even")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SpaceelevatorTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.spaceelevator.sweet.hangs")}</p>
      <p>{t("experiments.spaceelevator.sweet.carries")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TaperChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.spaceelevator.taper.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.spaceelevator.sweet.answer")}</p>
    </>
  );
}

/**
 * The text below fire from air's play: `PistonModel`, `PistonComputed`, `PistonTrick`.
 *
 * Apart from `piston-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `piston-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickChart } from "./piston-views";
import { ignitionK, type Piston } from "./simulate/piston";

/** The squeeze without loss: the temperature, the pressure and the work. */
function SqueezeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.piston.model.${key}`);
  const s = (key: string) => t(`experiments.piston.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`T\,V^{\gamma - 1} = \text{const.} \;\Rightarrow\; T = T_0\,r^{\gamma - 1}, \qquad p = p_0\,r^{\gamma}, \qquad r = \frac{V_0}{V}, \quad \gamma = \frac{7}{5}`}
        reads={m("adiabatic")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "V_0", meaning: s("V0"), unit: "m³" },
          { tex: "r", meaning: s("r") },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
        ]}
      />
      <p>{m("adiabatic_numbers")}</p>
      <Equation
        tex={String.raw`W = \frac{p_0\,V_0}{\gamma - 1}\left(r^{\gamma - 1} - 1\right), \qquad W_\text{iso} = p_0\,V_0 \ln r`}
        reads={m("work")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: String.raw`W_\text{iso}`, meaning: s("Wiso"), unit: "J" },
        ]}
      />
      <p>{m("work_numbers")}</p>
    </>
  );
}

/** The wall's pull on the air's heat, and the time constant it drains with. */
function WallEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.piston.model.${key}`);
  const s = (key: string) => t(`experiments.piston.symbols.${key}`);
  return (
    <>
      <p>{m("wall_intro")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}T}{\mathrm{d}t} = -(\gamma - 1)\,\frac{T}{V}\,\frac{\mathrm{d}V}{\mathrm{d}t} - \frac{T - T_0}{\tau}`}
        reads={m("cooling")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\tau = \frac{p}{(\gamma - 1)\,T\,k(T)\left(j_{01}^2/R^2 + \pi^2/\ell^2\right)}, \qquad \ell = \frac{V}{V_0}\,L, \quad j_{01} = 2.40483`}
        reads={m("tau")}
        symbols={[
          { tex: "k(T)", meaning: s("k"), unit: "W/(m·K)" },
          { tex: "j_{01}", meaning: s("j01") },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("tau_numbers")}</p>
    </>
  );
}

/** When the tinder catches: its ignition temperature, and the least squeeze without loss. */
function TinderEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.piston.model.${key}`);
  const s = (key: string) => t(`experiments.piston.symbols.${key}`);
  return (
    <>
      <p>{m("tinder_intro")}</p>
      <Equation
        tex={String.raw`r^* = \left(\frac{T_z}{T_0}\right)^{1/(\gamma - 1)}`}
        reads={m("least")}
        symbols={[
          { tex: "r^*", meaning: s("rstar") },
          { tex: "T_z", meaning: s("Tz"), unit: "K" },
        ]}
      />
      <p>{m("tinder_numbers")}</p>
      <p>{m("race_numbers")}</p>
    </>
  );
}

export function PistonModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.piston.model.intro")}</p>
      <SqueezeEquations />
      <WallEquations />
      <TinderEquations />
    </>
  );
}

export function PistonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.piston.computed.${key}`);
  const s = (key: string) => t(`experiments.piston.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}}{\mathrm{d}t}\begin{pmatrix} T \\ W \end{pmatrix} = \begin{pmatrix} -(\gamma - 1)\,T\,\dot V/V - (T - T_0)/\tau \\ -p\,\dot V \end{pmatrix}, \qquad V = V_0\left(1 - \Big(1 - \frac{1}{r}\Big)\frac{t}{t_s}\right), \qquad p = p_0\,\frac{V_0}{V}\,\frac{T}{T_0}`}
        reads={c("equations")}
        symbols={[
          { tex: String.raw`\dot V`, meaning: s("Vdot"), unit: "m³/s" },
          { tex: "t_s", meaning: s("ts"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PistonTrick({ piston }: { piston: Piston | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.piston.sweet.trick")}</p>
      <p>{t("experiments.piston.sweet.numbers")}</p>
      {piston && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickChart piston={piston} ignitionK={ignitionK("cotton")} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.piston.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

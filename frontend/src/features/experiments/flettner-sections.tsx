/**
 * The text below the play of the ship that sails with cylinders: `FlettnerModel`, `FlettnerComputed`, `FlettnerTrick`.
 *
 * Apart from `flettner-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `flettner-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./flettner-views";

/** The wind felt, the drums' spin ratio and the forces it gives. */
function WindEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.flettner.model.${key}`);
  const s = (key: string) => t(`experiments.flettner.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`u^2 = W^2 + V^2 + 2\,W V \cos\gamma`}
        reads={m("felt")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "W", meaning: s("W"), unit: "m/s" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`r = \frac{\pi\,d\,n}{u}`}
        reads={m("ratio")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L &= \tfrac{1}{2}\,\rho\,c_L\,A\,u^2 \\ D &= \tfrac{1}{2}\,\rho\,c_D\,A\,u^2 \\ T &= L \sin\beta - D \cos\beta \end{aligned}`}
        reads={m("forces")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "N" },
          { tex: "D", meaning: s("D"), unit: "N" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c_L", meaning: s("cL") },
          { tex: "c_D", meaning: s("cD") },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\tan\beta_0 = \frac{c_D}{c_L}`}
        reads={m("least")}
        symbols={[
          { tex: String.raw`\beta_0`, meaning: s("beta0"), unit: "°" },
          { tex: "c_D", meaning: s("cD") },
          { tex: "c_L", meaning: s("cL") },
        ]}
      />
    </>
  );
}

export function FlettnerModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.flettner.model.${key}`);
  const s = (key: string) => t(`experiments.flettner.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <WindEquations />
      <Equation
        tex={String.raw`T = R_0 \left(\frac{V}{V_0}\right)^{2}`}
        reads={m("hull")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "R_0", meaning: s("R0"), unit: "N" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: "V_0", meaning: s("V0"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} P_M &= \tfrac{1}{2}\,\rho\,c_P\,A\,u^3 \\ P_S &= P_0 \left(\frac{V}{V_0}\right)^{3} \end{aligned}`}
        reads={m("power")}
        symbols={[
          { tex: "P_M", meaning: s("PM"), unit: "W" },
          { tex: "c_P", meaning: s("cP") },
          { tex: "P_S", meaning: s("PS"), unit: "W" },
          { tex: "P_0", meaning: s("P0"), unit: "W" },
        ]}
      />
      <p>
        {m("kin")} <TextLink href={exhibitEntry("sail").path}>{t("experiments.exhibits.sail.title")}</TextLink>{" "}
        <TextLink href={exhibitEntry("topspin").path}>{t("experiments.exhibits.topspin.title")}</TextLink>
      </p>
    </>
  );
}

export function FlettnerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.flettner.computed.${key}`);
  const s = (key: string) => t(`experiments.flettner.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} c_L &= -0.0046\,r^5 + 0.1145\,r^4 \\ &\quad - 0.9817\,r^3 + 3.1309\,r^2 \\ &\quad - 0.1039\,r \\ c_D &= -0.0017\,r^5 + 0.0464\,r^4 \\ &\quad - 0.4424\,r^3 + 1.7243\,r^2 \\ &\quad - 1.641\,r + 0.6375 \\ c_P &= 0.0001\,r^5 - 0.0004\,r^4 \\ &\quad + 0.0143\,r^3 - 0.0168\,r^2 \\ &\quad + 0.0234\,r \end{aligned}`}
        reads={c("fits")}
        symbols={[
          { tex: "c_L", meaning: s("cL") },
          { tex: "c_D", meaning: s("cD") },
          { tex: "c_P", meaning: s("cP") },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <p>{c("beyond")}</p>
      <p>{c("solved")}</p>
      <p>{c("ship")}</p>
      <p>{c("compared")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FlettnerTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.flettner.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("trial")}</p>
      <p>{w("dispute")}</p>
      <p>{w("why_not")}</p>
    </>
  );
}

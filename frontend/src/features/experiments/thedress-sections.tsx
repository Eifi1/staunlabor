/**
 * The text below the dress's play: `ThedressModel`, `ThedressComputed`, `ThedressTrick`. The page holds the state and the
 * play, `thedress-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Lamp } from "./simulate/thedress";
import { PairView } from "./thedress-views";

/** The light that arrives, and the cloth in white daylight once the lamp is divided out. */
function LightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.thedress.model.${key}`);
  const s = (key: string) => t(`experiments.thedress.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`S_i = B\,E_i\,r_i, \qquad i = L, M, S`}
        reads={m("light")}
        symbols={[
          { tex: "S_i", meaning: s("S") },
          { tex: "B", meaning: s("B") },
          { tex: "E_i", meaning: s("E") },
          { tex: "r_i", meaning: s("r") },
        ]}
      />
      <Equation
        tex={String.raw`r_i = \frac{S_i}{B\,E_i}, \qquad W_i' = r_i\,W_i`}
        reads={m("divided")}
        symbols={[
          { tex: "r_i", meaning: s("r") },
          { tex: "W_i", meaning: s("W") },
          { tex: "W_i'", meaning: s("seen") },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["samegrey", "to_samegrey"],
    ["afterimage", "to_afterimage"],
    ["glow", "to_glow"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.thedress.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ThedressModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.thedress.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <LightEquations />
      <p>{m("people")}</p>
      <p>{m("scenes")}</p>
      <p>{m("why")}</p>
      <Neighbours />
    </>
  );
}

export function ThedressComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.thedress.computed.${key}`);
  const s = (key: string) => t(`experiments.thedress.symbols.${key}`);
  return (
    <>
      <p>{c("pixels")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= 0.4002\,X + 0.7076\,Y \\ & \quad {} - 0.0808\,Z \\ M &= -0.2263\,X + 1.1653\,Y \\ & \quad {} + 0.0457\,Z \\ S &= 0.9182\,Z \end{aligned}`}
        reads={c("cones")}
        symbols={[
          { tex: "X, Y, Z", meaning: s("XYZ") },
          { tex: "L, M, S", meaning: s("LMS") },
        ]}
      />
      <Equation
        tex={String.raw`L^* = 116\,\sqrt[3]{Y} - 16`}
        reads={c("lightness")}
        symbols={[
          { tex: "L^*", meaning: s("lightness") },
          { tex: "Y", meaning: s("Y") },
        ]}
      />
      <p>{c("names")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ThedressTrick({ lamps }: { lamps: readonly [Lamp, Lamp] }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.thedress.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <PairView lamps={lamps} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("axis")}</p>
      <p>{w("bright")}</p>
    </>
  );
}

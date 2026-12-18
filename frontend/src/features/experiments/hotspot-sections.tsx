/**
 * The text below the hot spot's play: `HotspotModel`, `HotspotComputed`,
 * `HotspotTrick`.
 *
 * Apart from `hotspot-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hotspot-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TRICK_LAMPS, TrickView } from "./hotspot-views";
import { lampLight, type Lamp, type Mirror } from "./simulate/hotspot";

/** The trick's mirror and lamp: the page's start, which the defaults carry. */
export interface TrickStart {
  mirror: Mirror;
  lamp: Lamp;
}

export function HotspotModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hotspot.model.${key}`);
  const s = (key: string) => t(`experiments.hotspot.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{1}{g} + \frac{1}{b} = \frac{1}{f}, \qquad s' = s\,\frac{b}{g}`}
        reads={m("mirror")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "s'", meaning: s("sp"), unit: "m" },
        ]}
      />
      <p>{m("lamp_intro")}</p>
      <Equation
        tex={String.raw`I = \frac{2\,\eta\,P}{4\pi}, \qquad L = \frac{I}{\pi s^2/4}`}
        reads={m("lamp")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "W/sr" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "L", meaning: s("L"), unit: "W/(m²·sr)" },
        ]}
      />
      <p>{m("etendue_intro")}</p>
      <Equation
        tex={String.raw`E = R\,L\,\pi\,\sin^2\theta, \qquad \sin^2\theta = \frac{\rho^2}{\rho^2 + z^2}`}
        reads={m("etendue")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "W/m²" },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <p>{m("disc_intro")}</p>
      <Equation
        tex={String.raw`\rho = \min\!\left(a,\ \frac{\beta\,z}{\lvert 1 - \kappa z\rvert}\right), \qquad \beta = \frac{s}{2g}, \qquad \kappa = \frac{1}{f} - \frac{1}{g}`}
        reads={m("disc")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/m" },
        ]}
      />
      <p>{m("zone_intro")}</p>
      <Equation
        tex={String.raw`z_1 = \frac{a}{\beta + a\kappa}, \qquad z_2 = \frac{a}{a\kappa - \beta}`}
        reads={m("zone")}
        symbols={[
          { tex: "z_1", meaning: s("z1"), unit: "m" },
          { tex: "z_2", meaning: s("z2"), unit: "m" },
        ]}
      />
      <p>{m("near_intro")}</p>
      <Equation
        tex={String.raw`d = \sqrt{\frac{I}{E}}`}
        reads={m("near")}
        symbols={[{ tex: "d", meaning: s("d"), unit: "m" }]}
      />
      <p>{m("sun_intro")}</p>
      <Equation
        tex={String.raw`L_\odot = \frac{E_\odot}{\Omega}, \qquad \Omega = 2\pi\,(1 - \cos\alpha), \qquad \sin\alpha = \frac{R_\odot}{\text{au}}`}
        reads={m("sun")}
        symbols={[
          { tex: String.raw`L_\odot`, meaning: s("Lsun"), unit: "W/(m²·sr)" },
          { tex: String.raw`E_\odot`, meaning: s("Esun"), unit: "W/m²" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "sr" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: String.raw`R_\odot`, meaning: s("Rsun"), unit: "m" },
          { tex: String.raw`\text{au}`, meaning: s("au"), unit: "m" },
        ]}
      />
      <p>{m("card_intro")}</p>
      <Equation
        tex={String.raw`2\sigma\left(T^4 - T_0^4\right) = E`}
        reads={m("card")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "W/(m²·K⁴)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
        ]}
      />
    </>
  );
}

export function HotspotComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hotspot.computed.${key}`);
  const s = (key: string) => t(`experiments.hotspot.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`E = R\,L\,\pi\,\frac{\beta^2}{\beta^2 + (1 - \kappa z)^2} \qquad (z < z_1 \text{ or } z > z_2)`}
        reads={c("outside")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "W/m²" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function HotspotTrick({ start }: { start: TrickStart | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.hotspot.sweet.trick")}</p>
      <p>{t("experiments.hotspot.sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView
            mirror={start.mirror}
            lights={TRICK_LAMPS.map((g) => lampLight({ ...start.lamp, distance_m: g }))}
          />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.hotspot.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

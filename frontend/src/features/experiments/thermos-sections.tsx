/**
 * The text below the thermos flask's play: `ThermosModel`, `ThermosComputed`, `ThermosTrick`.
 *
 * Apart from `thermos-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `thermos-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Flask } from "./simulate/thermos";
import { TrickView } from "./thermos-views";

export function ThermosModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.thermos.model.${key}`);
  const s = (key: string) => t(`experiments.thermos.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`P_L = A\,\frac{k_0}{d}\,\frac{T - T_w}{1 + \dfrac{C\,T_L}{p\,d}}`}
        reads={m("gas")}
        symbols={[
          { tex: "P_L", meaning: s("PL"), unit: "W" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "k_0", meaning: s("k0"), unit: "W/(m·K)" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_w", meaning: s("Tw"), unit: "K" },
          { tex: "C", meaning: s("C"), unit: "m·K/N" },
          { tex: "T_L", meaning: s("TL"), unit: "K" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
        ]}
      />
      <p>{m("gas_numbers")}</p>
      <p>{m("convection")}</p>
      <Equation
        tex={String.raw`P_S = A\,\sigma\,\frac{T^4 - T_w^4}{\dfrac{2}{\varepsilon} - 1}`}
        reads={m("radiation")}
        symbols={[
          { tex: "P_S", meaning: s("PS"), unit: "W" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "W/(m²·K⁴)" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
      <p>{m("radiation_numbers")}</p>
      <p>
        {m("camera")} <TextLink href={exhibitEntry("thermal").path}>{t("experiments.exhibits.thermal.title")}</TextLink>
      </p>
      <Equation
        tex={String.raw`P_H = G\,(T - T_a)`}
        reads={m("neck")}
        symbols={[
          { tex: "P_H", meaning: s("PH"), unit: "W" },
          { tex: "G", meaning: s("G"), unit: "W/K" },
          { tex: "T_a", meaning: s("Ta"), unit: "K" },
        ]}
      />
      <p>{m("neck_numbers")}</p>
      <p>{m("cold")}</p>
      <p>{m("dewar")}</p>
      <p>
        {m("mug")} <TextLink href={exhibitEntry("coffee").path}>{t("experiments.exhibits.coffee.title")}</TextLink>
      </p>
    </>
  );
}

export function ThermosComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.thermos.computed.${key}`);
  const s = (key: string) => t(`experiments.thermos.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P_L + P_S = A\,h\,(T_w - T_a)`}
        reads={c("wall")}
        symbols={[
          { tex: "P_L", meaning: s("PL"), unit: "W" },
          { tex: "P_S", meaning: s("PS"), unit: "W" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "h", meaning: s("h"), unit: "W/(m²·K)" },
          { tex: "T_w", meaning: s("Tw"), unit: "K" },
          { tex: "T_a", meaning: s("Ta"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = -(P_L + P_S + P_H)`}
        reads={c("cooling")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "P_H", meaning: s("PH"), unit: "W" },
        ]}
      />
      <p>{c("fitted")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ThermosTrick({ flask }: { flask: Flask | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.thermos.sweet.answer")}</p>
      <p>{t("experiments.thermos.sweet.pump")}</p>
      {flask && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView flask={flask} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.thermos.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

/**
 * The text below where did the earth shake?'s play: `QuakeModel`, `QuakeComputed`, `QuakeTrick`.
 *
 * Apart from `quake-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `quake-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./quake-views";
import { figures, type Quake } from "./simulate/quake";

/** The two waves' times and the lag that gives the distance. */
function WaveEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.quake.model.${key}`);
  const s = (key: string) => t(`experiments.quake.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`t_P = \frac{r}{v_P}, \qquad t_S = \frac{r}{v_S}, \qquad r = \sqrt{d^2 + h^2}`}
        reads={m("times")}
        symbols={[
          { tex: "t_P, t_S", meaning: s("tPS"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "km" },
          { tex: "v_P, v_S", meaning: s("vPS"), unit: "km/s" },
          { tex: "d", meaning: s("d"), unit: "km" },
          { tex: "h", meaning: s("h"), unit: "km" },
        ]}
      />
      <p>{m("speeds")}</p>
      <Equation
        tex={String.raw`\Delta t = t_S - t_P = r\left(\frac{1}{v_S} - \frac{1}{v_P}\right) \quad\Rightarrow\quad r = \Delta t\,\frac{v_P\,v_S}{v_P - v_S}`}
        reads={m("lag")}
        symbols={[{ tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" }]}
      />
      <p>{m("lag_numbers")}</p>
    </>
  );
}

/** The circles round the stations, and the magnitude from the swing. */
function PlaceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.quake.model.${key}`);
  const s = (key: string) => t(`experiments.quake.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`(x - x_i)^2 + (y - y_i)^2 + h^2 = r_i^2, \qquad i = 1, 2, 3`}
        reads={m("spheres")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "km" },
          { tex: "x_i, y_i", meaning: s("xiyi"), unit: "km" },
          { tex: "r_i", meaning: s("ri"), unit: "km" },
        ]}
      />
      <p>{m("circles_numbers")}</p>
      <Equation
        tex={String.raw`M_L = \log_{10} A + 1.11\,\log_{10} R + 0.00189\,R - 2.09`}
        reads={m("magnitude")}
        symbols={[
          { tex: "M_L", meaning: s("ML") },
          { tex: "A", meaning: s("A"), unit: "nm" },
          { tex: "R", meaning: s("R"), unit: "km" },
        ]}
      />
      <p>{m("magnitude_numbers")}</p>
    </>
  );
}

export function QuakeModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.quake.model.intro")}</p>
      <WaveEquations />
      <PlaceEquations />
      <p>{t("experiments.quake.model.real")}</p>
    </>
  );
}

export function QuakeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.quake.computed.${key}`);
  const s = (key: string) => t(`experiments.quake.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`2(x_j - x_1)\,x + 2(y_j - y_1)\,y = r_1^2 - r_j^2 + x_j^2 - x_1^2 + y_j^2 - y_1^2, \quad j = 2, 3; \qquad h^2 = r_i^2 - (x - x_i)^2 - (y - y_i)^2`}
        reads={c("chords")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "km" },
          { tex: "x_i, y_i", meaning: s("xiyi"), unit: "km" },
          { tex: "r_i", meaning: s("ri"), unit: "km" },
          { tex: "h", meaning: s("h"), unit: "km" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function QuakeTrick({ quake }: { quake: Quake | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.quake.sweet.trick")}</p>
      <p>{t("experiments.quake.sweet.numbers")}</p>
      {quake && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView quake={quake} shown={figures(quake)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.quake.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

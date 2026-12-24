/**
 * The text below ebb and flow's play: `TidesModel`, `TidesComputed`, `TidesTrick`.
 *
 * Apart from `tides-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tides-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, type Sky } from "./simulate/tides";
import { TrickView } from "./tides-views";

/** The tidal acceleration and the equilibrium tide it raises. */
function ForceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tides.model.${key}`);
  const s = (key: string) => t(`experiments.tides.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`a_\parallel = \frac{GM}{(d - a)^2} - \frac{GM}{d^2} \approx \frac{2\,GM\,a}{d^3}, \qquad a_\perp \approx -\frac{GM\,a}{d^3}`}
        reads={m("pull")}
        symbols={[
          { tex: String.raw`a_\parallel`, meaning: s("a_along"), unit: "m/s²" },
          { tex: String.raw`a_\perp`, meaning: s("a_across"), unit: "m/s²" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("pull_numbers")}</p>
      <Equation
        tex={String.raw`\eta = \frac{m}{M}\,\frac{a^4}{d^3}\,P_2(\cos\xi), \qquad P_2(z) = \tfrac{1}{2}\left(3z^2 - 1\right), \qquad h = \frac{m}{M}\,\frac{a^4}{d^3}`}
        reads={m("tide")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "rad" },
          { tex: "P_2", meaning: s("P2") },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("tide_numbers")}</p>
    </>
  );
}

/** The place on the turning earth, the clock's periods and the half day's range. */
function PlaceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tides.model.${key}`);
  const s = (key: string) => t(`experiments.tides.symbols.${key}`);
  return (
    <>
      <p>{m("place_intro")}</p>
      <Equation
        tex={String.raw`\eta(t) = h_M\,P_2(\cos H_M) + h_S\,P_2(\cos H_S), \qquad H_S = \frac{2\pi t}{T_\odot}, \quad H_M = H_S - \alpha(t)`}
        reads={m("place")}
        symbols={[
          { tex: "h_M, h_S", meaning: s("hMS"), unit: "m" },
          { tex: "H_M, H_S", meaning: s("H"), unit: "rad" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: String.raw`T_\odot`, meaning: s("Tsun"), unit: "h" },
        ]}
      />
      <Equation
        tex={String.raw`T_L = \left(\frac{1}{T_*} - \frac{1}{T_m}\right)^{-1}, \qquad T_\odot = \left(\frac{1}{T_*} - \frac{1}{T_y}\right)^{-1}, \qquad T_{\mathrm{syn}} = \left(\frac{1}{T_m} - \frac{1}{T_y}\right)^{-1}`}
        reads={m("periods")}
        symbols={[
          { tex: "T_L", meaning: s("TL"), unit: "h" },
          { tex: "T_*", meaning: s("Tstar"), unit: "h" },
          { tex: "T_m", meaning: s("Tm"), unit: "d" },
          { tex: "T_y", meaning: s("Ty"), unit: "d" },
          { tex: String.raw`T_{\mathrm{syn}}`, meaning: s("Tsyn"), unit: "d" },
        ]}
      />
      <p>{m("periods_numbers")}</p>
      <Equation
        tex={String.raw`R(\alpha) = \tfrac{3}{2}\sqrt{h_M^2 + h_S^2 + 2\,h_M h_S \cos 2\alpha}`}
        reads={m("range")}
        symbols={[{ tex: "R", meaning: s("R"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`\frac{h_S}{h_M} = \frac{m_S}{m_M}\left(\frac{d_M}{d_S}\right)^3`}
        reads={m("ratio")}
        symbols={[
          { tex: "m_M, m_S", meaning: s("mMS"), unit: "kg" },
          { tex: "d_M, d_S", meaning: s("dMS"), unit: "m" },
        ]}
      />
      <p>{m("range_numbers")}</p>
    </>
  );
}

export function TidesModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tides.model.intro")}</p>
      <ForceEquations />
      <PlaceEquations />
      <p>{t("experiments.tides.model.real")}</p>
    </>
  );
}

export function TidesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tides.computed.${key}`);
  const s = (key: string) => t(`experiments.tides.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}\eta}{\mathrm{d}t} = -\tfrac{3}{2}\left(h_M\,\omega_M \sin 2H_M + h_S\,\omega_S \sin 2H_S\right), \qquad \omega_M = \frac{2\pi}{T_L}, \quad \omega_S = \frac{2\pi}{T_\odot}`}
        reads={c("rate")}
        symbols={[
          { tex: String.raw`\mathrm{d}\eta/\mathrm{d}t`, meaning: s("rate"), unit: "m/h" },
          { tex: String.raw`\omega_M, \omega_S`, meaning: s("omega"), unit: "rad/h" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TidesTrick({ sky }: { sky: Sky | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tides.sweet.trick")}</p>
      <p>{t("experiments.tides.sweet.numbers")}</p>
      {sky && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView sky={sky} shown={figures(sky, 0)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.tides.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

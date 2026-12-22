/**
 * The text below the play of "The glacier flows": `GlacierModel`,
 * `GlacierComputed`, `GlacierTrick`.
 *
 * `glacier-page.tsx` holds the state and the play, `glacier-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ProfileChart, ThicknessChart } from "./glacier-views";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.glacier.model.${key}`),
    c: (key: string) => t(`experiments.glacier.computed.${key}`),
    s: (key: string) => t(`experiments.glacier.symbols.${key}`),
  };
}

/** What drives the ice and what the same symbols mean in every formula. */
function useSlope() {
  const { s } = useWords();
  return [
    { tex: "f", meaning: s("f") },
    { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
    { tex: "g", meaning: s("g"), unit: "m/s²" },
    { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
  ];
}

/** How ice gives way, and what pulls at it. */
function LawEquations() {
  const { m, s } = useWords();
  const slope = useSlope();
  return (
    <>
      <Equation
        tex={String.raw`\dot\varepsilon = A\,\tau^n, \qquad n = 3`}
        reads={m("glen")}
        symbols={[
          { tex: String.raw`\dot\varepsilon`, meaning: s("rate"), unit: "1/s" },
          { tex: "A", meaning: s("A"), unit: "1/(s·Pa³)" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("glen_numbers")}</p>
      <Equation
        tex={String.raw`\tau(d) = f\,\rho\,g\,d\,\sin\alpha`}
        reads={m("stress")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: "d", meaning: s("d"), unit: "m" },
          ...slope,
        ]}
      />
      <p>{m("stress_numbers")}</p>
    </>
  );
}

/** How fast it all moves, and by what power of the thickness. */
function SpeedEquations() {
  const { m, s } = useWords();
  const slope = useSlope();
  return (
    <>
      <Equation
        tex={String.raw`u(d) = \frac{2A}{n+1}\,\left(f\,\rho\,g\,\sin\alpha\right)^n \left(H^{n+1} - d^{\,n+1}\right)`}
        reads={m("speed")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "1/(s·Pa³)" },
          { tex: "n", meaning: s("n") },
          ...slope,
        ]}
      />
      <p>{m("speed_numbers")}</p>
      <Equation
        tex={String.raw`\frac{u(2H)}{u(H)} = 2^{\,n+1} = 16`}
        reads={m("sixteen")}
        symbols={[
          { tex: "u(H), u(2H)", meaning: s("u_thick"), unit: "m/s" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("sixteen_numbers")}</p>
    </>
  );
}

/** Cold ice, tough ice and ice that slides. */
function IceEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`A(T) = A_{10}\,\exp\!\left[-\frac{Q}{R}\left(\frac{1}{T} - \frac{1}{263.15\ \mathrm{K}}\right)\right]`}
        reads={m("cold")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "1/(s·Pa³)" },
          { tex: "A_{10}", meaning: s("A10"), unit: "1/(s·Pa³)" },
          { tex: "Q", meaning: s("Q"), unit: "J/mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("cold_numbers")}</p>
      <Equation
        tex={String.raw`\eta = \frac{1}{2A\,\tau^2}`}
        reads={m("tough")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
          { tex: "A", meaning: s("A"), unit: "1/(s·Pa³)" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
        ]}
      />
      <p>{m("tough_numbers")}</p>
      <Equation
        tex={String.raw`u_0 = u(0) + u_b, \qquad u_b = s\,u_0`}
        reads={m("slide")}
        symbols={[
          { tex: "u_0", meaning: s("u0"), unit: "m/s" },
          { tex: "u(0)", meaning: s("creep"), unit: "m/s" },
          { tex: "u_b", meaning: s("ub"), unit: "m/s" },
          { tex: "s", meaning: s("share") },
        ]}
      />
      <p>{m("slide_numbers")}</p>
    </>
  );
}

export function GlacierModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <LawEquations />
      <SpeedEquations />
      <IceEquations />
      <p>{m("measured")}</p>
      <p>{m("shrinks")}</p>
    </>
  );
}

export function GlacierComputed() {
  const { c, s } = useWords();
  const slope = useSlope();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}u}{\mathrm{d}d} = -2A\left(f\,\rho\,g\,d\,\sin\alpha\right)^n, \qquad u(H) = 0, \qquad x(t) = x_0 + (u + u_b)\,t`}
        reads={c("equation")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "1/(s·Pa³)" },
          { tex: "n", meaning: s("n") },
          ...slope,
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "x_0", meaning: s("x0"), unit: "m" },
          { tex: "u_b", meaning: s("ub"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function GlacierTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.glacier.sweet.trick")}</p>
      <p>{t("experiments.glacier.sweet.numbers")}</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <figure className="space-y-1">
          <ProfileChart />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.glacier.chart.caption_profile")}
          </figcaption>
        </figure>
        <figure className="space-y-1">
          <ThicknessChart />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.glacier.chart.caption_thickness")}
          </figcaption>
        </figure>
      </div>
    </>
  );
}

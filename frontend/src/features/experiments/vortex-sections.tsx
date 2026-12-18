/**
 * The text below the vortex street's play: `VortexModel`, `VortexComputed`, `VortexTrick`.
 *
 * Apart from `vortex-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `vortex-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { StrouhalChart } from "./vortex-views";

export function VortexModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.vortex.model.${key}`);
  const s = (key: string) => t(`experiments.vortex.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`Re = \frac{U\,D}{\nu}, \qquad \nu = \frac{\mu}{\rho}`}
        reads={m("reynolds")}
        symbols={[
          { tex: "Re", meaning: s("Re") },
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("eddies_intro")}</p>
      <Equation
        tex={String.raw`\frac{L}{D} = 2.28\,\frac{Re - Re_s}{40 - Re_s}, \qquad Re_s = 6.29 \le Re < Re_c = 47`}
        reads={m("eddies")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "Re_s", meaning: s("Res") },
          { tex: "Re_c", meaning: s("Rec") },
        ]}
      />
      <p>{m("street_intro")}</p>
      <Equation
        tex={String.raw`f = St\,\frac{U}{D}`}
        reads={m("strouhal")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "St", meaning: s("St") },
        ]}
      />
      <Equation
        tex={String.raw`St = 0.212\left(1 - \frac{21.2}{Re}\right)\ \ (47 \le Re < 150), \qquad St = 0.212\left(1 - \frac{12.7}{Re}\right)\ \ (300 \le Re \le 10^4)`}
        reads={m("roshko")}
        symbols={[
          { tex: "St", meaning: s("St") },
          { tex: "Re", meaning: s("Re") },
        ]}
      />
      <p>{m("karman_intro")}</p>
      <Equation
        tex={String.raw`\frac{h}{\lambda} = \frac{1}{\pi}\,\operatorname{arcosh}\sqrt{2} = 0.281, \qquad V = \frac{\Gamma}{2\lambda}\,\tanh\frac{\pi h}{\lambda} = \frac{\Gamma}{2\sqrt{2}\,\lambda}`}
        reads={m("karman")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "m²/s" },
        ]}
      />
      <Equation
        tex={String.raw`u_s = c\,U, \qquad \lambda = \frac{u_s}{f}, \qquad h = 0.281\,\lambda, \qquad \Gamma = 2\sqrt{2}\,\lambda\,(U - u_s), \qquad c = 0.81`}
        reads={m("page_street")}
        symbols={[
          { tex: "u_s", meaning: s("us"), unit: "m/s" },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function VortexComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.vortex.computed.${key}`);
  const s = (key: string) => t(`experiments.vortex.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\varphi(t) = \int_0^t f\,dt', \qquad x_k = x_0 + \lambda\left(\varphi - \frac{k}{2}\right), \qquad y_k = (-1)^k\,\frac{h}{2}`}
        reads={c("phase")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "k", meaning: s("k") },
          { tex: "x_k, y_k", meaning: s("xy"), unit: "m" },
          { tex: "x_0", meaning: s("x0"), unit: "m" },
        ]}
      />
      <p>{c("count")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VortexTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.vortex.sweet.trick")}</p>
      <p>{t("experiments.vortex.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <StrouhalChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.vortex.chart.caption")}</figcaption>
      </figure>
      <p>{t("experiments.vortex.sweet.quoted")}</p>
    </>
  );
}

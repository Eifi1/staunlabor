/**
 * The text below the echo tube's play: `EchoModel`, `EchoComputed`, `EchoTrick`.
 *
 * Apart from `echo-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `echo-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ArrivalChart } from "./echo-views";
import type { Tube } from "./simulate/echo";
import { useExperimentsDefaults } from "./use-experiments";

export function EchoModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.echo.model.${key}`);
  const s = (key: string) => t(`experiments.echo.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`c = 331.3\ \tfrac{\text{m}}{\text{s}}\,\sqrt{1 + \frac{\theta}{273.15\ ^\circ\text{C}}}, \qquad t_E = \frac{2L}{c}`}
        reads={m("delay")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°C" },
          { tex: "t_E", meaning: s("tE"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("walls_intro")}</p>
      <Equation
        tex={String.raw`\alpha = \frac{1}{a\,c}\,\sqrt{\pi f \nu}\,\left(1 + \frac{\gamma - 1}{\sqrt{\mathrm{Pr}}}\right)`}
        reads={m("walls")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: String.raw`\mathrm{Pr}`, meaning: s("Pr") },
        ]}
      />
      <p>{m("end_intro")}</p>
      <Equation
        tex={String.raw`R = -\left(1 + i\,\frac{ka}{\alpha_R}\right)^{-(1 + \nu_R)}, \qquad |R| \approx 1 - \frac{(ka)^2}{2}, \qquad \delta \approx 0.6133\,a`}
        reads={m("end")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\alpha_R, \nu_R`, meaning: s("fit") },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
        ]}
      />
      <p>{m("end_numbers")}</p>
      <p>{m("cross_intro")}</p>
      <Equation
        tex={String.raw`f_c = \frac{j'_{11}\,c}{\pi d}, \qquad v_g = c\,\sqrt{1 - \left(\frac{f_c}{f}\right)^2}`}
        reads={m("cross")}
        symbols={[
          { tex: "f_c", meaning: s("fc"), unit: "Hz" },
          { tex: "j'_{11}", meaning: s("j11") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "v_g", meaning: s("vg"), unit: "m/s" },
        ]}
      />
      <p>{m("sweep")}</p>
      <p>{m("choices")}</p>
    </>
  );
}

export function EchoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.echo.computed.${key}`);
  const s = (key: string) => t(`experiments.echo.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`H(f) = R(ka)\,e^{-2L\alpha}\,e^{-2iL(k + \alpha)} + s\,R(k_z a)\,e^{-2L\alpha/q}\,e^{-2iL(k_z + \alpha/q)}, \qquad q = \sqrt{1 - \left(\frac{f_c}{f}\right)^2}, \quad k_z = q\,k`}
        reads={c("trip")}
        symbols={[
          { tex: "H", meaning: s("H") },
          { tex: "s", meaning: s("s") },
          { tex: "q", meaning: s("q") },
          { tex: "k_z", meaning: s("kz"), unit: "1/m" },
        ]}
      />
      <Equation
        tex={String.raw`p(t) = \operatorname{Re} \sum_{n=0}^{N/2} w_n\,C(f_n)\,H(f_n)\,e^{2\pi i f_n t}\,\Delta f, \qquad f_n = n\,\Delta f`}
        reads={c("inverse")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "C", meaning: s("C") },
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
          { tex: "w_n", meaning: s("wn") },
          { tex: "N", meaning: s("N") },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("transform")}</p>
      <p>{c("calls")}</p>
      <p>{c("causal")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EchoTrick() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.echo;
  const tube: Tube | null = start
    ? { length_m: start.length_m, diameter_m: start.diameter_m, air_c: start.air_c }
    : null;
  return (
    <>
      <p>{t("experiments.echo.sweet.trick")}</p>
      <p>{t("experiments.echo.sweet.numbers")}</p>
      {tube && (
        <figure className="mx-auto w-full max-w-2xl space-y-1">
          <ArrivalChart tube={tube} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.echo.arrival.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

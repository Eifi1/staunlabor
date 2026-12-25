/**
 * The text below the play of the power from the swell: `WavepowerModel`, `WavepowerComputed`, `WavepowerTrick`.
 *
 * Apart from `wavepower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `wavepower-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { CaptureChart } from "./wavepower-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.wavepower.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.wavepower.${key}`), symbol };
}

export function WavepowerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.flux_intro")}</p>
      <Equation
        tex={String.raw`J = \frac{\rho\,g^2 H^2\,T}{32\,\pi}`}
        reads={p("model.flux")}
        symbols={[
          symbol("J", "J", "W/m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("H", "H", "m"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("model.flux_numbers")}</p>
      <p>{p("model.sea")}</p>
      <p>{p("model.own_intro")}</p>
      <Equation
        tex={String.raw`T_0 = 2\pi\sqrt{\frac{d + d_w}{g}}`}
        reads={p("model.own")}
        symbols={[symbol("T_0", "T0", "s"), symbol("d", "d", "m"), symbol("d_w", "dw", "m"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.own_numbers")}</p>
      <p>{p("model.limit_intro")}</p>
      <Equation
        tex={String.raw`w_{\max} = \frac{\lambda}{2\,\pi} = \frac{g\,T^2}{4\,\pi^2}`}
        reads={p("model.limit")}
        symbols={[
          symbol(String.raw`w_{\max}`, "wmax", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("g", "g", "m/s²"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("model.limit_numbers")}</p>
    </>
  );
}

export function WavepowerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.motion_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M\,\ddot z &+ (R + B)\,\dot z \\ &+ \rho g S\,z = F\cos\omega t \end{aligned}`}
        reads={p("computed.motion")}
        symbols={[
          symbol("z", "z", "m"),
          symbol("M", "M", "kg"),
          symbol("R", "R", "N·s/m"),
          symbol("B", "B", "N·s/m"),
          symbol(String.raw`\rho g S`, "stiff", "N/m"),
          symbol("F", "F", "N"),
          symbol(String.raw`\omega`, "omega", "1/s"),
        ]}
      />
      <p>{p("computed.push_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F = \rho g S\,\frac{H}{2}\,e^{-k\,d}, \\[0.4em] R = \frac{k\,F^2}{8\,J} \end{gathered}`}
        reads={p("computed.push")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("S", "S", "m²"),
          symbol("H", "H", "m"),
          symbol("k", "k", "1/m"),
          symbol("d", "d", "m"),
          symbol("R", "R", "N·s/m"),
          symbol("J", "J", "W/m"),
        ]}
      />
      <p>{p("computed.power_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P = \frac{1}{2}\,\frac{B\,F^2}{(R + B)^2 + X^2}, \\[0.4em] X = \omega M - \frac{\rho g S}{\omega} \end{gathered}`}
        reads={p("computed.power")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("B", "B", "N·s/m"),
          symbol("F", "F", "N"),
          symbol("R", "R", "N·s/m"),
          symbol("X", "X", "N·s/m"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("M", "M", "kg"),
          symbol(String.raw`\rho g S`, "stiff", "N/m"),
        ]}
      />
      <p>{p("computed.best")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WavepowerTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.step")}</p>
      <p>{p("sweet.waves")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CaptureChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.capture_caption")}</figcaption>
      </figure>
      <p>{p("sweet.way")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.swell")}{" "}
        <TextLink href={exhibitEntry("swell").path}>{t("experiments.exhibits.swell.title")}</TextLink>
      </p>
      <p>
        {p("sweet.wind")}{" "}
        <TextLink href={exhibitEntry("windturbine").path}>{t("experiments.exhibits.windturbine.title")}</TextLink>
      </p>
    </>
  );
}

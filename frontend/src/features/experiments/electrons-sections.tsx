/**
 * The text below the play of single electrons: `ElectronsModel`, `ElectronsComputed`,
 * `ElectronsTrick`.
 *
 * Apart from `electrons-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `electrons-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./electrons-views";

/** The words of a part of the page and of the symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.electrons.${part}.${key}`),
    s: (key: string) => t(`experiments.electrons.symbols.${key}`),
  };
}

/** The electron's wavelength, and how far apart its stripes stand. */
function WaveEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{h}{p} = \frac{h}{\sqrt{2m\,eU\left(1 + \dfrac{eU}{2mc^2}\right)}}`}
        reads={m("wave")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "pm" },
          { tex: "p", meaning: s("p"), unit: "kg·m/s" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`s = \frac{\lambda\,L}{d}`}
        reads={m("stripes")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "nm" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** Two amplitudes added before they are squared, and what of the stripes is left when the way is known. */
function ChanceEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("sum_intro")}</p>
      <Equation
        tex={String.raw`P = |\psi_1 + \psi_2|^2 = |\psi_1|^2 + |\psi_2|^2 + 2\,|\psi_1|\,|\psi_2| \cos\varphi`}
        reads={m("sum")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\psi_1, \psi_2`, meaning: s("psi") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`P(x) \propto \left(\frac{\sin\beta}{\beta}\right)^{\!2}\left(1 + V \cos\frac{2\pi x}{s}\right), \qquad \beta = \frac{\pi\,a\,x}{\lambda L}`}
        reads={m("film")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "a", meaning: s("a"), unit: "nm" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad" },
          { tex: "V", meaning: s("V") },
        ]}
      />
      <p>{m("way_intro")}</p>
      <Equation
        tex={String.raw`D^2 + V^2 \le 1, \qquad V = \frac{P_\text{max} - P_\text{min}}{P_\text{max} + P_\text{min}}`}
        reads={m("way")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: String.raw`P_\text{max}, P_\text{min}`, meaning: s("Pmax") },
        ]}
      />
      <p>{m("way_numbers")}</p>
      <p>{m("light")}</p>
    </>
  );
}

export function ElectronsModel() {
  return (
    <>
      <WaveEquations />
      <ChanceEquations />
    </>
  );
}

export function ElectronsComputed() {
  const { m: c, s } = useWords("computed");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`P_1 + \dots + P_{j-1} \;\le\; u \;<\; P_1 + \dots + P_j`}
        reads={c("draw")}
        symbols={[
          { tex: "P_j", meaning: s("Pj") },
          { tex: "u", meaning: s("u") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{c("watcher")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ElectronsTrick() {
  const { t } = useTranslation();
  const sweet = (key: string) => t(`experiments.electrons.sweet.${key}`);
  return (
    <>
      <p>{sweet("alone")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.electrons.trick.caption")}
        </figcaption>
      </figure>
      <p>{sweet("both")}</p>
      <p>{sweet("argued")}</p>
      <p>{sweet("others")}</p>
    </>
  );
}

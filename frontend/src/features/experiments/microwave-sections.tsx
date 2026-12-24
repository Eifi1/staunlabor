/**
 * The text below the microwave oven's play: `MicrowaveModel`, `MicrowaveComputed`, `MicrowaveTrick`.
 *
 * Apart from `microwave-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `microwave-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { DepthView, TrickView } from "./microwave-views";
import type { Oven } from "./simulate/microwave";

const useWords = () => {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.microwave.model.${key}`),
    s: (key: string) => t(`experiments.microwave.symbols.${key}`),
  };
};

/** The wave's length and the waves that fit the box. */
function WaveEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\lambda = \frac{c}{f} = \frac{299\,792\,458\ \text{m/s}}{2.45\ \text{GHz}} = 12.2\ \text{cm}`}
        reads={m("wave")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("box_intro")}</p>
      <Equation
        tex={String.raw`f_{mnl} = \frac{c}{2}\sqrt{\left(\frac{m}{a}\right)^2 + \left(\frac{n}{b}\right)^2 + \left(\frac{l}{h}\right)^2}`}
        reads={m("box")}
        symbols={[
          { tex: "f_{mnl}", meaning: s("fmnl"), unit: "Hz" },
          { tex: "m, n, l", meaning: s("mnl") },
          { tex: "a, b, h", meaning: s("abh"), unit: "m" },
        ]}
      />
      <p>{m("box_numbers")}</p>
    </>
  );
}

/** What the distance between two spots tells, and what a turn of the plate does. */
function PlateEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("gap_intro")}</p>
      <Equation
        tex={String.raw`d = \frac{\lambda}{2\cos\alpha} \quad\Rightarrow\quad 2\,d\,f = \frac{c}{\cos\alpha} \ge c`}
        reads={m("gap")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{m("gap_numbers")}</p>
      <p>{m("turn_intro")}</p>
      <Equation
        tex={String.raw`\bar w(r) = \frac{1}{2\pi}\int_0^{2\pi} w(r, \varphi)\,\mathrm{d}\varphi`}
        reads={m("turn")}
        symbols={[
          { tex: String.raw`\bar w`, meaning: s("wbar") },
          { tex: "w", meaning: s("w") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("turn_numbers")}</p>
    </>
  );
}

/** How deep the waves reach, and why thawing is hard. */
function DepthEquations() {
  const { t } = useTranslation();
  const { m, s } = useWords();
  return (
    <>
      <p>{m("depth_intro")}</p>
      <Equation
        tex={String.raw`P(x) = P_0\,e^{-x/D}`}
        reads={m("depth")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "P_0", meaning: s("P0"), unit: "W" },
          { tex: "x", meaning: s("x"), unit: "cm" },
          { tex: "D", meaning: s("D"), unit: "cm" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DepthView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.microwave.depth.caption")}
        </figcaption>
      </figure>
      <p>{m("ice")}</p>
    </>
  );
}

export function MicrowaveModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <WaveEquations />
      <PlateEquations />
      <DepthEquations />
      <p>{m("water")}</p>
      <p>{m("door")}</p>
    </>
  );
}

export function MicrowaveComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.microwave.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} E \propto \sum_{m,n,l} \frac{g_{mnl}\cos(k_x x)\sin(k_y y)\sin(k_z z)}{k^2 - k_0^2\left(1 - \tfrac{i}{Q}\right)}, \\[4pt] w \propto |E|^2 \end{gathered}`}
        reads={c("field")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "V/m" },
          { tex: "g_{mnl}", meaning: s("g") },
          { tex: "k_x, k_y, k_z", meaning: s("kxyz"), unit: "1/m" },
          { tex: "k^2", meaning: s("k2"), unit: "1/m²" },
          { tex: "k_0", meaning: s("k0"), unit: "1/m" },
          { tex: "Q", meaning: s("Q") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MicrowaveTrick({ oven }: { oven: Oven | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.microwave.sweet.${key}`);
  return (
    <>
      <p>{s("standing")}</p>
      <p>{s("turning")}</p>
      <p>{s("spots")}</p>
      {oven && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView oven={oven} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.microwave.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

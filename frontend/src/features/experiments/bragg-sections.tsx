/**
 * The text below the play of the crystal's pattern: `BraggModel`, `BraggComputed`,
 * `BraggTrick`.
 *
 * Apart from `bragg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `bragg-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { RowsView, StackView } from "./bragg-views";

/** The words of a part of the page and of the symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.bragg.${part}.${key}`),
    s: (key: string) => t(`experiments.bragg.symbols.${key}`),
  };
}

/** Where a ray leaves in step, and how the waves of all atoms add up. */
function DirectionEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`2d\,\sin\theta = n\lambda`}
        reads={m("law")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "pm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "pm" },
        ]}
      />
      <p>{m("salt")}</p>
      <Equation
        tex={String.raw`I(\vec s) = \frac{1}{N^2}\left|\sum_{j=1}^{N} e^{2\pi i\,\vec s\cdot\vec r_j}\right|^2, \qquad |\vec s| = \frac{2\sin\theta}{\lambda}`}
        reads={m("sum")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\vec r_j`, meaning: s("r"), unit: "pm" },
          { tex: String.raw`\vec s`, meaning: s("s"), unit: "1/pm" },
        ]}
      />
    </>
  );
}

/** What the brightness of the dots says, how wide they are, and what comes of no order or another one. */
function DotEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("cell_intro")}</p>
      <Equation
        tex={String.raw`F = \sum_{\text{cell}} e^{2\pi i\,\vec s\cdot\vec r_j}, \qquad \frac{|1 + e^{2\pi i/3}|^2}{|1 + 1|^2} = \frac14`}
        reads={m("cell")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: String.raw`\vec r_j`, meaning: s("rcell"), unit: "pm" },
          { tex: String.raw`\vec s`, meaning: s("s"), unit: "1/pm" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta(2\theta) = \frac{1.03\,\lambda}{D\,\cos\theta}`}
        reads={m("width")}
        symbols={[
          { tex: String.raw`\Delta(2\theta)`, meaning: s("width"), unit: "rad" },
          { tex: "D", meaning: s("D"), unit: "pm" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "pm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("quasi")}</p>
      <p>{m("glass")}</p>
    </>
  );
}

export function BraggModel() {
  return (
    <>
      <DirectionEquations />
      <DotEquations />
    </>
  );
}

export function BraggComputed() {
  const { m: c, s } = useWords("computed");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\omega = 90^\circ + \theta - \psi`}
        reads={c("turn")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
        ]}
      />
      <p>{c("arrangements")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BraggTrick() {
  const { t } = useTranslation();
  const sweet = (key: string) => t(`experiments.bragg.sweet.${key}`);
  const trick = (key: string) => t(`experiments.bragg.trick.${key}`);
  return (
    <>
      <p>{sweet("short")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RowsView />
        <figcaption className="text-center text-caption text-muted">{trick("rows_caption")}</figcaption>
      </figure>
      <p>{sweet("many")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StackView />
        <figcaption className="text-center text-caption text-muted">{trick("stack_caption")}</figcaption>
      </figure>
      <p>{sweet("back")}</p>
      <p>{sweet("history")}</p>
    </>
  );
}

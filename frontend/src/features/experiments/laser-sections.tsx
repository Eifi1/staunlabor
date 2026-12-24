/**
 * The text below the play of the light between two mirrors: `LaserModel`,
 * `LaserComputed`, `LaserTrick`.
 *
 * Apart from `laser-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `laser-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ModesChart } from "./laser-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.laser.${part}.${key}`);
}

/** The share that is called, and the accounts of atoms and light. */
function AccountEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`s = \frac{n}{n + 1}`}
        reads={m("called")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "n", meaning: s("n_mode") },
        ]}
      />
      <p>{m("axis")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}N}{\mathrm{d}t} = p\,(M - N) - N - b\,N\,n \\ \frac{\mathrm{d}n}{\mathrm{d}t} = b\,N\,n + b\,N - k\,n \end{gathered}`}
        reads={m("rates")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "n", meaning: s("n") },
          { tex: "t", meaning: s("t") },
          { tex: "p", meaning: s("p") },
          { tex: "M", meaning: s("M") },
          { tex: "b", meaning: s("b") },
          { tex: "k", meaning: s("k") },
        ]}
      />
    </>
  );
}

/** What the mirror asks of the atoms, and of the pump. */
function ThresholdEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`R\,e^{2 q N^*} = 1 \;\Rightarrow\; N^* = \frac{\ln(1/R)}{2\,q}`}
        reads={m("mirror")}
        symbols={[
          { tex: "N^*", meaning: s("Nth") },
          { tex: "R", meaning: s("R") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <Equation
        tex={String.raw`p^* = \frac{N^*}{M - N^*}`}
        reads={m("pump")}
        symbols={[
          { tex: "p^*", meaning: s("pth") },
          { tex: "N^*", meaning: s("Nth") },
          { tex: "M", meaning: s("M") },
        ]}
      />
    </>
  );
}

export function LaserModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <AccountEquations />
      <ThresholdEquations />
      <p>{m("clamped")}</p>
      <p>{m("picture")}</p>
    </>
  );
}

/** A lamp's photons, and a real laser's. */
function RealEquations() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const light = [
    { tex: "h", meaning: s("h"), unit: "J·s" },
    { tex: "c", meaning: s("c"), unit: "m/s" },
    { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
  ];
  return (
    <>
      <Equation
        tex={String.raw`n = \frac{1}{e^{h c/(\lambda k_\mathrm{B} T)} - 1}`}
        reads={c("lamp")}
        symbols={[
          { tex: "n", meaning: s("n_mode") },
          ...light,
          { tex: String.raw`k_\mathrm{B}`, meaning: s("kB"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`n = \frac{P\,\lambda}{h\,c} \cdot \frac{2L}{c\,\ln(1/R)}`}
        reads={c("tube")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "R", meaning: s("R") },
          ...light,
        ]}
      />
    </>
  );
}

export function LaserComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} n = \frac{\sqrt{A^2 + k\,b^2\,p\,M} - A}{k\,b} \\ A = \tfrac12\,\bigl(k\,(p + 1) - b\,p\,M\bigr) \end{gathered}`}
        reads={c("steady")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "A", meaning: s("A") },
          { tex: "k", meaning: s("k") },
          { tex: "b", meaning: s("b") },
          { tex: "p", meaning: s("p") },
          { tex: "M", meaning: s("M") },
        ]}
      />
      <p>{c("dice")}</p>
      <RealEquations />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LaserTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("jump")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ModesChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
    </>
  );
}

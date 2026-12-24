/**
 * The text below the ion trap's play: `IontrapModel`, `IontrapComputed`, `IontrapTrick`.
 *
 * Apart from `iontrap-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `iontrap-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./iontrap-views";
import type { Trap } from "./simulate/iontrap";

/** The catalogue's words under one group. */
function useWords(group: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.iontrap.${group}.${key}`);
}

/** The saddle, why it never holds still, and the motion on it as it tips. */
function SaddleEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`W = \frac{e V_0}{2 r_0^2}\,\cos(\Omega t)\,(x^2 - y^2)`}
        reads={m("saddle")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: "V_0", meaning: s("V0"), unit: "V" },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "x,\\ y", meaning: s("xy"), unit: "m" },
        ]}
      />
      <p>{m("still")}</p>
      <Equation
        tex={String.raw`m\,\ddot{x} = -\frac{e V_0}{r_0^2}\cos(\Omega t)\,x, \qquad m\,\ddot{y} = +\frac{e V_0}{r_0^2}\cos(\Omega t)\,y`}
        reads={m("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\ddot{x},\ \ddot{y}`, meaning: s("acc"), unit: "m/s²" },
        ]}
      />
    </>
  );
}

/** The one number that decides, the bowl it makes, and two ions side by side. */
function HoldEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`q = \frac{2\,e V_0}{m\,r_0^2\,\Omega^2} < 0.908`}
        reads={m("q")}
        symbols={[{ tex: "q", meaning: s("q") }]}
      />
      <p>{m("q_numbers")}</p>
      <p>{m("mass")}</p>
      <Equation
        tex={String.raw`\omega \approx \frac{q\,\Omega}{2\sqrt{2}}, \qquad D \approx \frac{q V_0}{8}`}
        reads={m("bowl")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "D", meaning: s("D"), unit: "V" },
        ]}
      />
      <p>{m("bowl_numbers")}</p>
      <Equation
        tex={String.raw`d = \left(\frac{e^2}{2\pi\varepsilon_0\,m\,\omega_z^2}\right)^{1/3}`}
        reads={m("pair")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
          { tex: String.raw`\omega_z`, meaning: s("omegaz"), unit: "rad/s" },
        ]}
      />
      <p>{m("pair_numbers")}</p>
    </>
  );
}

export function IontrapModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <SaddleEquations />
      <HoldEquations />
      <p>{m("disc")}</p>
      <p>{m("uses")}</p>
    </>
  );
}

export function IontrapComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{pmatrix} x \\ \dot{x} \end{pmatrix}_{\!\text{+1}} = M \begin{pmatrix} x \\ \dot{x} \end{pmatrix}, \qquad |M_{11} + M_{22}| < 2`}
        reads={c("matrix")}
        symbols={[
          { tex: "M", meaning: s("M") },
          { tex: String.raw`x,\ \dot{x}`, meaning: s("state"), unit: "m, m/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function IontrapTrick({ start }: { start: Trap | null }) {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView trap={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.iontrap.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("limit")}</p>
      <p>{w("kapitza")}</p>
    </>
  );
}

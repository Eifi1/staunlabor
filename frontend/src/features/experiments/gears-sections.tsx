/**
 * The text below the gears' play: `GearsModel`, `GearsComputed`, `GearsTrick`.
 *
 * Apart from `gears-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `gears-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { StringView } from "./gears-views";
import type { Pair } from "./simulate/gears";

function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.gears.${part}.${key}`),
    s: (key: string) => t(`experiments.gears.symbols.${key}`),
  };
}

/** The average, and what decides the speed at each instant. */
function RatioEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{\omega_2}{\omega_1} = \frac{z_1}{z_2}, \qquad \frac{T_2}{T_1} = \frac{z_2}{z_1}`}
        reads={m("ratio")}
        symbols={[
          { tex: String.raw`\omega_1, \omega_2`, meaning: s("omega"), unit: "rad/s" },
          { tex: "z_1, z_2", meaning: s("z") },
          { tex: "T_1, T_2", meaning: s("T"), unit: "N·m" },
        ]}
      />
      <p>{m("push_intro")}</p>
      <Equation
        tex={String.raw`\frac{\omega_2}{\omega_1} = \frac{x}{a - x}, \qquad a = \frac{m\,(z_1 + z_2)}{2}`}
        reads={m("push")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "a", meaning: s("a"), unit: "mm" },
          { tex: "m", meaning: s("m"), unit: "mm" },
        ]}
      />
    </>
  );
}

/** The curved teeth's one line, and the pegs' triangle. */
function ShapeEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("string_intro")}</p>
      <Equation
        tex={String.raw`s = r_{b1}\,\varphi = r_{b2}\,\psi, \qquad r_b = \frac{m z}{2}\cos\alpha, \qquad \varepsilon = \frac{l}{\pi m\cos\alpha}`}
        reads={m("string")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "r_{b1}, r_{b2}", meaning: s("rb"), unit: "mm" },
          { tex: String.raw`\varphi, \psi`, meaning: s("angles"), unit: "rad" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "l", meaning: s("l"), unit: "mm" },
        ]}
      />
      <p>{m("string_numbers")}</p>
      <p>{m("pegs_intro")}</p>
      <Equation
        tex={String.raw`d^2 + r_2^2 - 2\,d\,r_2\cos\kappa = D^2`}
        reads={m("pegs")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: "r_2", meaning: s("r2"), unit: "mm" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "rad" },
          { tex: "D", meaning: s("D"), unit: "mm" },
        ]}
      />
      <p>{m("pegs_numbers")}</p>
    </>
  );
}

/** The rubbing, and which teeth meet which. */
function WearEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("rub_intro")}</p>
      <Equation
        tex={String.raw`v = (\omega_1 + \omega_2)\,|CX|`}
        reads={m("rub")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "mm/s" },
          { tex: "C", meaning: s("C") },
          { tex: "X", meaning: s("X") },
        ]}
      />
      <p>{m("meet_intro")}</p>
      <Equation
        tex={String.raw`n = \frac{z_2}{\gcd(z_1, z_2)}`}
        reads={m("meet")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\gcd`, meaning: s("gcd") },
        ]}
      />
    </>
  );
}

export function GearsModel() {
  return (
    <>
      <RatioEquations />
      <ShapeEquations />
      <WearEquations />
    </>
  );
}

export function GearsComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("system")}</p>
      <Equation
        tex={String.raw`\psi(\varphi) = \max_k\left[\,g\!\left(\varphi - \frac{2\pi k}{z_1}\right) + \frac{2\pi k}{z_2}\right]`}
        reads={m("carry")}
        symbols={[
          { tex: String.raw`\varphi, \psi`, meaning: s("angles"), unit: "rad" },
          { tex: "g", meaning: s("g"), unit: "rad" },
          { tex: "k", meaning: s("k") },
          { tex: "z_1, z_2", meaning: s("z") },
        ]}
      />
      <p>{m("solved")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function GearsTrick({ start }: { start: Pair | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.gears.sweet.trick")}</p>
      <p>{t("experiments.gears.sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <StringView pair={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.gears.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

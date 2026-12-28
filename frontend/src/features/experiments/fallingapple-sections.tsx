/**
 * The text below the play on the falling apple: `FallingappleModel`, `FallingappleComputed`, `FallingappleTrick`. The page holds the state and the
 * play, `fallingapple-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./fallingapple-views";
import type { Throw } from "./simulate/fallingapple";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fallingapple.${part}.${key}`);
}

export function FallingappleModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} y_B &= \frac{H}{d}\,x - \frac{g\,t^2}{2} \\[4pt] y_A &= H - \frac{g\,t^2}{2} \end{aligned}`}
        reads={m("both")}
        symbols={[
          { tex: "y_B", meaning: s("yB"), unit: "m" },
          { tex: "y_A", meaning: s("yA"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`a = -g\,\tau\,\Bigl(T - \frac{\tau}{2}\Bigr)`}
        reads={m("late")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("late_numbers")}</p>
      <p>{m("air")}</p>
    </>
  );
}

/** The two aims without air: the slowest direct hit and, at an apple that stays, how steeply to throw. */
function AimEquations() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`v_{\min} = L\,\sqrt{\frac{g}{2\,(H + h)}}`}
        reads={c("least")}
        symbols={[
          { tex: String.raw`v_{\min}`, meaning: s("vmin"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \tan\theta &= \frac{v^2 - \sqrt{w}}{g\,d} \\[4pt] w &= v^4 - g\,(g d^2 + 2 H v^2) \end{aligned}`}
        reads={c("stays")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m⁴/s⁴" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
    </>
  );
}

export function FallingappleComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\dot{\vec v} = \vec g - k\,\lvert\vec v\rvert\,\vec v, \quad k = \frac{\rho\,C\,A}{2\,m}`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\vec v`, meaning: s("vec_v"), unit: "m/s" },
          { tex: String.raw`\vec g`, meaning: s("vec_g"), unit: "m/s²" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "C", meaning: s("C") },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{c("solved")}</p>
      <AimEquations />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["weightless", "freekick", "rulerdrop"];

export function FallingappleTrick({ thrown }: { thrown: Throw | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("frame")}</p>
      {thrown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView thrown={thrown} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.fallingapple.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("condition")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

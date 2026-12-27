/**
 * The text below the play of the wind along the coast: `UpwellingModel`, `UpwellingComputed`, `UpwellingTrick`. The page
 * holds the state and the play, `upwelling-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Coast } from "./simulate/upwelling";
import { SpiralView } from "./upwelling-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.upwelling.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["coriolis", "to_coriolis"],
    ["elnino", "to_elnino"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function UpwellingModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\tau = \rho_a\,C_D\,U^2`}
        reads={m("stress")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "N/m²" },
          { tex: String.raw`\rho_a`, meaning: s("rhoa"), unit: "kg/m³" },
          { tex: "C_D", meaning: s("CD") },
          { tex: "U", meaning: s("U"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} q = \frac{\tau}{\rho\,f} \\ f = 2\,\Omega\,\sin\varphi \end{gathered}`}
        reads={m("transport")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "m²/s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("layers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} I = \frac{\tau\,t}{\rho\,H} \\ I_{\text{c}} = \sqrt{g'H} \end{gathered}`}
        reads={m("impulse")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: String.raw`I_{\text{c}}`, meaning: s("Ic"), unit: "m/s" },
          { tex: "g'", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} a = \frac{I}{f} - R \\ R = \frac{\sqrt{g'H}}{f} \end{gathered}`}
        reads={m("front")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("latitude")}</p>
      <Neighbours />
    </>
  );
}

export function UpwellingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("values")}</p>
      <Equation
        tex={String.raw`h = H\left(1 - \frac{I}{I_{\text{c}}}\,e^{-x/R}\right)`}
        reads={c("profile")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "I", meaning: s("I"), unit: "m/s" },
          { tex: String.raw`I_{\text{c}}`, meaning: s("Ic"), unit: "m/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{c("water")}</p>
      <p>{c("rough")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function UpwellingTrick({ coast }: { coast: Coast | null }) {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("turn")}</p>
      {coast && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <SpiralView coast={coast} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\begin{aligned} v &= v_0\,e^{-\pi z/D} \\ \alpha &= 45^\circ + 180^\circ\,\frac{z}{D} \end{aligned}`}
        reads={w("spiral")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{w("real")}</p>
      <p>{w("fish")}</p>
    </>
  );
}

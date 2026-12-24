/**
 * The text below the play of light knocking electrons out: `PhotoeffectModel`,
 * `PhotoeffectComputed`, `PhotoeffectTrick`.
 *
 * Apart from `photoeffect-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `photoeffect-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { MillikanView } from "./photoeffect-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.photoeffect.${part}.${key}`);
}

/** One quantum, what is left of it outside the metal, and the edge. */
function QuantumEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`E = h\,f = \frac{h\,c}{\lambda}`}
        reads={m("quantum")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{m("ev")}</p>
      <Equation
        tex={String.raw`K = h\,f - W`}
        reads={m("einstein")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "eV" },
          { tex: "h\\,f", meaning: s("hf"), unit: "eV" },
          { tex: "W", meaning: s("W"), unit: "eV" },
        ]}
      />
      <Equation
        tex={String.raw`\lambda_0 = \frac{h\,c}{W}`}
        reads={m("edge")}
        symbols={[
          { tex: String.raw`\lambda_0`, meaning: s("lambda0"), unit: "nm" },
          { tex: "W", meaning: s("W"), unit: "eV" },
        ]}
      />
    </>
  );
}

/** The voltage that stops them, and how many quanta come. */
function StoppingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`U_0 = \frac{K}{e} = \frac{h}{e}\,(f - f_0)`}
        reads={m("stopping")}
        symbols={[
          { tex: "U_0", meaning: s("U0"), unit: "V" },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "K", meaning: s("K"), unit: "J" },
        ]}
      />
      <Equation
        tex={String.raw`n = \frac{P}{h\,f}`}
        reads={m("count")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "h\\,f", meaning: s("hf"), unit: "J" },
        ]}
      />
    </>
  );
}

export function PhotoeffectModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <QuantumEquations />
      <StoppingEquations />
      <p>{m("lamps")}</p>
      <p>{m("standing")}</p>
      <p>{m("daily")}</p>
    </>
  );
}

export function PhotoeffectComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`I = e\,n\,y\,(h\,f - W - e\,U)^2`}
        reads={c("current")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "y", meaning: s("y"), unit: "1/eV²" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "e", meaning: s("e"), unit: "C" },
        ]}
      />
      <p>{c("yield")}</p>
      <Equation
        tex={String.raw`t = \frac{W}{S\,a^2}`}
        reads={c("wait")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "S", meaning: s("S"), unit: "W/m²" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`s = \sqrt{K}\,\tau - \frac{U\,\tau^2}{4}`}
        reads={c("flight")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "K", meaning: s("K_one"), unit: "eV" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: String.raw`\tau`, meaning: s("tau") },
        ]}
      />
      <p>{c("surface")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PhotoeffectTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MillikanView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("millikan")}</p>
    </>
  );
}

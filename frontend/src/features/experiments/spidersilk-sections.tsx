/**
 * The text below the play on the web that swallows an impact: `SpidersilkModel`, `SpidersilkComputed`, `SpidersilkTrick`. The page holds the
 * state and the play, `spidersilk-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/spidersilk";
import { TrickView } from "./spidersilk-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.spidersilk.${part}.${key}`);
}

/** The stop: the insect's energy against the thread's, and how far out that is. */
function StopEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\tfrac{1}{2}\,m\,v^2 = n\,V\,w(\varepsilon)`}
        reads={m("energy")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "n", meaning: s("n") },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "w", meaning: s("w"), unit: "J/m³" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon") },
        ]}
      />
      <Equation
        tex={String.raw`1 + \varepsilon = (1 + \varepsilon_0)\sqrt{1 + \left(\tfrac{y}{a}\right)^2}`}
        reads={m("strain")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("epsilon") },
          { tex: String.raw`\varepsilon_0`, meaning: s("epsilon0") },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`F = 2\,n\,A\,\sigma\,\frac{y}{\sqrt{a^2 + y^2}}`}
        reads={m("force")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "n", meaning: s("n") },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
    </>
  );
}

export function SpidersilkModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <StopEquations />
      <p>{m("numbers")}</p>
      <p>{m("silk")}</p>
      <Equation
        tex={String.raw`v' = v\,\sqrt{1 - H}`}
        reads={m("back")}
        symbols={[
          { tex: "v'", meaning: s("v1"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "H", meaning: s("H") },
        ]}
      />
      <p>{m("glue")}</p>
      <p>{m("tear")}</p>
      <p>{m("whole")}</p>
    </>
  );
}

export function SpidersilkComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \sigma_1 &= 10\,000\,\varepsilon \\ \sigma_2 &= e^{43.1\,x} + 1000\,x + 199 \\ \sigma_3 &= 2087.4\,z + 991 \end{aligned}`}
        reads={c("curve")}
        symbols={[
          { tex: String.raw`\sigma_1, \sigma_2, \sigma_3`, meaning: s("sigma_n"), unit: "MPa" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon") },
          { tex: "x", meaning: s("x") },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <Equation
        tex={String.raw`m\,\ddot{y} = \begin{cases} -F(y) \\ -(1 - H)\,F(y) \end{cases}`}
        reads={c("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "H", meaning: s("H") },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["eggcatch", "shockabsorber", "rubber"];

export function SpidersilkTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.spidersilk.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("one")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

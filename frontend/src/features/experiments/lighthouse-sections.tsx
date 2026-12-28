/**
 * The text below the play of the page `lighthouse`: `LighthouseModel`, `LighthouseComputed`, `LighthouseTrick`. The page holds the
 * state and the play, `lighthouse-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StepsChart } from "./lighthouse-views";
import type { Look } from "./simulate/lighthouse";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.lighthouse.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["telescope", "to_telescope"],
    ["glassfibre", "to_glassfibre"],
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

export function LighthouseModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const flame = { tex: "s", meaning: s("s"), unit: "mm" };
  return (
    <>
      <p>{m("bend")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sin u = n \sin v \\ \tan\delta = \frac{\sin u}{n \cos v - 1} \end{gathered}`}
        reads={m("slope")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "°" },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("steps")}</p>
      <p>{m("larger")}</p>
      <Equation
        tex={String.raw`g = \frac{D\, A}{\pi s^2/4}`}
        reads={m("gain")}
        symbols={[
          { tex: "g", meaning: s("g") },
          { tex: "D", meaning: s("D") },
          { tex: "A", meaning: s("A"), unit: "mm²" },
          flame,
        ]}
      />
      <p>{m("gain_numbers")}</p>
      <Equation
        tex={String.raw`\sin\frac{\beta}{2} = \frac{s}{2f}`}
        reads={m("beam")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          flame,
          { tex: "f", meaning: s("f"), unit: "mm" },
        ]}
      />
      <p>{m("history")}</p>
      <p>{m("weight")}</p>
      <p>{m("real")}</p>
      <Neighbours />
    </>
  );
}

export function LighthouseComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const u = { tex: "u", meaning: s("u"), unit: "°" };
  const v = { tex: "v", meaning: s("v"), unit: "°" };
  const n = { tex: "n", meaning: s("n") };
  const z = { tex: "z", meaning: s("z"), unit: "mm" };
  return (
    <>
      <p>{c("rays")}</p>
      <Equation
        tex={String.raw`\begin{gathered} z = \frac{(n-1)\,T - f\,(1/\!\cos u - 1)}{n/\!\cos v - 1} \\ r = f \tan u + z \tan v \end{gathered}`}
        reads={c("surface")}
        symbols={[
          z,
          { tex: "T", meaning: s("T"), unit: "mm" },
          { tex: "f", meaning: s("f"), unit: "mm" },
          { tex: "r", meaning: s("r"), unit: "mm" },
          n,
          u,
          v,
        ]}
      />
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m = \varrho \int_0^{U}\!\! \int_0^{z} 2\pi a\, \frac{\partial a}{\partial u}\, \mathrm{d}t\, \mathrm{d}u \\ a = f \tan u + t \tan v \end{gathered}`}
        reads={c("weight")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/mm³" },
          { tex: "a", meaning: s("a"), unit: "mm" },
          { tex: "t", meaning: s("t"), unit: "mm" },
          { tex: "U", meaning: s("U"), unit: "°" },
          z,
          { tex: "f", meaning: s("f"), unit: "mm" },
          u,
          v,
        ]}
      />
      <Equation
        tex={String.raw`D = (1 - q)^{\ell/40\,\mathrm{mm}}\,(1 - R_1)(1 - R_2)`}
        reads={c("light")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "mm" },
          { tex: "R_1, R_2", meaning: s("R") },
        ]}
      />
      <p>{c("source")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LighthouseTrick({ look }: { look: Look | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("rings")}</p>
      {look && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <StepsChart look={look} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("tonnes")}</p>
      <p>{w("price")}</p>
    </>
  );
}

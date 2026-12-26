/**
 * The text below the play on the column that stays up: `AshcloudModel`, `AshcloudComputed`, `AshcloudTrick`. The page holds the state and
 * the play, `ashcloud-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HeightView } from "./ashcloud-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ashcloud.${part}.${key}`);
}

/** What the mixture weighs, and the air it draws in. */
function MixtureEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{1}{\rho} = \frac{n\,R\,T}{p} + \frac{1 - n}{\rho_p}`}
        reads={m("density")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "n", meaning: s("n") },
          { tex: "R", meaning: s("R"), unit: "J/(kg·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\rho_p`, meaning: s("rhop"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{dQ}{dz} = 2\pi r\,\rho_a\,u_e \\[4pt] u_e = \alpha\sqrt{\frac{\rho}{\rho_a}}\;u \end{gathered}`}
        reads={m("draws")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "kg/s" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\rho_a`, meaning: s("rhoa"), unit: "kg/m³" },
          { tex: "u_e", meaning: s("ue"), unit: "m/s" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** What brakes and drives the column, and what eruptions reached. */
function RiseEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{d(Q\,u)}{dz} = (\rho_a - \rho)\,g\,\pi r^2`}
        reads={m("push")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "kg/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\rho_a`, meaning: s("rhoa"), unit: "kg/m³" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`H = 0.345\;Q_0^{\,0.226}`}
        reads={m("measured")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "km" },
          { tex: "Q_0", meaning: s("Q0"), unit: "kg/s" },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["balloon", "to_balloon"],
    ["chimneydraft", "to_chimneydraft"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function AshcloudModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("start")}</p>
      <MixtureEquations />
      <RiseEquations />
      <p>{m("stops")}</p>
      <p>{m("real")}</p>
      <Neighbours />
    </>
  );
}

export function AshcloudComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{dE}{dz} = \frac{dQ}{dz}\,(c_a T_a + g z) \\[4pt] E = Q\left(c\,T + \frac{u^2}{2} + g z\right) \end{gathered}`}
        reads={c("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "W" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "Q", meaning: s("Q"), unit: "kg/s" },
          { tex: "c_a", meaning: s("ca"), unit: "J/(kg·K)" },
          { tex: "T_a", meaning: s("Ta"), unit: "K" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <p>{c("alpha")}</p>
      <p>{c("compared")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AshcloudTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <HeightView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("edge")}</p>
      <p>{w("sixteen")}</p>
    </>
  );
}

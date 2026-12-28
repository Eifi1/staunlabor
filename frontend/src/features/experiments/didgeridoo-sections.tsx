/**
 * The text below the play of the page `didgeridoo`: `DidgeridooModel`, `DidgeridooComputed`, `DidgeridooTrick`. The page holds the
 * state and the play, `didgeridoo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { MouthChart } from "./didgeridoo-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Player } from "./simulate/didgeridoo";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.didgeridoo.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["vowels", "to_vowels"],
    ["overtonesing", "to_overtonesing"],
    ["trumpet", "to_trumpet"],
    ["clarinet", "to_clarinet"],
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

export function DidgeridooModel({ player }: { player: Player | null }) {
  const m = useWords("model");
  const s = useWords("symbols");
  const flow = { tex: "q", meaning: s("q"), unit: "l/s" };
  const sniff = { tex: "t", meaning: s("t"), unit: "s" };
  return (
    <>
      <p>{m("breath")}</p>
      <Equation tex="V = q\,t" reads={m("cheeks")} symbols={[{ tex: "V", meaning: s("V"), unit: "l" }, flow, sniff]} />
      <Equation
        tex={String.raw`q\,(T + t) \le Q\,t`}
        reads={m("nose")}
        symbols={[flow, { tex: "T", meaning: s("T"), unit: "s" }, sniff, { tex: "Q", meaning: s("Q"), unit: "l/s" }]}
      />
      <p>{m("numbers")}</p>
      <p>{m("partials")}</p>
      <Equation
        tex={String.raw`\begin{gathered} U_n = \frac{2\, p_0\, s_n}{\left|\sqrt{2\, p_0\, \varrho} + s_0\, Z\right|} \\ s_n = \frac{s_0}{n^2}, \quad Z = Z_V + Z_D \end{gathered}`}
        reads={m("flow")}
        symbols={[
          { tex: "U_n", meaning: s("Un"), unit: "m³/s" },
          { tex: "n", meaning: s("n") },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "s_n", meaning: s("sn"), unit: "m²" },
          { tex: "s_0", meaning: s("s0"), unit: "m²" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "Z_V", meaning: s("ZV"), unit: "Pa·s/m³" },
          { tex: "Z_D", meaning: s("ZD"), unit: "Pa·s/m³" },
        ]}
      />
      {player && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MouthChart player={player} />
          <figcaption className="text-center text-caption text-muted">{m("caption")}</figcaption>
        </figure>
      )}
      <p>{m("measured")}</p>
      <p>{m("pipe")}</p>
      <Neighbours />
    </>
  );
}

export function DidgeridooComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const mouth = { tex: "Z_V", meaning: s("ZV"), unit: "Pa·s/m³" };
  const sound = { tex: "c", meaning: s("c"), unit: "m/s" };
  const hertz = { tex: "f", meaning: s("f"), unit: "Hz" };
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} k_n L' = n\pi - \arctan\frac{k_n\, d_1 L'}{d_2 - d_1} \\ k_n = \frac{2\pi f_n}{c}, \quad L' = L + 0.3\, d_2 \end{gathered}`}
        reads={c("tube")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "k_n", meaning: s("kn"), unit: "1/m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "L'", meaning: s("Le"), unit: "m" },
          { tex: "d_1", meaning: s("d1"), unit: "m" },
          { tex: "d_2", meaning: s("d2"), unit: "m" },
          sound,
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{1}{Z_V} = \frac{1}{Z_L} + \frac{1}{Z_1} + \frac{1}{Z_2} \\ Z_i = Z_c \left(\frac{1}{10} + j\left(\frac{f}{F_i} - \frac{F_i}{f}\right)\right) \end{gathered}`}
        reads={c("mouth")}
        symbols={[
          mouth,
          { tex: "Z_L", meaning: s("ZL"), unit: "Pa·s/m³" },
          { tex: "Z_i", meaning: s("Zi"), unit: "Pa·s/m³" },
          { tex: "Z_c", meaning: s("Zc"), unit: "Pa·s/m³" },
          hertz,
          { tex: "F_i", meaning: s("Fi"), unit: "Hz" },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <Equation
        tex={String.raw`|Z_V| = \frac{\varrho\, c^2}{2\pi f\, V}`}
        reads={c("pocket")}
        symbols={[
          mouth,
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          sound,
          hertz,
          { tex: "V", meaning: s("Vc"), unit: "m³" },
        ]}
      />
      <p>{c("end")}</p>
      <p>{c("chosen")}</p>
      <p>{c("nose")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DidgeridooTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("balance")}</p>
      <p>{w("colour")}</p>
      <p>{w("rhythm")}</p>
    </>
  );
}

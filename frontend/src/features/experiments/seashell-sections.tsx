/**
 * The text below the play of the page `seashell`: `SeashellModel`, `SeashellComputed`, `SeashellTrick`. The page holds the state and
 * the play, `seashell-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { VesselsChart } from "./seashell-views";
import type { Held } from "./simulate/seashell";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.seashell.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["bottles", "to_bottles"],
    ["pipes", "to_pipes"],
    ["equalloud", "to_equalloud"],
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

export function SeashellModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const sound = { tex: "c", meaning: s("c"), unit: "m/s" };
  const length = { tex: "L", meaning: s("L"), unit: "m" };
  return (
    <>
      <p>{m("spring")}</p>
      <Equation
        tex={String.raw`f_1 \approx \frac{c}{2\pi} \sqrt{\frac{A}{V\, L'}}`}
        reads={m("lowest")}
        symbols={[
          { tex: "f_1", meaning: s("f1"), unit: "Hz" },
          sound,
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "L'", meaning: s("Le"), unit: "m" },
        ]}
      />
      <p>{m("waves")}</p>
      <Equation
        tex={String.raw`\begin{gathered} f_n \approx n\,\frac{c}{2L} \\ g_n \approx (2n-1)\,\frac{c}{4L} \end{gathered}`}
        reads={m("series")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "g_n", meaning: s("gn"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          sound,
          length,
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`P_O = P_R + 20 \lg \left|\frac{p_O}{p_R}\right|`}
        reads={m("level")}
        symbols={[
          { tex: "P_O, P_R", meaning: s("P"), unit: "dB" },
          { tex: "p_O, p_R", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\lg`, meaning: s("lg") },
        ]}
      />
      <p>{m("body")}</p>
      <p>{m("real")}</p>
      <Neighbours />
    </>
  );
}

export function SeashellComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const inside = { tex: "Y", meaning: s("Y"), unit: "m³/(Pa·s)" };
  const opening = { tex: "Z", meaning: s("Z"), unit: "Pa·s/m³" };
  const density = { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" };
  const sound = { tex: "c", meaning: s("c"), unit: "m/s" };
  const omega = { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" };
  const imaginary = { tex: "j", meaning: s("j") };
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\frac{p_O}{p_R} = \frac{1}{1 + Y Z}`}
        reads={c("series")}
        symbols={[{ tex: "p_O, p_R", meaning: s("p"), unit: "Pa" }, inside, opening]}
      />
      <Equation
        tex={String.raw`\begin{gathered} Y_1 = \frac{S}{j \omega \varrho L} \left(\frac{kL}{\tan kL} - 1\right) \\ Y_2 = \frac{j S}{\varrho c} \tan kL \\ k = \frac{\omega}{c} - j\,\frac{10^{-5} \beta \sqrt{\omega}}{d} \end{gathered}`}
        reads={c("vessel")}
        symbols={[
          { tex: "Y_1, Y_2", meaning: s("Y12"), unit: "m³/(Pa·s)" },
          { tex: "S", meaning: s("S"), unit: "m²" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: "d", meaning: s("d"), unit: "m" },
          omega,
          density,
          sound,
          imaginary,
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} Z = \frac{j \omega \varrho\, t}{A} + Z_i + \frac{Z_i R}{Z_i + R} \\ Z_i = \frac{0.5\, j \omega}{D}, \quad R = \frac{500}{D^2} \end{gathered}`}
        reads={c("opening")}
        symbols={[
          opening,
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "Z_i, R", meaning: s("Zi"), unit: "Pa·s/m³" },
          omega,
          density,
          imaginary,
        ]}
      />
      <p>{c("skin")}</p>
      <p>{c("noise")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SeashellTrick({ held }: { held: Held | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("silence")}</p>
      {held && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <VesselsChart held={held} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("cup")}</p>
      <p>{w("swell")}</p>
    </>
  );
}

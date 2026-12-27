/**
 * The text below the play of the page `overtonesing`: `OvertoneModel`, `OvertoneComputed`, `OvertoneTrick`. The page holds the state
 * and the play, `overtonesing-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { NotesChart } from "./overtonesing-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.overtonesing.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["vowels", "to_vowels"],
    ["singersformant", "to_singersformant"],
    ["missingtone", "to_missingtone"],
    ["twostreams", "to_twostreams"],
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

export function OvertoneModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const partial = { tex: "n", meaning: s("n") };
  const drone = { tex: "f_0", meaning: s("f0"), unit: "Hz" };
  return (
    <>
      <p>{m("source")}</p>
      <Equation
        tex="f_n = n\, f_0"
        reads={m("partials")}
        symbols={[{ tex: "f_n", meaning: s("fn"), unit: "Hz" }, partial, drone]}
      />
      <p>{m("measured")}</p>
      <p>{m("places")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta L \approx{} & 10 \lg\!\left(1 + \left(\tfrac{2 f_0}{B_2}\right)^2\right) \\ {}+{} & 10 \lg\!\left(1 + \left(\tfrac{2 f_0}{B_3}\right)^2\right) \end{aligned}`}
        reads={m("together")}
        symbols={[
          { tex: String.raw`\Delta L`, meaning: s("dL"), unit: "dB" },
          drone,
          { tex: "B_2", meaning: s("B2"), unit: "Hz" },
          { tex: "B_3", meaning: s("B3"), unit: "Hz" },
          { tex: String.raw`\lg`, meaning: s("lg") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("hearing")}</p>
      <Neighbours />
    </>
  );
}

export function OvertoneComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const resonance = { tex: "F_k", meaning: s("Fk"), unit: "Hz" };
  return (
    <>
      <p>{c("given")}</p>
      <Equation
        tex={String.raw`L_n = 20 \lg \frac{|T(n f_0)|}{n}`}
        reads={c("level")}
        symbols={[
          { tex: "L_n", meaning: s("Ln"), unit: "dB" },
          { tex: "|T|", meaning: s("T") },
          { tex: "n", meaning: s("n") },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\lg`, meaning: s("lg") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} |T(f)| = \prod_{k=1}^{5} \frac{F_k^2 + b_k^2}{r_k^-\, r_k^+} \\ r_k^{\pm} = \sqrt{(f \pm F_k)^2 + b_k^2} \end{gathered}`}
        reads={c("filter")}
        symbols={[
          { tex: "|T|", meaning: s("T") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          resonance,
          { tex: "b_k", meaning: s("bk"), unit: "Hz" },
          { tex: String.raw`r_k^{\pm}`, meaning: s("rk"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`F_k = a\, F + (1 - a)\, F_k^{\mathrm{v}}`}
        reads={c("way")}
        symbols={[
          { tex: "F_k", meaning: s("F23"), unit: "Hz" },
          { tex: "a", meaning: s("a") },
          { tex: "F", meaning: s("F"), unit: "Hz" },
          { tex: String.raw`F_k^{\mathrm{v}}`, meaning: s("Fv"), unit: "Hz" },
        ]}
      />
      <p>{c("rule")}</p>
      <p>{c("against")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OvertoneTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("one")}</p>
      <p>{w("lift")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <NotesChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("tunes")}</p>
    </>
  );
}

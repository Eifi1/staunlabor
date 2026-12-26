/**
 * The text below the play of the page `concerthall`: `ConcerthallModel`, `ConcerthallComputed`, `ConcerthallTrick`. The page holds
 * the state and the play, `concerthall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { WidthChart } from "./concerthall-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.concerthall.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["precedence", "to_precedence"],
    ["reverb", "to_reverb"],
    ["echo", "to_echo"],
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

export function ConcerthallModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("walls")}</p>
      <Equation
        tex={String.raw`t_i = \frac{r_i - r}{c}`}
        reads={m("delay")}
        symbols={[
          { tex: "t_i", meaning: s("ti"), unit: "s" },
          { tex: "r_i", meaning: s("ri"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("early")}</p>
      <p>{m("late")}</p>
      <Equation
        tex={String.raw`C_{80} = 10 \lg \frac{d + e_r}{l}`}
        reads={m("clarity")}
        symbols={[
          { tex: "C_{80}", meaning: s("C80"), unit: "dB" },
          { tex: "d", meaning: s("d") },
          { tex: "e_r", meaning: s("er") },
          { tex: "l", meaning: s("l") },
          { tex: String.raw`\lg`, meaning: s("lg") },
        ]}
      />
      <p>{m("eighty")}</p>
      <p>{m("albert")}</p>
      <Neighbours />
    </>
  );
}

export function ConcerthallComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("mirror")}</p>
      <Equation
        tex={String.raw`\begin{aligned} d &= \frac{100}{r^2} \\ e &= \frac{31200\, T}{V}\, e^{-0.04\, r/T} \\ l &= e \cdot e^{-1.11/T} \\ e_r &= e - l \end{aligned}`}
        reads={c("barron")}
        symbols={[
          { tex: "d", meaning: s("d") },
          { tex: "e", meaning: s("e") },
          { tex: "l", meaning: s("l") },
          { tex: "e_r", meaning: s("er") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "V", meaning: s("V"), unit: "m³" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L_i &= 20 \lg \frac{r}{r_i} + g \\ N(t) &= 10 \lg \frac{e}{d} - 60\, \frac{t}{T} \end{aligned}`}
        reads={c("stands_out")}
        symbols={[
          { tex: "L_i", meaning: s("Li"), unit: "dB" },
          { tex: "g", meaning: s("g"), unit: "dB" },
          { tex: "N(t)", meaning: s("N"), unit: "dB" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{c("own_rule")}</p>
      <p>{c("good")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ConcerthallTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("sides")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WidthChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("same")}</p>
    </>
  );
}

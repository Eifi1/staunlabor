/**
 * The text below the hearing page's play: `HearingageModel`, `HearingageComputed`, `HearingageTrick`. The page holds the state
 * and the play, `hearingage-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { NeededChart } from "./hearingage-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hearingage.${part}.${key}`);
}

/** What the years add, what is needed then, and the age at which a tone goes. */
function AgeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const fit = [
    { tex: String.raw`\alpha`, meaning: s("alpha") },
    { tex: String.raw`\beta`, meaning: s("beta") },
  ];
  const loss = { tex: "H", meaning: s("H"), unit: "dB" };
  const quiet = { tex: "T", meaning: s("T"), unit: "dB" };
  return (
    <>
      <Equation
        tex={String.raw`H = \alpha\,(Y - 18)^{\beta}`}
        reads={m("loss")}
        symbols={[loss, { tex: "Y", meaning: s("Y"), unit: "a" }, ...fit]}
      />
      <p>{m("fits")}</p>
      <Equation
        tex={String.raw`L_{\min} = T + H`}
        reads={m("needed")}
        symbols={[{ tex: String.raw`L_{\min}`, meaning: s("Lmin"), unit: "dB" }, quiet, loss]}
      />
      <Equation
        tex={String.raw`Y^* = 18 + \left(\frac{L - T}{\alpha}\right)^{1/\beta}`}
        reads={m("last")}
        symbols={[
          { tex: "Y^*", meaning: s("Ystar"), unit: "a" },
          { tex: "L", meaning: s("L"), unit: "dB" },
          quiet,
          ...fit,
        ]}
      />
    </>
  );
}

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["cochlea", "to_cochlea"],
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

export function HearingageModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <AgeEquations />
      <p>{m("spread")}</p>
      <p>{m("groups")}</p>
      <p>{m("cells")}</p>
      <p>{m("mosquito")}</p>
      <Neighbours />
    </>
  );
}

export function HearingageComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L_{\min}(f) &= L_1 + (L_2 - L_1)\,u \\[2pt] u &= \frac{\ln(f/f_1)}{\ln(f_2/f_1)} \end{aligned}`}
        reads={c("between")}
        symbols={[
          { tex: String.raw`L_{\min}(f)`, meaning: s("Lmin"), unit: "dB" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_1, f_2", meaning: s("f12"), unit: "Hz" },
          { tex: "L_1, L_2", meaning: s("L12"), unit: "dB" },
          { tex: "u", meaning: s("u") },
        ]}
      />
      <p>{c("search")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HearingageTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("steep")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <NeededChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("louder")}</p>
    </>
  );
}

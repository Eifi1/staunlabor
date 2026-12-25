/**
 * The text below the play of "The hill everyone sees differently": `ContrastchartModel`,
 * `ContrastchartComputed`, `ContrastchartTrick`.
 *
 * Apart from `contrastchart-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `contrastchart-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HillsChart } from "./contrastchart-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.contrastchart.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** What stands in the picture: its contrast, and how many stripes fill a degree. */
function PictureEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} C = \frac{L_{\max} - L_{\min}}{L_{\max} + L_{\min}} \\ S = \frac{1}{C} \end{gathered}`}
        reads={m("contrast")}
        symbols={[
          { tex: "C", meaning: s("C") },
          { tex: String.raw`L_{\max},\ L_{\min}`, meaning: s("L") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <Equation
        tex={String.raw`f = \frac{\pi}{180} \cdot \frac{n\,D}{W}`}
        reads={m("angle")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: s("per_degree") },
          { tex: "n", meaning: s("n") },
          { tex: "D", meaning: s("D"), unit: "cm" },
          { tex: "W", meaning: s("W"), unit: "cm" },
        ]}
      />
    </>
  );
}

/** The hill, and where on the picture it stands. */
function HillEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \log S &= \log S_m \\ &\quad - \left(\frac{\log\,(f/f_m)}{\tfrac{1}{2}\,\beta \log 2}\right)^{\!2} \end{aligned}`}
        reads={m("hill")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "S_m", meaning: s("Sm") },
          { tex: "f", meaning: s("f"), unit: s("per_degree") },
          { tex: "f_m", meaning: s("fm"), unit: s("per_degree") },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: s("doublings") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`x_m = \frac{\log_2 (f_m/f_0)}{6}`}
        reads={m("place")}
        symbols={[
          { tex: "x_m", meaning: s("xm") },
          { tex: "f_m", meaning: s("fm"), unit: s("per_degree") },
          { tex: "f_0", meaning: s("f0"), unit: s("per_degree") },
        ]}
      />
    </>
  );
}

export function ContrastchartModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PictureEquations />
      <p>{m("people")}</p>
      <HillEquations />
      <p>{m("why")}</p>
      <p>{m("light")}</p>
      <Linked text={m("machbands_link")} exhibit="machbands" />
      <Linked text={m("weber_link")} exhibit="weber" />
      <Linked text={m("hybrid_link")} exhibit="hybrid" />
    </>
  );
}

export function ContrastchartComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= \tfrac{1}{2}\,(1 + C \sin\varphi) \\ \varphi &= 2\pi\,\frac{n - 2}{\ln 64} \\ n &= 2 \cdot 64^{\,x} \end{aligned}`}
        reads={c("picture")}
        symbols={[
          { tex: "L", meaning: s("light") },
          { tex: "C", meaning: s("C") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "n", meaning: s("n") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <p>{c("dots")}</p>
      <p>{c("width")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ContrastchartTrick() {
  const w = useWords("sweet");
  const c = useWords("chart");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("twist")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <HillsChart />
        <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
      </figure>
    </>
  );
}

/**
 * The text below the play of the page `starcolour`: `StarcolourModel`, `StarcolourComputed`, `StarcolourTrick`.
 *
 * Apart from `starcolour-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `starcolour-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./starcolour-views";

function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string) => t(`experiments.starcolour.${key}`),
    s: (key: string) => t(`experiments.starcolour.symbols.${key}`),
  };
}

export function StarcolourModel() {
  const { p, s } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <p>{p("model.index_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} c &= B - V \\ &= -2.5\,\log_{10}\frac{F_B}{F_V} + C \end{aligned}`}
        reads={p("model.index")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "B, V", meaning: s("BV") },
          { tex: "F_B, F_V", meaning: s("F"), unit: "W/m²" },
          { tex: "C", meaning: s("C") },
        ]}
      />
      <p>{p("model.thermometer_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{T}{4600\ \text{K}} ={}& \frac{1}{0.92\,c + 1.7} \\ &+ \frac{1}{0.92\,c + 0.62} \end{aligned}`}
        reads={p("model.thermometer")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <p>{p("model.light_intro")}</p>
      <Equation
        tex={String.raw`\frac{L}{L_\odot} = \left(\frac{R}{R_\odot}\right)^2 \left(\frac{T}{T_\odot}\right)^4`}
        reads={p("model.light")}
        symbols={[
          { tex: String.raw`L, L_\odot`, meaning: s("L"), unit: "W" },
          { tex: String.raw`R, R_\odot`, meaning: s("R"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`T_\odot`, meaning: s("Tsun"), unit: "K" },
        ]}
      />
    </>
  );
}

export function StarcolourComputed() {
  const { p, s } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} 0.92\,c = -h + \sqrt{h^2 - 1.054 + \frac{2.32}{u}} \\ h = 1.16 - \frac{1}{u}, \quad u = \frac{T}{4600\ \text{K}} \end{gathered}`}
        reads={p("computed.inverse")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "h", meaning: s("h") },
          { tex: "u", meaning: s("u") },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{p("computed.data")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

const NEIGHBOURS = ["glow", "starspectrum", "starlife", "parallax"] as const;

export function StarcolourTrick() {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.tap")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.fit")}</p>
      <p>{p("sweet.size")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {NEIGHBOURS.map((exhibit) => (
          <li key={exhibit}>
            {p(`links.${exhibit}`)}{" "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}

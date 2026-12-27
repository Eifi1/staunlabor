/**
 * The text below the play of the bird on the wire: `BirdwireModel`, `BirdwireComputed`, `BirdwireTrick`.
 *
 * Apart from `birdwire-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `birdwire-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CurrentView } from "./birdwire-views";
import { exhibitEntry } from "./exhibits";
import { figures, type Perch } from "./simulate/birdwire";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.birdwire.${part}.${key}`);
}

export function BirdwireModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} R_\mathrm{w} = R'\,d \\ U_\mathrm{f} \approx I\,R_\mathrm{w} \end{gathered}`}
        reads={m("feet")}
        symbols={[
          { tex: String.raw`R_\mathrm{w}`, meaning: s("R_w"), unit: "Ω" },
          { tex: "R'", meaning: s("R_line"), unit: "Ω/m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`U_\mathrm{f}`, meaning: s("U_f"), unit: "V" },
          { tex: "I", meaning: s("I"), unit: "A" },
        ]}
      />
      <p>{m("feet_numbers")}</p>
      <p>{m("charge")}</p>
      <Equation
        tex={String.raw`\begin{gathered} C = 4\pi\,\varepsilon_0\,r \\ I_\mathrm{c} = 2\pi f\,C\,U_\mathrm{E} \end{gathered}`}
        reads={m("charge_reads")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`I_\mathrm{c}`, meaning: s("I_c"), unit: "A" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`U_\mathrm{E}`, meaning: s("U_E"), unit: "V" },
        ]}
      />
      <p>{m("second")}</p>
      <Equation
        tex={String.raw`\begin{gathered} U_\mathrm{E} = \frac{U}{\sqrt3} \\ I_\mathrm{b} = \frac{U_\mathrm{b}}{R_\mathrm{b}} \end{gathered}`}
        reads={m("second_reads")}
        symbols={[
          { tex: String.raw`U_\mathrm{E}`, meaning: s("U_E"), unit: "V" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: String.raw`I_\mathrm{b}`, meaning: s("I_b"), unit: "A" },
          { tex: String.raw`U_\mathrm{b}`, meaning: s("U_b"), unit: "V" },
          { tex: String.raw`R_\mathrm{b}`, meaning: s("R_b"), unit: "Ω" },
        ]}
      />
      <p>{m("second_numbers")}</p>
      <p>
        {m("feel_link")} <TextLink href={exhibitEntry("feel").path}>{t("experiments.exhibits.feel.title")}</TextLink>
      </p>
    </>
  );
}

export function BirdwireComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("side")}</p>
      <Equation
        tex={String.raw`U_\mathrm{f} = I\,\frac{R_\mathrm{w}\,R_\mathrm{b}}{R_\mathrm{w} + R_\mathrm{b}}`}
        reads={c("divider")}
        symbols={[
          { tex: String.raw`U_\mathrm{f}`, meaning: s("U_f"), unit: "V" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: String.raw`R_\mathrm{w}`, meaning: s("R_w"), unit: "Ω" },
          { tex: String.raw`R_\mathrm{b}`, meaning: s("R_b"), unit: "Ω" },
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BirdwireTrick({ start }: { start: Perch | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("charge")}</p>
      {start ? (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CurrentView shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.birdwire.amps.caption")}
          </figcaption>
        </figure>
      ) : null}
      <p>{w("second")}</p>
      <p>{w("people")}</p>
    </>
  );
}

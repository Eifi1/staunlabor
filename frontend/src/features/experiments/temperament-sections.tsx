/**
 * The text below the twelve fifths' play: `TemperamentModel`, `TemperamentComputed`, `TemperamentTrick`.
 *
 * Apart from `temperament-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `temperament-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickChart } from "./temperament-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.temperament.${part}.${key}`),
    s: (key: string) => t(`experiments.temperament.symbols.${key}`),
  };
}

/** What twelve fifths miss by, the cent it is told in, and what four of them do to the third. */
function GapEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{(3/2)^{12}}{2^{7}} = \frac{129.746}{128} = \frac{3^{12}}{2^{19}} = 1.0136`}
        reads={m("comma")}
        symbols={[
          { tex: "3/2", meaning: s("fifth") },
          { tex: "2", meaning: s("octave") },
        ]}
      />
      <Equation
        tex={String.raw`c = 1200\,\log_2 \frac{f_2}{f_1}`}
        reads={m("cent")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "ct" },
          { tex: "f_1, f_2", meaning: s("f12"), unit: "Hz" },
        ]}
      />
      <p>{m("never")}</p>
      <p>{m("twelve")}</p>
      <Equation
        tex={String.raw`\frac{(3/2)^4}{2^2} : \frac54 = \frac{81}{80} \;\widehat{=}\; 21.5\ \text{ct}`}
        reads={m("third")}
        symbols={[
          { tex: "3/2", meaning: s("fifth") },
          { tex: "2", meaning: s("octave") },
          { tex: "5/4", meaning: s("third") },
        ]}
      />
    </>
  );
}

/** Where the tunings put the gap, and how it is heard. */
function TuningEquations() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("where")}</p>
      <Equation
        tex={String.raw`\delta_5 = -t, \qquad \delta_3 = 21.5 - 4t, \qquad \delta_{12} = -23.5 + 11t`}
        reads={m("chain")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "ct" },
          { tex: String.raw`\delta_5`, meaning: s("d5"), unit: "ct" },
          { tex: String.raw`\delta_3`, meaning: s("d3"), unit: "ct" },
          { tex: String.raw`\delta_{12}`, meaning: s("d12"), unit: "ct" },
        ]}
      />
      <p>{m("pythagorean")}</p>
      <p>{m("meantone")}</p>
      <p>{m("werckmeister")}</p>
      <p>{m("equal")}</p>
      <p>
        {m("beats_intro")}{" "}
        <TextLink href={exhibitEntry("beats").path}>{t("experiments.exhibits.beats.title")}</TextLink>
      </p>
      <Equation
        tex={String.raw`b_5 = |2 f_5 - 3 f_1|, \qquad b_3 = |4 f_3 - 5 f_1|`}
        reads={m("beats")}
        symbols={[
          { tex: "b_5, b_3", meaning: s("b"), unit: "1/s" },
          { tex: "f_1", meaning: s("f1"), unit: "Hz" },
          { tex: "f_3, f_5", meaning: s("f35"), unit: "Hz" },
        ]}
      />
      <p>{m("beats_numbers")}</p>
      <p>{m("piano")}</p>
    </>
  );
}

export function TemperamentModel() {
  return (
    <>
      <GapEquations />
      <TuningEquations />
    </>
  );
}

export function TemperamentComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("chain")}</p>
      <Equation
        tex={String.raw`f = 440\ \text{Hz} \cdot 2^{(c - c_A)/1200}`}
        reads={m("pitch")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("cnote"), unit: "ct" },
          { tex: "c_A", meaning: s("cA"), unit: "ct" },
        ]}
      />
      <p>{m("sound")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function TemperamentTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.temperament.sweet.hide")}</p>
      <p>{t("experiments.temperament.sweet.price")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.temperament.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.temperament.sweet.end")}</p>
    </>
  );
}

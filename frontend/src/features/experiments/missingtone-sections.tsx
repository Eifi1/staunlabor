/**
 * The text below the play of the tone nobody plays: `MissingtoneModel`, `MissingtoneComputed`, `MissingtoneTrick`.
 *
 * Apart from `missingtone-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `missingtone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ShiftChart } from "./missingtone-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.missingtone.${part}.${key}`),
    s: (key: string) => t(`experiments.missingtone.symbols.${key}`),
  };
}

/** The partials, and why their sum repeats with or without the lowest. */
function PartialEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`f_n = n f_0 + \Delta`}
        reads={m("partials")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\Delta`, meaning: s("D"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`r(\tau) = \frac{1}{N} \sum_{n} \cos(2\pi f_n \tau)`}
        reads={m("match")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "N", meaning: s("N") },
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \Delta = 0 \ \Rightarrow \\ r\!\left(\tfrac{1}{f_0}\right) = \frac{1}{N} \sum_{n} \cos(2\pi n) = 1 \end{gathered}`}
        reads={m("exact")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\Delta`, meaning: s("D"), unit: "Hz" },
        ]}
      />
    </>
  );
}

/** How a repeat becomes a pitch, and what a shift does to it. */
function PitchEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`P = \frac{1}{\tau^*}, \qquad \left(1 - \frac{\tau^*}{T}\right) r(\tau^*) = \max`}
        reads={m("pitch")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "Hz" },
          { tex: String.raw`\tau^*`, meaning: s("taustar"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <Equation
        tex={String.raw`P \approx \frac{f_k}{k} = f_0 + \frac{\Delta}{k}`}
        reads={m("shift")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "Hz" },
          { tex: "k", meaning: s("k") },
          { tex: "f_k", meaning: s("fk"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\Delta`, meaning: s("D"), unit: "Hz" },
        ]}
      />
    </>
  );
}

export function MissingtoneModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <PartialEquations />
      <PitchEquations />
      <p>{m("listeners")}</p>
      <p>{m("distortion")}</p>
      <p>
        {m("links")} <TextLink href={exhibitEntry("timbre").path}>{t("experiments.exhibits.timbre.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("churchbell").path}>{t("experiments.exhibits.churchbell.title")}</TextLink>
      </p>
    </>
  );
}

export function MissingtoneComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("search")}</p>
      <Equation
        tex={String.raw`r'(\tau) = 0 \ \Leftrightarrow\ \sum_{n} f_n \sin(2\pi f_n \tau) = 0`}
        reads={m("peak")}
        symbols={[
          { tex: "r'", meaning: s("slope"), unit: "1/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
        ]}
      />
      <p>{m("astray")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function MissingtoneTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.missingtone.sweet.answer")}</p>
      <p>{t("experiments.missingtone.sweet.test")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <ShiftChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.missingtone.sweet.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.missingtone.sweet.jump")}</p>
    </>
  );
}

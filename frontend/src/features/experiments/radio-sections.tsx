/**
 * The text below the radio's play: `RadioModel`, `RadioComputed`, `RadioTrick`.
 *
 * Apart from `radio-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `radio-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { NearChart } from "./radio-views";

/** The trick's circuit is on this station, kHz, and as sharp as these three, whatever the reader has set. */
const TRICK_KHZ = 972;
const TRICK_QUALITIES = [30, 100, 300] as const;

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.radio.${part}.${key}`),
    s: (key: string) => t(`experiments.radio.symbols.${key}`),
  };
}

/** The beat of the circuit, its swing under any wave, and how wide it listens. */
function CircuitEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`f_0 = \frac{1}{2\pi\sqrt{L\,C}}`}
        reads={m("beat")}
        symbols={[
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "L", meaning: s("L"), unit: "H" },
          { tex: "C", meaning: s("C"), unit: "F" },
        ]}
      />
      <p>{m("beat_numbers")}</p>
      <Equation
        tex={String.raw`|H| = \frac{1}{\sqrt{1 + Q^2\left(\dfrac{f}{f_0} - \dfrac{f_0}{f}\right)^2}}`}
        reads={m("swing")}
        symbols={[
          { tex: "H", meaning: s("H") },
          { tex: "Q", meaning: s("Q") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
        ]}
      />
      <p>{m("swing_numbers")}</p>
      <Equation
        tex={String.raw`\Delta f = \frac{f_0}{Q}, \qquad Q = R\,\sqrt{\frac{C}{L}}`}
        reads={m("width")}
        symbols={[
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "Q", meaning: s("Q") },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: "L", meaning: s("L"), unit: "H" },
        ]}
      />
    </>
  );
}

/** The sound on the wave, and what the circuit leaves of it. */
function SoundEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("sound_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} &(1 + m\cos 2\pi F t)\,\sin 2\pi f t \\ &\quad = \sin 2\pi f t + \tfrac{m}{2}\sin 2\pi (f + F)t \\ &\qquad + \tfrac{m}{2}\sin 2\pi (f - F)t \end{aligned}`}
        reads={m("sidebands")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "F", meaning: s("F"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("diode")}</p>
      <Equation
        tex={String.raw`a_F = \frac{|H_f|}{2}\,\left|\frac{H_{f+F}}{H_f} + \left(\frac{H_{f-F}}{H_f}\right)^{*}\right|`}
        reads={m("kept")}
        symbols={[
          { tex: "a_F", meaning: s("aF") },
          { tex: String.raw`H_f, H_{f \pm F}`, meaning: s("Hf") },
          { tex: "{}^{*}", meaning: s("star") },
        ]}
      />
    </>
  );
}

export function RadioModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <CircuitEquations />
      <SoundEquations />
      <p>{m("history")}</p>
      <p>
        {m("links")} <TextLink href={exhibitEntry("circuit").path}>{t("experiments.exhibits.circuit.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("theremin").path}>{t("experiments.exhibits.theremin.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("resonance").path}>{t("experiments.exhibits.resonance.title")}</TextLink>
      </p>
    </>
  );
}

export function RadioComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot{u} + \frac{\omega_0}{Q}\,\dot{u} + \omega_0^2\,u &= \frac{\dot{\imath}}{C} \\ \omega_0 = 2\pi f_0, \qquad \tau &= \frac{Q}{\pi f_0} \end{aligned}`}
        reads={m("equation")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "V" },
          { tex: "i", meaning: s("i"), unit: "A" },
          { tex: String.raw`\omega_0`, meaning: s("w0"), unit: "1/s" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "Q", meaning: s("Q") },
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("solved")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function RadioTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.radio.sweet.${key}`);
  return (
    <>
      <p>{w("step")}</p>
      <p>{w("sharp")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <NearChart dial={TRICK_KHZ} qualities={TRICK_QUALITIES} label={t("experiments.radio.view_trick")} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.radio.trick.caption")}</figcaption>
      </figure>
      <p>{w("slow")}</p>
    </>
  );
}

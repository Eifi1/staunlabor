/**
 * The text below the microphone's play: `MicrophoneModel`, `MicrophoneComputed`, `MicrophoneTrick`.
 *
 * Apart from `microphone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `microphone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { AtomView } from "./microphone-views";
import type { Setup } from "./simulate/microphone";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.microphone.${part}.${key}`);
}

/** From the charge that stays to the voltage, and from the pressure to the travel. */
function TravelEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} q = C_\mathrm{m}\,E, \qquad C_\mathrm{m} = \frac{\varepsilon A}{D + x} \\ e = E_0\,\frac{x}{D} \end{gathered}`}
        reads={m("voltage")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: String.raw`C_\mathrm{m}`, meaning: s("Cm"), unit: "F" },
          { tex: "E", meaning: s("E"), unit: "V" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "F/m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "e", meaning: s("e"), unit: "V" },
          { tex: "E_0", meaning: s("E0"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} x = \frac{C\,p}{\pi a^2}, \qquad \frac1C = \frac{8\,T}{\pi a^4} + \frac{1}{C_\mathrm{c}} \end{gathered}`}
        reads={m("travel")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "C", meaning: s("C"), unit: "m⁵/N" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "N/m" },
          { tex: String.raw`C_\mathrm{c}`, meaning: s("Cc"), unit: "m⁵/N" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** How high it hears, how low, and what it is not. */
function RangeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`f_0 = \frac{1}{2\pi\sqrt{L\,C}}, \qquad Q = \frac{1}{R_a}\sqrt{\frac{L}{C}}`}
        reads={m("resonance")}
        symbols={[
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "L", meaning: s("L"), unit: "kg/m⁴" },
          { tex: "C", meaning: s("C"), unit: "m⁵/N" },
          { tex: "Q", meaning: s("Q") },
          { tex: "R_a", meaning: s("Ra"), unit: "N·s/m⁵" },
        ]}
      />
      <p>{m("tension")}</p>
      <Equation
        tex={String.raw`f_\mathrm{c} = \frac{1}{2\pi\,R\,C_\mathrm{m}}`}
        reads={m("cutoff")}
        symbols={[
          { tex: String.raw`f_\mathrm{c}`, meaning: s("fc"), unit: "Hz" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: String.raw`C_\mathrm{m}`, meaning: s("Cm"), unit: "F" },
        ]}
      />
      <p>{m("electret")}</p>
    </>
  );
}

export function MicrophoneModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <TravelEquations />
      <RangeEquations />
      <p>
        {m("coil_link")}{" "}
        <TextLink href={exhibitEntry("loudspeaker").path}>{t("experiments.exhibits.loudspeaker.title")}</TextLink>
      </p>
    </>
  );
}

export function MicrophoneComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{x(f)}{x(0)} = \frac{1}{\sqrt{(1 - r^2)^2 + (r/Q)^2}} \\ r = \frac{f}{f_0} \end{gathered}`}
        reads={c("response")}
        symbols={[
          { tex: "x(f)", meaning: s("xf"), unit: "m" },
          { tex: "x(0)", meaning: s("x0"), unit: "m" },
          { tex: "r", meaning: s("r") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "Q", meaning: s("Q") },
        ]}
      />
      <Equation
        tex={String.raw`p_n = \sqrt{4\,k\,T_\mathrm{r}\,R_a\,\Delta f}`}
        reads={c("hiss")}
        symbols={[
          { tex: "p_n", meaning: s("pn"), unit: "Pa" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: String.raw`T_\mathrm{r}`, meaning: s("Tr"), unit: "K" },
          { tex: "R_a", meaning: s("Ra"), unit: "N·s/m⁵" },
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
        ]}
      />
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MicrophoneTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <AtomView setup={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.microphone.atoms.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("charge")}</p>
      <p>{w("field")}</p>
    </>
  );
}

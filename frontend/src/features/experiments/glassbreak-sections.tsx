/**
 * The text below the play of the glass sung at: `GlassbreakModel`, `GlassbreakComputed`, `GlassbreakTrick`.
 *
 * Apart from `glassbreak-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `glassbreak-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { NeedChart } from "./glassbreak-views";
import type { Song } from "./simulate/glassbreak";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.glassbreak.${part}.${key}`);
}

/** The glass's own note, how its swing builds up, and what is left of it beside the note. */
function SwingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} f = \frac{1}{12\pi}\sqrt{\frac{3E}{\rho}}\;\frac{a}{R^2}\,\sqrt{k} \\ k = \frac{9 + (R/H)^4}{1.25} \end{gathered}`}
        reads={m("note")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} A(t) = A_\infty\,\left|1 - e^{-t/\tau + 2\pi i\,\Delta f\,t}\right| \\ \tau = \frac{Q}{\pi f} \end{gathered}`}
        reads={m("grow")}
        symbols={[
          { tex: "A(t)", meaning: s("A"), unit: "m" },
          { tex: String.raw`A_\infty`, meaning: s("Ainf"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "Q", meaning: s("Q") },
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("grow_numbers")}</p>
      <Equation
        tex={String.raw`A_\infty = \frac{A_0}{\sqrt{1 + (2Q\,\Delta f/f)^2}}`}
        reads={m("beside")}
        symbols={[
          { tex: String.raw`A_\infty`, meaning: s("Ainf"), unit: "m" },
          { tex: "A_0", meaning: s("A0"), unit: "m" },
          { tex: "Q", meaning: s("Q") },
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("beside_numbers")}</p>
    </>
  );
}

/** The stress in the bent rim, and what its deepest scratch lets it bear. */
function BreakEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\sigma = E\,\frac{a}{2}\cdot\frac{3A}{R^2}`}
        reads={m("bend")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\sigma_\mathrm{B} = \frac{K}{1.122\,\sqrt{\pi c}}`}
        reads={m("scratch")}
        symbols={[
          { tex: String.raw`\sigma_\mathrm{B}`, meaning: s("sigmaB"), unit: "Pa" },
          { tex: "K", meaning: s("K"), unit: "Pa·√m" },
          { tex: "c", meaning: s("c"), unit: "m" },
        ]}
      />
      <p>{m("scratch_numbers")}</p>
    </>
  );
}

export function GlassbreakModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <SwingEquations />
      <BreakEquations />
      <p>{m("real")}</p>
      <p>
        {m("glass_link")} <TextLink href={exhibitEntry("glass").path}>{t("experiments.exhibits.glass.title")}</TextLink>
      </p>
    </>
  );
}

export function GlassbreakComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("loud")}</p>
      <Equation
        tex={String.raw`\begin{aligned} A_0 = 1\,\text{mm} &\cdot 10^{(L - 125)/20} \\ &\cdot \frac{Q}{3000}\cdot\left(\frac{1\,\text{mm}}{a}\right)^{3} \end{aligned}`}
        reads={c("scale")}
        symbols={[
          { tex: "A_0", meaning: s("A0"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: "Q", meaning: s("Q") },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{c("doubt")}</p>
      <p>{c("follow")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GlassbreakTrick({ glasses }: { glasses: { ordinary: Song; thin: Song } | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("swing")}</p>
      {glasses && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <NeedChart {...glasses} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.glassbreak.need.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("record")}</p>
      <p>{w("care")}</p>
    </>
  );
}

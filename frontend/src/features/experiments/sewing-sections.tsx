/**
 * The text below the lockstitch's play: `SewingModel`, `SewingComputed`, `SewingTrick`.
 *
 * Apart from `sewing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `sewing-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LoopView } from "./sewing-views";

/** The sentences and symbols of the page's own catalogue part. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.sewing.model.${key}`),
    s: (key: string) => t(`experiments.sewing.symbols.${key}`),
  };
}

/** The thread in one stitch, in a metre of seam, and where the two cross. */
function ThreadEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\ell_N = s + 2d, \qquad \ell_S = s + 2\,(h - d)`}
        reads={m("stitch")}
        symbols={[
          { tex: String.raw`\ell_N, \ell_S`, meaning: s("l"), unit: "mm" },
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "h", meaning: s("h"), unit: "mm" },
          { tex: "d", meaning: s("d"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{\ell_N + \ell_S}{s} &= 2\left(1 + \frac{h}{s}\right) \\[4pt] &= 2\left(1 + \frac{1}{2.5}\right) = 2.8 \end{aligned}`}
        reads={m("ratio")}
        symbols={[
          { tex: String.raw`\ell_N + \ell_S`, meaning: s("sum"), unit: "mm" },
          { tex: "h", meaning: s("h"), unit: "mm" },
          { tex: "s", meaning: s("s"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{d}{h} = \frac{1}{2} - \left(\frac{T_N}{T_S} - 1\right), \qquad 0 \le \frac{d}{h} \le 1`}
        reads={m("crossing")}
        symbols={[
          { tex: "d/h", meaning: s("dh") },
          { tex: "T_N", meaning: s("TN"), unit: "N" },
          { tex: "T_S", meaning: s("TS"), unit: "N" },
        ]}
      />
      <p>{m("crossing_assumed")}</p>
    </>
  );
}

export function SewingModel() {
  const { m, s } = useWords();
  return (
    <>
      <ThreadEquations />
      <Equation
        tex={String.raw`n = \frac{D}{\ell_N} = \frac{114.3}{3.5} \approx 33`}
        reads={m("passes")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "D", meaning: s("D"), unit: "mm" },
          { tex: String.raw`\ell_N`, meaning: s("lN"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`L = \frac{B\,s}{\ell_S} = \frac{50 \cdot 2.5}{3.5} \approx 35.7\ \text{m}`}
        reads={m("bobbin")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "B", meaning: s("B"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: String.raw`\ell_S`, meaning: s("lS"), unit: "mm" },
        ]}
      />
      <p>{m("bobbin_numbers")}</p>
    </>
  );
}

export function SewingComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.sewing.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \alpha = 2\,(\varphi - 200^\circ), \\[4pt] \lambda = \sqrt{1 + H^2 - 2H\cos\alpha} \end{gathered}`}
        reads={c("loop")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "H", meaning: s("H") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \tan\frac{\beta}{2} = \frac{H - 1}{H + 1} \cdot \frac{1}{\tan(\alpha/2)}, \\[4pt] A = \frac{\alpha - \beta - \sin(\alpha - \beta)}{2\pi} \end{gathered}`}
        reads={c("through")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: String.raw`\alpha, \beta`, meaning: s("alphabeta"), unit: "rad" },
          { tex: "H", meaning: s("H") },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
      <p>
        {c("capstan")}{" "}
        <TextLink href={exhibitEntry("capstan").path}>{t("experiments.exhibits.capstan.title")}</TextLink>
      </p>
    </>
  );
}

export function SewingTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.sewing.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LoopView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("ends")}</p>
      <p>{w("chain")}</p>
      <p>{w("eye")}</p>
    </>
  );
}

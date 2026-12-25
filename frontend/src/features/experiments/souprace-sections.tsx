/**
 * The text below the race's play: `SoupraceModel`, `SoupraceComputed`, `SoupraceTrick`.
 *
 * Apart from `souprace-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `souprace-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/souprace";
import { TieChart } from "./souprace-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.souprace.${part}.${key}`);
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

/** Rolling without slipping, and what grip it takes. */
function RollEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`a = \frac{g\sin\alpha}{1 + \beta}, \qquad \beta = \frac{I}{m\,r^2}`}
        reads={m("roll")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("betas")}</p>
      <Equation
        tex={String.raw`\mu \ge \frac{\beta}{1 + \beta}\,\tan\alpha`}
        reads={m("grip")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{m("slide")}</p>
    </>
  );
}

/** The can: how it starts, how it ends, and the liquid in between. */
function CanEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("can")}</p>
      <Equation
        tex={String.raw`\begin{aligned} a_0 &= \frac{M\,g\sin\alpha}{M + S} \\ a_\infty &= \frac{M\,g\sin\alpha}{M + S + m_\mathrm{f}/2} \end{aligned}`}
        reads={m("ends")}
        symbols={[
          { tex: "a_0", meaning: s("a0"), unit: "m/s²" },
          { tex: String.raw`a_\infty`, meaning: s("aend"), unit: "m/s²" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "S", meaning: s("S"), unit: "kg" },
          { tex: String.raw`m_\mathrm{f}`, meaning: s("mf"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{\partial u}{\partial t} = \nu\,\frac{\partial}{\partial r}\left(\frac{1}{r}\,\frac{\partial (r\,u)}{\partial r}\right) \\ u(R) = v \end{gathered}`}
        reads={m("liquid")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "r", meaning: s("rr"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("spread")}</p>
    </>
  );
}

export function SoupraceModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <RollEquations />
      <CanEquations />
      <p>{m("real")}</p>
      <Linked text={m("ramp_link")} exhibit="ramp" />
      <Linked text={m("maxwell_link")} exhibit="maxwell" />
    </>
  );
}

export function SoupraceComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} v(t) &= a_\infty t + C - \sum_k A_k\,e^{-k^2\nu t/R^2} \\ 0 &= \kappa\,k + \frac{J_2(k)}{J_1(k)}, \quad \kappa = \frac{M + S}{2\,m_\mathrm{f}} \end{aligned}`}
        reads={c("sum")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`a_\infty`, meaning: s("aend"), unit: "m/s²" },
          { tex: "C", meaning: s("C"), unit: "m/s" },
          { tex: "A_k", meaning: s("Ak"), unit: "m/s" },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "J_1, J_2", meaning: s("J") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} A_k &= \frac{M\,g\sin\alpha\,R^2}{\nu\,m_\mathrm{f}\,k^2\,(1 + 4\kappa + \kappa^2 k^2)} \\ C &= \sum_k A_k \end{aligned}`}
        reads={c("parts")}
        symbols={[
          { tex: "A_k", meaning: s("Ak"), unit: "m/s" },
          { tex: "C", meaning: s("C"), unit: "m/s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "S", meaning: s("S"), unit: "kg" },
          { tex: String.raw`m_\mathrm{f}`, meaning: s("mf"), unit: "kg" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** `start`: the page's can and ramp, for the chart; `null` until the defaults are there. */
export function SoupraceTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("energy")}</p>
      <p>{w("shape")}</p>
      <p>{w("soup")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TieChart setup={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.souprace.tie.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("thick")}</p>
    </>
  );
}

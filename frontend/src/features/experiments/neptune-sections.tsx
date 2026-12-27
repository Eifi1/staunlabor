/**
 * The text below the reckoned planet's play: `NeptuneModel`, `NeptuneComputed`, `NeptuneTrick`.
 *
 * Apart from `neptune-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `neptune-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ValleyChart } from "./neptune-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.neptune.${part}.${key}`);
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

/** The pull beside the Sun's, and the angle between the two planets. */
function PullEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{F}{F_\odot} = m\left(\frac{a}{a' - a}\right)^{2}`}
        reads={m("pull")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`F_\odot`, meaning: s("F_sun"), unit: "N" },
          { tex: "m", meaning: s("m") },
          { tex: "a", meaning: s("a"), unit: "au" },
          { tex: "a'", meaning: s("a_far"), unit: "au" },
        ]}
      />
      <Equation
        tex={String.raw`\psi = (n - n')\,(t - t_0)`}
        reads={m("angle")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: "n", meaning: s("n"), unit: "°/a" },
          { tex: "n'", meaning: s("n_far"), unit: "°/a" },
          { tex: "t", meaning: s("t"), unit: "a" },
          { tex: "t_0", meaning: s("t0"), unit: "a" },
        ]}
      />
    </>
  );
}

export function NeptuneModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <PullEquations />
      <p>{m("rhythm")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta &= c_1 + c_2 t \\ &\quad + c_3 \sin nt + c_4 \cos nt \end{aligned}`}
        reads={m("ordinary")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "″" },
          { tex: String.raw`c_1 \ldots c_4`, meaning: s("c") },
          { tex: "n", meaning: s("n"), unit: "°/a" },
          { tex: "t", meaning: s("t"), unit: "a" },
        ]}
      />
      <p>{m("hidden")}</p>
      <p>{m("history")}</p>
      <p>{m("second")}</p>
      <Linked text={m("areas")} exhibit="areas" />
      <Linked text={m("transit")} exhibit="transit" />
    </>
  );
}

export function NeptuneComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("data")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot x - 2n\dot y - 3n^2 x &= R(\psi) \\ \ddot y + 2n\dot x &= T(\psi) \end{aligned}`}
        reads={c("system")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "au" },
          { tex: "y", meaning: s("y"), unit: "au" },
          { tex: "n", meaning: s("n"), unit: "°/a" },
          { tex: "R", meaning: s("R"), unit: "au/a²" },
          { tex: "T", meaning: s("T"), unit: "au/a²" },
        ]}
      />
      <p>{c("search")}</p>
      <Equation
        tex={String.raw`m = \frac{\sum u_i\,b_i}{\sum b_i^2}`}
        reads={c("mass")}
        symbols={[
          { tex: "m", meaning: s("m_earths") },
          { tex: "u_i", meaning: s("u"), unit: "″" },
          { tex: "b_i", meaning: s("b"), unit: "″" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function NeptuneTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("why")}</p>
      <p>{w("year")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ValleyChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.neptune.chart.valley_caption")}
        </figcaption>
      </figure>
      <p>{w("distance")}</p>
      <p>{w("luck")}</p>
    </>
  );
}

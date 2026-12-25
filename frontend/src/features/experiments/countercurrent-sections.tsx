/**
 * The text below the play of the duck's leg: `CountercurrentModel`, `CountercurrentComputed`,
 * `CountercurrentTrick`.
 *
 * Apart from `countercurrent-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `countercurrent-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LossChart } from "./countercurrent-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Leg } from "./simulate/countercurrent";

const LINKS: readonly Exhibit[] = ["penguins", "shrew", "heatpipe"];

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.countercurrent.${part}.${key}`);
}

/** What the blood carries, and what crosses over the one way and the other. */
function VesselEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`C = \rho\, c\, \dot V, \qquad N = \frac{k}{C}`}
        reads={m("stream")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "W/K" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "g/ml" },
          { tex: "c", meaning: s("c"), unit: "J/(g K)" },
          { tex: String.raw`\dot V`, meaning: s("V"), unit: "ml/s" },
          { tex: "k", meaning: s("k"), unit: "W/K" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <Equation
        tex={String.raw`\varepsilon_{\rightrightarrows} = \frac{1 - e^{-2N}}{2} \le \frac12`}
        reads={m("same")}
        symbols={[
          { tex: String.raw`\varepsilon_{\rightrightarrows}`, meaning: s("eps_same") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <Equation
        tex={String.raw`\varepsilon_{\rightleftarrows} = \frac{N}{1 + N}`}
        reads={m("opposite")}
        symbols={[
          { tex: String.raw`\varepsilon_{\rightleftarrows}`, meaning: s("eps_opposite") },
          { tex: "N", meaning: s("N") },
        ]}
      />
    </>
  );
}

export function CountercurrentModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <VesselEquations />
      <Equation
        tex={String.raw`\begin{aligned} \varphi &= 1 - e^{-G/C} \\ \dot Q &= C\,(T_b - T_g)\,\frac{\varphi\,(1 - \varepsilon)}{1 - \varepsilon\,(1 - \varphi)} \end{aligned}`}
        reads={m("loss")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "G", meaning: s("G"), unit: "W/K" },
          { tex: "C", meaning: s("C"), unit: "W/K" },
          { tex: String.raw`\dot Q`, meaning: s("Q"), unit: "W" },
          { tex: "T_b", meaning: s("Tb"), unit: "°C" },
          { tex: "T_g", meaning: s("Tg"), unit: "°C" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("frost")}</p>
      <p>
        {m("links")}
        {LINKS.map((exhibit, k) => (
          <span key={exhibit}>
            {k > 0 ? ", " : " "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function CountercurrentComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} C\,\frac{dT_a}{dx} &= -k\,(T_a - T_v) \\ \pm\, C\,\frac{dT_v}{dx} &= k\,(T_a - T_v) \end{aligned}`}
        reads={c("balance")}
        symbols={[
          { tex: "T_a", meaning: s("Ta"), unit: "°C" },
          { tex: "T_v", meaning: s("Tv"), unit: "°C" },
          { tex: "x", meaning: s("x") },
          { tex: "C", meaning: s("C"), unit: "W/K" },
          { tex: "k", meaning: s("k"), unit: "W/K" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CountercurrentTrick({ leg }: { leg: Leg | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("against")}</p>
      {leg && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LossChart leg={leg} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.countercurrent.loss.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("gill")}</p>
    </>
  );
}

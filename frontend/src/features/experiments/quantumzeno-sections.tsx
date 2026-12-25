/**
 * The text below the play of the atoms kept still: `QuantumzenoModel`, `QuantumzenoComputed`, `QuantumzenoTrick`.
 *
 * Apart from `quantumzeno-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `quantumzeno-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LooksChart } from "./quantumzeno-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.quantumzeno.${part}.${key}`);
}

export function QuantumzenoModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\theta = \Theta\,\frac{t}{T}`}
        reads={m("tilt")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\Theta`, meaning: s("Theta"), unit: "°" },
          { tex: "t", meaning: s("t"), unit: "ms" },
          { tex: "T", meaning: s("T"), unit: "ms" },
        ]}
      />
      <Equation
        tex={String.raw`p = \sin^2\frac{\theta}{2}`}
        reads={m("chance")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`n\,p \approx \frac{\pi^2}{4\,n}`}
        reads={m("sum")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <Equation
        tex={String.raw`P = \tfrac12\left[1 - \cos^n\!\left(\tfrac{\Theta}{n}\right)\right]`}
        reads={m("share")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\Theta`, meaning: s("Theta"), unit: "°" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("what")}</p>
      <p>{m("decay")}</p>
      <p>{m("name")}</p>
    </>
  );
}

export function QuantumzenoComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`s_k = s_{k-1}\,(1 - p_k) + (1 - s_{k-1})\,p_k`}
        reads={c("step")}
        symbols={[
          { tex: "s_k", meaning: s("sk") },
          { tex: "p_k", meaning: s("pk") },
        ]}
      />
      <p>{c("atoms")}</p>
      <p>{c("pulse")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function QuantumzenoTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("square")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LooksChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.quantumzeno.trick_chart.caption")}
        </figcaption>
      </figure>
      <p>{w("measured")}</p>
      <p>{w("limit")}</p>
      <p>
        {w("clock_link")}{" "}
        <TextLink href={exhibitEntry("atomclock").path}>{t("experiments.exhibits.atomclock.title")}</TextLink>
      </p>
    </>
  );
}

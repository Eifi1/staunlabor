/**
 * The text below the play of chance's clumps: `PoissonrainModel`, `PoissonrainComputed`, `PoissonrainTrick`.
 *
 * Apart from `poissonrain-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `poissonrain-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { FieldsView, LondonChart } from "./poissonrain-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.poissonrain.${part}.${key}`);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["geiger", "runs", "birthday"] as const;

export function PoissonrainModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`P(k) = \frac{\lambda^k}{k!}\,e^{-\lambda}, \quad \lambda = \frac{n}{52}`}
        reads={m("law")}
        symbols={[
          { tex: "P(k)", meaning: s("P") },
          { tex: "k", meaning: s("k") },
          { tex: "k!", meaning: s("factorial") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "n", meaning: s("n") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("one_a_week")}</p>
      <p>{m("causes")}</p>
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {m(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function PoissonrainComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Q_m = \frac{n!}{52^n}\,[x^n]\,T_m(x)^{52} \\ T_m(x) = \sum_{j=0}^{m} \frac{x^j}{j!} \end{gathered}`}
        reads={c("year")}
        symbols={[
          { tex: "Q_m", meaning: s("Q") },
          { tex: "m", meaning: s("m") },
          { tex: "n", meaning: s("n") },
          { tex: "[x^n]", meaning: s("coefficient") },
          { tex: "T_m(x)", meaning: s("T") },
          { tex: "x", meaning: s("x") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <Equation
        tex={String.raw`X = \sum_{k} \frac{(O_k - E_k)^2}{E_k}`}
        reads={c("misfit")}
        symbols={[
          { tex: "X", meaning: s("X") },
          { tex: "O_k", meaning: s("O") },
          { tex: "E_k", meaning: s("E") },
          { tex: "k", meaning: s("hits") },
        ]}
      />
      <p>{c("draws")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PoissonrainTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("threes")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FieldsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.poissonrain.fields.caption")}
        </figcaption>
      </figure>
      <p>{w("even")}</p>
      <p>{w("london")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LondonChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.poissonrain.london.caption")}
        </figcaption>
      </figure>
      <p>{w("limits")}</p>
    </>
  );
}

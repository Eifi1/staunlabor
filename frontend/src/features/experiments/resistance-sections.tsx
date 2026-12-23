/**
 * The text below the play of the one that is left: `ResistanceModel`,
 * `ResistanceComputed`, `ResistanceTrick`.
 *
 * Apart from `resistance-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `resistance-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./resistance-views";

/** How many mutations a culture has, how many each leaves, and the rate from the empty dishes. */
function MutationEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.resistance.model.${key}`);
  const s = (key: string) => t(`experiments.resistance.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m = \mu\,(N - N_0)`}
        reads={m("mutations")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "N", meaning: s("N") },
          { tex: "N_0", meaning: s("N0") },
        ]}
      />
      <p>{m("mutations_numbers")}</p>
      <Equation
        tex={String.raw`p_0 = e^{-m} \quad\Rightarrow\quad \mu \approx -\frac{\ln p_0}{N}`}
        reads={m("empty")}
        symbols={[{ tex: "p_0", meaning: s("p0") }]}
      />
      <p>{m("empty_numbers")}</p>
      <Equation
        tex={String.raw`q_k = \frac{1}{k\,(k + 1)}, \qquad q_1 + \dots + q_k = 1 - \frac{1}{k + 1}`}
        reads={m("family")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "q_k", meaning: s("qk") },
        ]}
      />
      <p>{m("family_numbers")}</p>
    </>
  );
}

/** What the two stories predict for the mean and the variance, and two drugs at once. */
function StoryEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.resistance.model.${key}`);
  const s = (key: string) => t(`experiments.resistance.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\bar r = \mu N \ln\frac{N}{N_0}, \qquad \sigma^2 = 2\mu N\left(\frac{N}{N_0} - 1\right) - \bar r`}
        reads={m("spread")}
        symbols={[
          { tex: String.raw`\bar r`, meaning: s("r") },
          { tex: String.raw`\sigma^2`, meaning: s("sigma2") },
        ]}
      />
      <p>{m("spread_numbers")}</p>
      <p>{m("experiment")}</p>
      <Equation
        tex={String.raw`z = N\left(\mu \ln\frac{N}{N_0}\right)^{2}`}
        reads={m("both")}
        symbols={[{ tex: "z", meaning: s("z") }]}
      />
      <p>{m("both_numbers")}</p>
    </>
  );
}

export function ResistanceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.resistance.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <MutationEquations />
      <StoryEquations />
      <p>{m("drugs")}</p>
      <p>{m("wild")}</p>
      <p>{m("official")}</p>
    </>
  );
}

export function ResistanceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.resistance.computed.${key}`);
  const s = (key: string) => t(`experiments.resistance.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}N}{\mathrm{d}t} = \beta N, \qquad \frac{\mathrm{d}\bar r}{\mathrm{d}t} = \beta \bar r + \mu \beta N`}
        reads={c("growth")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "N", meaning: s("Nt") },
          { tex: String.raw`\bar r`, meaning: s("rt") },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <p>{c("dice")}</p>
      <Equation
        tex={String.raw`p_n = \frac{m}{n}\sum_{k=1}^{n} k\,q_k\,p_{n-k}`}
        reads={c("recursion")}
        symbols={[
          { tex: "p_n", meaning: s("pn") },
          { tex: "q_k", meaning: s("qk") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ResistanceTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.resistance.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.resistance.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.resistance.sweet.numbers")}</p>
      <p>{t("experiments.resistance.sweet.left")}</p>
    </>
  );
}

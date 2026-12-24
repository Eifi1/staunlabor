/**
 * The text below the play of two flashes and one place: `PositronModel`,
 * `PositronComputed`, `PositronTrick`.
 *
 * Apart from `positron-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `positron-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./positron-views";

/** The energy of a flash, and what the difference in arrival says. */
function PairEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.positron.model.${key}`);
  const s = (key: string) => t(`experiments.positron.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} e^+ + e^- \to 2\,\gamma, \\[0.4em] E = m\,c^2 = 511\ \text{keV} \end{gathered}`}
        reads={m("energy")}
        symbols={[
          { tex: "e^+", meaning: s("positron") },
          { tex: "e^-", meaning: s("electron") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "E", meaning: s("E"), unit: "keV" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>
        {m("binding")}{" "}
        <TextLink href={exhibitEntry("binding").path}>{t("experiments.exhibits.binding.title")}</TextLink>
      </p>
      <Equation
        tex={String.raw`\Delta t = \frac{2x}{c} \quad\Rightarrow\quad \Delta x = \frac{c\,\Delta t}{2}`}
        reads={m("clock")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
        ]}
      />
      <p>{m("clock_numbers")}</p>
    </>
  );
}

/** The smeared shadows, and the sharpened ones. */
function PictureEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.positron.model.${key}`);
  const s = (key: string) => t(`experiments.positron.symbols.${key}`);
  return (
    <>
      <p>{m("shadow")}</p>
      <Equation
        tex={String.raw`b(\vec x) = \frac{1}{\pi}\int_0^{\pi} p_\theta(s)\,\mathrm{d}\theta, \qquad b(r) \approx \frac{N}{\pi\,r}`}
        reads={m("smear")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "1/mm" },
          { tex: String.raw`\vec x`, meaning: s("place"), unit: "mm" },
          { tex: String.raw`p_\theta`, meaning: s("p"), unit: "1/mm" },
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "N", meaning: s("N") },
          { tex: "r", meaning: s("r"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} f(\vec x) = \int_0^{\pi} (p_\theta * h)(s)\,\mathrm{d}\theta, \\[0.4em] \hat h(k) = |k| \end{gathered}`}
        reads={m("sharpen")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "1/mm²" },
          { tex: "h", meaning: s("h"), unit: "1/mm²" },
          { tex: "*", meaning: s("star") },
          { tex: String.raw`\hat h`, meaning: s("hhat"), unit: "1/mm" },
          { tex: "k", meaning: s("k"), unit: "1/mm" },
        ]}
      />
      <p>{m("ring_numbers")}</p>
    </>
  );
}

export function PositronModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.positron.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PairEquations />
      <PictureEquations />
      <p>{m("real")}</p>
      <p>
        {m("mri")} <TextLink href={exhibitEntry("mri").path}>{t("experiments.exhibits.mri.title")}</TextLink>
      </p>
    </>
  );
}

export function PositronComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.positron.computed.${key}`);
  const s = (key: string) => t(`experiments.positron.symbols.${key}`);
  return (
    <>
      <p>{c("run")}</p>
      <Equation
        tex={String.raw`\begin{gathered} q_i = \tau\sum_j h_{i-j}\,p_j, \qquad h_0 = \frac{1}{4\tau^2}, \\[0.4em] h_{\pm1,\,\pm3,\,\pm5,\dots} = -\frac{1}{n^2\pi^2\tau^2}, \\[0.4em] h_{\pm2,\,\pm4,\dots} = 0 \end{gathered}`}
        reads={c("filter")}
        symbols={[
          { tex: "p_j", meaning: s("pj"), unit: "1/mm" },
          { tex: "q_i", meaning: s("qi"), unit: "1/mm²" },
          { tex: "h_n", meaning: s("hn"), unit: "1/mm²" },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "mm" },
        ]}
      />
      <p>{c("picture")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \delta = \frac{D}{4}\,\alpha \\[0.4em] = \frac{800\ \text{mm}}{4}\cdot 0.5^\circ\cdot\frac{\pi}{180^\circ} = 1.7\ \text{mm} \end{gathered}`}
        reads={c("bent")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "mm" },
          { tex: "D", meaning: s("D"), unit: "mm" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function PositronTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.positron.sweet.trick")}</p>
      <p>{t("experiments.positron.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.positron.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}

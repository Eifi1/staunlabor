/**
 * The text below the slit's play: `UncertaintyModel`, `UncertaintyComputed`, `UncertaintyTrick`.
 *
 * Apart from `uncertainty-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `uncertainty-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./uncertainty-views";

export function UncertaintyModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.uncertainty.model.${key}`);
  const s = (key: string) => t(`experiments.uncertainty.symbols.${key}`);
  const planck = { tex: "h", meaning: s("h"), unit: "J·s" };
  const slit = { tex: "a", meaning: s("a"), unit: "m" };
  const wave = { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{h}{p}`}
        reads={m("wave")}
        symbols={[wave, planck, { tex: "p", meaning: s("p"), unit: "kg·m/s" }]}
      />
      <p>{m("wave_numbers")}</p>
      <Equation
        tex={String.raw`a\,\sin\theta = \lambda`}
        reads={m("dark")}
        symbols={[slit, { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" }, wave]}
      />
      <p>{m("dark_numbers")}</p>
      <Equation
        tex={String.raw`\Delta p = p\,\frac{\lambda}{a} = \frac{h}{a} \quad\Rightarrow\quad a \cdot \Delta p = h`}
        reads={m("product")}
        symbols={[
          { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "kg·m/s" },
          { tex: "p", meaning: s("p"), unit: "kg·m/s" },
          wave,
          slit,
          planck,
        ]}
      />
      <p>{m("product_numbers")}</p>
      <Equation
        tex={String.raw`\sigma_x\,\sigma_p \ge \frac{\hbar}{2} = \frac{h}{4\pi}`}
        reads={m("kennard")}
        symbols={[
          { tex: String.raw`\sigma_x`, meaning: s("sx"), unit: "m" },
          { tex: String.raw`\sigma_p`, meaning: s("sp"), unit: "kg·m/s" },
          { tex: String.raw`\hbar`, meaning: s("hbar"), unit: "J·s" },
          planck,
        ]}
      />
      <p>{m("kennard_slit")}</p>
      <p>{m("vienna")}</p>
      <p>
        {m("near")} <TextLink href={exhibitEntry("slits").path}>{t("experiments.exhibits.slits.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("electrons").path}>{t("experiments.exhibits.electrons.title")}</TextLink>
      </p>
    </>
  );
}

export function UncertaintyComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.uncertainty.computed.${key}`);
  const s = (key: string) => t(`experiments.uncertainty.symbols.${key}`);
  const shared = [
    { tex: "a", meaning: s("a"), unit: "m" },
    { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
    { tex: "L", meaning: s("L"), unit: "m" },
  ];
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I &= \tfrac12\left[\big(C(u_2) - C(u_1)\big)^2 + \big(S(u_2) - S(u_1)\big)^2\right] \\ u_{1,2} &= \sqrt{2N}\left(\frac{x}{a} \mp \frac12\right), \qquad N = \frac{a^2}{\lambda L} \end{aligned}`}
        reads={c("fresnel")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "C,\\ S", meaning: s("CS") },
          { tex: "u_1,\\ u_2", meaning: s("u") },
          { tex: "N", meaning: s("N") },
          { tex: "x", meaning: s("x"), unit: "m" },
          ...shared,
        ]}
      />
      <p>{c("half")}</p>
      <Equation
        tex={String.raw`a^* \approx \sqrt{1.9\,\lambda L}, \qquad b^* \approx 0.50\,\sqrt{\lambda L}`}
        reads={c("best")}
        symbols={[
          { tex: "a^*", meaning: s("abest"), unit: "m" },
          { tex: "b^*", meaning: s("bbest"), unit: "m" },
          ...shared.slice(1),
        ]}
      />
      <p>{c("best_numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function UncertaintyTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.uncertainty.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("everything")}</p>
      <p>{s("one_hit")}</p>
      <p>{s("football")}</p>
    </>
  );
}

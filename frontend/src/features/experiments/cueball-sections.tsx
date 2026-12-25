/**
 * The text below the play of the shot that brings the ball back: `CueballModel`, `CueballComputed`, `CueballTrick`.
 *
 * Apart from `cueball-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `cueball-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./cueball-views";

/** The cue's spin, what the cloth makes of it, and the ball rolling. */
function ClothEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cueball.model.${key}`);
  const s = (key: string) => t(`experiments.cueball.symbols.${key}`);
  return (
    <>
      <p>{m("cue_intro")}</p>
      <Equation
        tex={String.raw`w_0 = R\,\omega_0 = \tfrac{5}{2}\,b\,v_0`}
        reads={m("cue")}
        symbols={[
          { tex: "w_0", meaning: s("w0"), unit: "m/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
          { tex: "b", meaning: s("b") },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
        ]}
      />
      <p>{m("cloth_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} v &= v_0 - \mu g\,t \\ w &= w_0 + \tfrac{5}{2}\,\mu g\,t \end{aligned}`}
        reads={m("cloth")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`v_r = \tfrac{5}{7}\,v + \tfrac{2}{7}\,w`}
        reads={m("rolls")}
        symbols={[
          { tex: "v_r", meaning: s("vr"), unit: "m/s" },
          { tex: "v,\\ w", meaning: s("vw"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** The hit, and the ball rolling out. */
function HitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cueball.model.${key}`);
  const s = (key: string) => t(`experiments.cueball.symbols.${key}`);
  return (
    <>
      <p>{m("hit_intro")}</p>
      <Equation
        tex={String.raw`v' = \frac{1 - e}{2}\,v, \qquad w' = w`}
        reads={m("hit")}
        symbols={[
          { tex: "v,\\ w", meaning: s("vw_hit"), unit: "m/s" },
          { tex: "v',\\ w'", meaning: s("vw_after"), unit: "m/s" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`s = \frac{v_r^2}{2\,\mu_r\,g}`}
        reads={m("out")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "v_r", meaning: s("vr"), unit: "m/s" },
          { tex: String.raw`\mu_r`, meaning: s("mur") },
        ]}
      />
    </>
  );
}

export function CueballModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.cueball.model.intro")}</p>
      <ClothEquations />
      <HitEquations />
    </>
  );
}

export function CueballComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cueball.computed.${key}`);
  const s = (key: string) => t(`experiments.cueball.symbols.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\begin{aligned} d_{\max} &= \frac{v_0^2}{\mu g}\left(\tau - \frac{\tau^2}{2}\right) \\[4pt] \tau &= \frac{|b| - k}{1 - k}, \quad k = \frac{1 - e}{2} \end{aligned}`}
        reads={c("farthest")}
        symbols={[
          { tex: String.raw`d_{\max}`, meaning: s("dmax"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: "k", meaning: s("k") },
          { tex: "b", meaning: s("b") },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CueballTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.cueball.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.cueball.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.cueball.sweet.numbers")}</p>
      <p>{t("experiments.cueball.sweet.square")}</p>
    </>
  );
}

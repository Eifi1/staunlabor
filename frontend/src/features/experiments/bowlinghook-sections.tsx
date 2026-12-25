/**
 * The text below the play of the ball that turns late: `BowlinghookModel`, `BowlinghookComputed`, `BowlinghookTrick`.
 *
 * Apart from `bowlinghook-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `bowlinghook-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bowlinghook-views";

export function BowlinghookModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bowlinghook.model.${key}`);
  const s = (key: string) => t(`experiments.bowlinghook.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\vec u = \vec v - \vec w, \qquad w = r\,\omega`}
        reads={m("slip")}
        symbols={[
          { tex: String.raw`\vec u`, meaning: s("u"), unit: "m/s" },
          { tex: String.raw`\vec v`, meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\vec w`, meaning: s("w"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
        ]}
      />
      <p>{m("push_intro")}</p>
      <Equation
        tex={String.raw`\vec r = \vec v_0\,t + \tfrac{1}{2}\,\mu g\,t^2\,\vec e`}
        reads={m("parabola")}
        symbols={[
          { tex: String.raw`\vec r`, meaning: s("place"), unit: "m" },
          { tex: String.raw`\vec v_0`, meaning: s("v0"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\vec e`, meaning: s("e") },
        ]}
      />
      <Equation
        tex={String.raw`t_r = \frac{2\,u_0}{7\,\mu g}`}
        reads={m("until")}
        symbols={[
          { tex: "t_r", meaning: s("tr"), unit: "s" },
          { tex: "u_0", meaning: s("u0"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function BowlinghookComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bowlinghook.computed.${key}`);
  const s = (key: string) => t(`experiments.bowlinghook.symbols.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \vec v_r &= \tfrac{5}{7}\,\vec v_0 + \tfrac{2}{7}\,\vec w_0 \\[4pt] \tan\theta &= \frac{2\,w_0\sin\alpha}{5\,v_0 + 2\,w_0\cos\alpha} \end{aligned}`}
        reads={c("turn")}
        symbols={[
          { tex: String.raw`\vec v_r`, meaning: s("vr"), unit: "m/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "w_0", meaning: s("w0"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("real")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BowlinghookTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bowlinghook.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.bowlinghook.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("late")}</p>
      <p>{s("settled")}</p>
      <p>{s("why")}</p>
    </>
  );
}

/**
 * The text below the play of the ball that turns back: `SuperballModel`, `SuperballComputed`, `SuperballTrick`.
 *
 * Apart from `superball-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `superball-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TouchView } from "./superball-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.superball.${part}.${key}`);
}

/** The touching point's speed, its turning round, and what stays. */
function BounceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} s &= v - R\,\omega &&(\downarrow) \\ s &= v + R\,\omega &&(\uparrow) \end{aligned}`}
        reads={m("touch")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\downarrow, \uparrow`, meaning: s("sides") },
        ]}
      />
      <Equation
        tex={String.raw`s' = -e_x\,s`}
        reads={m("reversed")}
        symbols={[
          { tex: "s, s'", meaning: s("s_both"), unit: "m/s" },
          { tex: "e_x", meaning: s("ex") },
        ]}
      />
      <p>{m("grip")}</p>
      <Equation
        tex={String.raw`v' \pm \tfrac25\,R\,\omega' = v \pm \tfrac25\,R\,\omega`}
        reads={m("kept")}
        symbols={[
          { tex: "v, v'", meaning: s("v_both"), unit: "m/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\omega, \omega'`, meaning: s("omega_both"), unit: "1/s" },
          { tex: String.raw`\pm`, meaning: s("pm") },
          { tex: String.raw`\tfrac25`, meaning: s("share") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} v' &= v - \tfrac27\,(1 + e_x)\,s \\ R\,\omega' &= R\,\omega \pm \tfrac57\,(1 + e_x)\,s \end{aligned}`}
        reads={m("after")}
        symbols={[
          { tex: "v, v'", meaning: s("v_both"), unit: "m/s" },
          { tex: "e_x", meaning: s("ex") },
          { tex: "s", meaning: s("s"), unit: "m/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\omega, \omega'`, meaning: s("omega_both"), unit: "1/s" },
          { tex: String.raw`\pm`, meaning: s("pm") },
        ]}
      />
    </>
  );
}

export function SuperballModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <BounceEquations />
      <p>{m("numbers")}</p>
      <p>{m("real")}</p>
      <p>
        {m("bounce_link")}{" "}
        <TextLink href={exhibitEntry("bounce").path}>{t("experiments.exhibits.bounce.title")}</TextLink>
      </p>
    </>
  );
}

export function SuperballComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x = x_0 + v\,t \\ y = y_0 + w\,t - \tfrac12\,g\,t^2 \\ w' = -e_y\,w_\mathrm{a} \end{gathered}`}
        reads={c("flight")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "x_0, y_0", meaning: s("xy0"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: String.raw`w_\mathrm{a}, w'`, meaning: s("w_both"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "e_y", meaning: s("ey") },
        ]}
      />
      <Equation
        tex={String.raw`\frac{v}{v_0}:\quad 1,\ \frac37,\ -\frac{31}{49},\ -\frac{333}{343}`}
        reads={c("ideal")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
        ]}
      />
      <p>{c("friction")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SuperballTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TouchView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.superball.touch.caption")}
        </figcaption>
      </figure>
      <p>{w("steps")}</p>
      <p>{w("rubber")}</p>
    </>
  );
}

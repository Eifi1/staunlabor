/**
 * The text below the play of the page `chimneyspiral`: `ChimneyspiralModel`, `ChimneyspiralComputed`, `ChimneyspiralTrick`. The
 * page holds the state and the play, `chimneyspiral-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SharesView } from "./chimneyspiral-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.chimneyspiral.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["vortex", "to_vortex"],
    ["aeolian", "to_aeolian"],
    ["damper", "to_damper"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ChimneyspiralModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("vortices")}</p>
      <Equation
        tex={String.raw`f = \mathrm{St}\,\frac{U}{b}, \qquad U_c = \frac{b\,n}{\mathrm{St}}`}
        reads={m("critical")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\mathrm{St}`, meaning: s("St") },
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "U_c", meaning: s("Uc"), unit: "m/s" },
          { tex: "n", meaning: s("n"), unit: "Hz" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("lock")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot y &+ \left(2\zeta\omega + \tfrac{\gamma}{\mu}\,\omega_f\right)\dot y + \omega^2 y \\ &= \omega_f^2\,M\,\alpha\,q \\[4pt] \ddot q &+ \varepsilon\,\omega_f\,(q^2 - 1)\,\dot q + \omega_f^2\,q \\ &= A\,\beta\,\ddot y \end{aligned}`}
        reads={m("coupled")}
        symbols={[
          { tex: "y", meaning: s("y") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\omega_f`, meaning: s("omegaf"), unit: "1/s" },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "M", meaning: s("M") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "A", meaning: s("A") },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
      <p>{m("both_ways")}</p>
      <p>{m("spiral")}</p>
      <Equation
        tex={String.raw`\alpha = \frac{\int_0^{1-s} x^2\,\mathrm{d}x}{\int_0^1 x^2\,\mathrm{d}x} = (1 - s)^3`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: "s", meaning: s("s") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <p>{m("measured")}</p>
      <Neighbours />
    </>
  );
}

export function ChimneyspiralComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("chimney")}</p>
      <Equation
        tex={String.raw`n = 1000\,\frac{b}{h^2}\,\sqrt{\frac{W_s}{W_t}}`}
        reads={c("own")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "Hz" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "W_s", meaning: s("Ws"), unit: "kg/m" },
          { tex: "W_t", meaning: s("Wt"), unit: "kg/m" },
        ]}
      />
      <p>{c("loop")}</p>
      <Equation
        tex={String.raw`\begin{aligned} 0 &= (1 - W)\,D \\ &\quad + A \beta M \alpha\,W\,(\delta^2 - W) \\ D &= (\delta^2 - W)^2 + \lambda^2 W \\ q_0 &= 2\,\sqrt{1 + \tfrac{A \beta M \alpha\,\lambda W}{\varepsilon D}} \\ y_0 &= M \alpha\,q_0 / \sqrt{D} \end{aligned}`}
        reads={c("steady")}
        symbols={[
          { tex: "W", meaning: s("W") },
          { tex: "D", meaning: s("D") },
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "q_0", meaning: s("q0") },
          { tex: "y_0", meaning: s("y0") },
          { tex: String.raw`A,\ \beta,\ M,\ \alpha,\ \varepsilon`, meaning: s("above") },
        ]}
      />
      <p>{c("near")}</p>
      <p>{c("standard")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChimneyspiralTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SharesView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("top")}</p>
      <p>{w("price")}</p>
    </>
  );
}

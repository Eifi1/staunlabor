/**
 * The text below the play on the diabolo: `DiaboloModel`, `DiaboloComputed`, `DiaboloTrick`. The page holds the state and the play,
 * `diabolo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { RateChart } from "./diabolo-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Play } from "./simulate/diabolo";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.diabolo.${part}.${key}`);
}

/** The symbols of the page's equations: each formula takes those it has. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    C: { tex: "C", meaning: s("C"), unit: "kg·m²" },
    A: { tex: "A", meaning: s("A"), unit: "kg·m²" },
    m: { tex: "m", meaning: s("m"), unit: "kg" },
    r: { tex: "r", meaning: s("r"), unit: "m" },
    h: { tex: "h", meaning: s("h"), unit: "m" },
    g: { tex: "g", meaning: s("g"), unit: "m/s²" },
    e: { tex: "e", meaning: s("e"), unit: "m" },
    a: { tex: "a", meaning: s("a"), unit: "m" },
    b: { tex: "b", meaning: s("b"), unit: "m" },
    l: { tex: "l", meaning: s("l"), unit: "m" },
    omega: { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
    omega0: { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
    Omega: { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
    Lambda: { tex: String.raw`\Lambda`, meaning: s("Lambda"), unit: "rad/s" },
    theta: { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
    phi: { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
  };
}

export function DiaboloModel() {
  const m = useWords("model");
  const s = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} C &= \tfrac{1}{2}\,m\,r^2 \\ A &= m\left(\tfrac{1}{4}\,r^2 + \tfrac{1}{2}\,h^2\right) \end{aligned}`}
        reads={m("inertia")}
        symbols={[s.C, s.A, s.m, s.r, s.h]}
      />
      <p>{m("quarter")}</p>
      <Equation
        tex={String.raw`\Omega = \frac{m\,g\,e}{C\,\omega} = \frac{2\,g\,e}{r^2\,\omega}`}
        reads={m("turn")}
        symbols={[s.Omega, s.m, s.g, s.e, s.C, s.omega, s.r]}
      />
      <p>{m("slant")}</p>
      <Equation
        tex={String.raw`\Lambda = \frac{m\,g\,a\,b}{2\,l\,C\,\omega} = \frac{g\,a\,b}{l\,r^2\,\omega}`}
        reads={m("stick")}
        symbols={[s.Lambda, s.m, s.g, s.a, s.b, s.l, s.C, s.omega, s.r]}
      />
      <p>{m("weight")}</p>
      <Equation
        tex={String.raw`\omega_0 = \frac{\sqrt{A\,m\,g\,a}}{C}`}
        reads={m("least")}
        symbols={[s.omega0, s.A, s.m, s.g, s.a, s.C]}
      />
      <p>{m("nod")}</p>
    </>
  );
}

export function DiaboloComputed() {
  const c = useWords("computed");
  const s = useSymbols();
  return (
    <>
      <p>{c("motion")}</p>
      <Equation
        tex={String.raw`\begin{aligned} A\,\ddot\theta &= m\,g\,(e\cos\theta + a\sin\theta) \\ &\quad - C\,\omega\,\dot\varphi\cos\theta \\ &\quad - A\,\dot\varphi^2\sin\theta\cos\theta \end{aligned}`}
        reads={c("height")}
        symbols={[s.A, s.theta, s.phi, s.m, s.g, s.e, s.a, s.C, s.omega]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}}{\mathrm{d}t}\bigl(A\,\dot\varphi\cos^2\theta &- C\,\omega\sin\theta\bigr) \\ &= \frac{m\,g\,a\,b}{2\,l} \end{aligned}`}
        reads={c("swing")}
        symbols={[s.A, s.phi, s.theta, s.C, s.omega, s.m, s.g, s.a, s.b, s.l]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["gyroscope", "frisbee"];

export function DiaboloTrick({ play }: { play: Play | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("advice")}</p>
      <p>{w("faster")}</p>
      {play && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RateChart play={play} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.diabolo.chart.caption")}
          </figcaption>
        </figure>
      )}
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

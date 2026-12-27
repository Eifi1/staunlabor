/**
 * The text below the turning ring's play: `SpinhabitatModel`, `SpinhabitatComputed`, `SpinhabitatTrick`.
 *
 * Apart from `spinhabitat-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `spinhabitat-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { OffsetChart } from "./spinhabitat-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.spinhabitat.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The weight at the floor, and how much less of it there is at the head. */
function WeightEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`a = \Omega^2 R, \quad \Omega = \frac{2\pi\,n}{60}`}
        reads={m("weight")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "1/min" },
        ]}
      />
      <p>{m("rings")}</p>
      <Equation
        tex={String.raw`\frac{a - a_H}{a} = \frac{H}{R}`}
        reads={m("head")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "a_H", meaning: s("aH"), unit: "m/s²" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The ball let go, from outside; the same curve as a force from inside. */
function BallEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("ball")}</p>
      <Equation
        tex={String.raw`d = R\,(\tan\varphi - \varphi), \quad \cos\varphi = 1 - \frac{h}{R}`}
        reads={m("drop")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\ddot{\vec r} = \Omega^2\,\vec r - 2\,\vec\Omega \times \dot{\vec r}`}
        reads={m("forces")}
        symbols={[
          { tex: String.raw`\vec r`, meaning: s("r"), unit: "m" },
          { tex: String.raw`\dot{\vec r},\ \ddot{\vec r}`, meaning: s("rdot"), unit: "m/s, m/s²" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
        ]}
      />
    </>
  );
}

export function SpinhabitatModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <WeightEquations />
      <BallEquations />
      <p>{m("comfort")}</p>
      <p>{m("proposals")}</p>
      <Linked text={m("coriolis")} exhibit="coriolis" />
    </>
  );
}

export function SpinhabitatComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("line")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \left|\vec p + \vec v\,t\right| = R \\ t = \frac{\rho\,v_y + \sqrt{\rho^2 v_y^2 + v^2 (R^2 - \rho^2)}}{v^2} \end{gathered}`}
        reads={c("lands")}
        symbols={[
          { tex: String.raw`\vec p`, meaning: s("p"), unit: "m" },
          { tex: String.raw`\vec v`, meaning: s("v"), unit: "m/s" },
          { tex: "v_y", meaning: s("vy"), unit: "m/s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("back")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Why turning faster does not help: how far behind the feet a ball let go lands, over the ring's size. */
export function SpinhabitatTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <OffsetChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
    </>
  );
}

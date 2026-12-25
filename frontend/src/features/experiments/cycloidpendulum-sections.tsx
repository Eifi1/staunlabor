/**
 * The text below the play of the pendulum that always takes the same time: `CycloidpendulumModel`,
 * `CycloidpendulumComputed`, `CycloidpendulumTrick`.
 *
 * Apart from `cycloidpendulum-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `cycloidpendulum-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PullView } from "./cycloidpendulum-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.cycloidpendulum.${part}.${key}`);
}

/** The free string: the period grows with the swing. */
function FreeEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{L}{g}}\,\Bigl(1 + \frac{\theta_0^2}{16} + \dots\Bigr)`}
        reads={m("longer")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "rad" },
        ]}
      />
      <p>{m("longer_numbers")}</p>
    </>
  );
}

/** The cheek's shape and the string it leaves free. */
function CheekEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("cheek_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x = r\,(2\theta - \sin 2\theta) \\ y = r\,(1 - \cos 2\theta) \\ r = k\,\frac{L}{4} \end{gathered}`}
        reads={m("cheek")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "k", meaning: s("k") },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\varrho = L\,\bigl(1 - k\,(1 - \cos\theta)\bigr)`}
        reads={m("free")}
        symbols={[
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <p>{m("free_numbers")}</p>
    </>
  );
}

/** The way along the path, the pull along it, and why they grow alike with Huygens' cheeks. */
function WayEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("way_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} s = L\,\bigl((1 - k)\,\theta + k\sin\theta\bigr) \\ \frac{\mathrm{d}^2 s}{\mathrm{d}t^2} = -g\,\sin\theta \end{gathered}`}
        reads={m("way")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} k = 1:\quad s = L\sin\theta \\ \frac{\mathrm{d}^2 s}{\mathrm{d}t^2} = -\frac{g}{L}\,s \\ \Rightarrow\ T = 2\pi\sqrt{\frac{L}{g}} \end{gathered}`}
        reads={m("even")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
    </>
  );
}

export function CycloidpendulumModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <FreeEquation />
      <CheekEquations />
      <WayEquations />
      <p>{m("size")}</p>
      <p>{m("real")}</p>
      <p>
        {m("race_link")} <TextLink href={exhibitEntry("race").path}>{t("experiments.exhibits.race.title")}</TextLink>
      </p>
      <p>
        {m("escapement_link")}{" "}
        <TextLink href={exhibitEntry("escapement").path}>{t("experiments.exhibits.escapement.title")}</TextLink>
      </p>
    </>
  );
}

export function CycloidpendulumComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T = 4\sqrt{\frac{L}{g}}\int_0^{\pi/2}\!\frac{\varrho/L}{\cos\frac{\theta}{2}\,\sqrt{q}}\;\mathrm{d}u \\ q = 1 - k + \tfrac{k}{2}\,(\cos\theta + \cos\theta_0) \\ \sin\tfrac{\theta}{2} = \sin\tfrac{\theta_0}{2}\,\sin u \end{gathered}`}
        reads={c("integral")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "rad" },
          { tex: "k", meaning: s("k") },
          { tex: "u", meaning: s("u"), unit: "rad" },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{c("step_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \varrho\,\frac{\mathrm{d}^2\theta}{\mathrm{d}t^2} = -g\,\sin\theta \\ {}+ k\,L\,\sin\theta\,\Bigl(\frac{\mathrm{d}\theta}{\mathrm{d}t}\Bigr)^2 \end{gathered}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "k", meaning: s("k") },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function CycloidpendulumTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("pull")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PullView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.cycloidpendulum.pull.caption")}
        </figcaption>
      </figure>
      <p>{w("small")}</p>
      <p>{w("clocks")}</p>
    </>
  );
}

/**
 * The text below the bathtub vortex's play: `DrainModel`, `DrainComputed`, `DrainTrick`.
 *
 * Apart from `drain-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `drain-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./drain-views";
import type { Drain } from "./simulate/drain";

/** The swirl, Burgers' core and what stretches it. */
function VortexEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.drain.model.${key}`);
  const s = (key: string) => t(`experiments.drain.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`v(r) = \frac{\Gamma}{2\pi r}, \qquad \Gamma = 2\pi R\, v_R`}
        reads={m("swirl")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "m²/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "v_R", meaning: s("vR"), unit: "m/s" },
        ]}
      />
      <p>{m("swirl_numbers")}</p>
      <Equation
        tex={String.raw`v(r) = \frac{\Gamma}{2\pi r}\left(1 - e^{-r^2/c^2}\right), \quad c = \sqrt{\frac{2\nu_t}{a}}, \qquad v_r = -a\,r, \quad v_z = 2a\,z`}
        reads={m("burgers")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: String.raw`\nu_t`, meaning: s("nut"), unit: "m²/s" },
          { tex: "a", meaning: s("a"), unit: "1/s" },
          { tex: "v_r, v_z", meaning: s("vrvz"), unit: "m/s" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <p>{m("burgers_numbers")}</p>
      <Equation
        tex={String.raw`2a\,H = \frac{4Q}{\pi D^2} \quad\Rightarrow\quad a = \frac{2Q}{\pi D^2 H}`}
        reads={m("pull")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <p>{m("pull_numbers")}</p>
      <Equation
        tex={String.raw`\nu_t = \nu + k\,\Gamma, \qquad k \approx 6\cdot 10^{-5}`}
        reads={m("eddy")}
        symbols={[
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("eddy_numbers")}</p>
    </>
  );
}

/** The surface, the funnel's depth and the bucket beside it. */
function SurfaceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.drain.model.${key}`);
  const s = (key: string) => t(`experiments.drain.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}h}{\mathrm{d}r} = \frac{v^2}{g\,r}`}
        reads={m("slope")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`s = \frac{1}{g}\int_0^\infty \frac{v^2}{r}\,\mathrm{d}r = \ln 2\,\frac{\Gamma^2}{4\pi^2 g\,c^2} = \frac{\ln 2}{4\pi^3}\,\frac{\Gamma^2\,Q}{g\,\nu_t\,D^2 H}`}
        reads={m("depth")}
        symbols={[{ tex: "s", meaning: s("s"), unit: "m" }]}
      />
      <p>{m("depth_numbers")}</p>
      <Equation
        tex={String.raw`\Delta h = \frac{\omega^2 R^2}{2g} = \frac{v_R^2}{2g}, \qquad \omega = \frac{v_R}{R}`}
        reads={m("bucket")}
        symbols={[
          { tex: String.raw`\Delta h`, meaning: s("dh"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <p>{m("bucket_numbers")}</p>
    </>
  );
}

export function DrainModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.drain.model.intro")}</p>
      <VortexEquations />
      <SurfaceEquations />
      <p>{t("experiments.drain.model.measured")}</p>
    </>
  );
}

export function DrainComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.drain.computed.${key}`);
  const s = (key: string) => t(`experiments.drain.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`h(r) = H - \frac{\Gamma^2}{8\pi^2 g\,c^2}\,J\!\left(\frac{r^2}{c^2}\right), \quad J(x) = \frac{(1 - e^{-x})^2}{x} + 2\big(E_1(x) - E_1(2x)\big), \quad E_1(x) = \int_x^\infty \frac{e^{-t}}{t}\,\mathrm{d}t`}
        reads={c("surface")}
        symbols={[
          { tex: "J", meaning: s("J") },
          { tex: "x", meaning: s("x") },
          { tex: "E_1", meaning: s("E1") },
          { tex: "t", meaning: s("t") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DrainTrick({ drain }: { drain: Drain | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.drain.sweet.trick")}</p>
      <p>{t("experiments.drain.sweet.numbers")}</p>
      {drain && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView drain={drain} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.drain.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

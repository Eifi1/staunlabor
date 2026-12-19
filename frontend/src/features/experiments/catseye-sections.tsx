/**
 * The text below the corner reflector's play: `CatseyeModel`, `CatseyeComputed`, `CatseyeTrick`.
 *
 * Apart from `catseye-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `catseye-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { EfficiencyChart } from "./catseye-views";
import type { Corner } from "./simulate/catseye";

const m = (t: (key: string) => string) => (key: string) => t(`experiments.catseye.model.${key}`);
const sym = (t: (key: string) => string) => (key: string) => t(`experiments.catseye.symbols.${key}`);

/** A mirror, and three at right angles. */
function ReversalEquations() {
  const { t } = useTranslation();
  const s = sym(t);
  return (
    <>
      <Equation
        tex={String.raw`\vec d\,' = \vec d - 2\,(\vec d\cdot\vec n)\,\vec n`}
        reads={m(t)("mirror")}
        symbols={[
          { tex: String.raw`\vec d`, meaning: s("d") },
          { tex: String.raw`\vec d\,'`, meaning: s("dp") },
          { tex: String.raw`\vec n`, meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`[a, b, c] \to [-a, b, c] \to [-a, -b, c] \to [-a, -b, -c]`}
        reads={m(t)("three")}
        symbols={[{ tex: "a, b, c", meaning: s("abc") }]}
      />
      <p>{m(t)("roof")}</p>
    </>
  );
}

/** The part of the opening that returns light. */
function ApertureEquations() {
  const { t } = useTranslation();
  const s = sym(t);
  return (
    <>
      <p>{m(t)("aperture_intro")}</p>
      <Equation
        tex={String.raw`\eta = \frac{A\big(P \cap (-P)\big)}{A_0}\,\cos\theta`}
        reads={m(t)("eta")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "P", meaning: s("P") },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "A_0", meaning: s("A0"), unit: "m²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\eta = \frac{2}{\pi}\left(\arccos u - u\sqrt{1 - u^2}\right)\cos\theta, \qquad u = \sqrt2\,\tan\theta_r`}
        reads={m(t)("circle")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: String.raw`\theta_r`, meaning: s("theta_r"), unit: "°" },
        ]}
      />
      <p>{m(t)("aperture_numbers")}</p>
    </>
  );
}

/** Glass: bent at the face, held by total reflection. */
function GlassEquations() {
  const { t } = useTranslation();
  const s = sym(t);
  return (
    <>
      <p>{m(t)("glass_intro")}</p>
      <Equation
        tex={String.raw`\sin\theta = n\,\sin\theta_r, \qquad |d_i| < \cos\theta_c = \sqrt{1 - 1/n^2}, \quad \theta_c = \arcsin\frac{1}{n}`}
        reads={m(t)("glass")}
        symbols={[
          { tex: "n", meaning: s("index") },
          { tex: "d_i", meaning: s("di") },
          { tex: String.raw`\theta_c`, meaning: s("theta_c"), unit: "°" },
        ]}
      />
      <p>{m(t)("glass_numbers")}</p>
    </>
  );
}

/** Angle errors, the eye, diffraction and the Moon. */
function BeamEquations() {
  const { t } = useTranslation();
  const s = sym(t);
  return (
    <>
      <p>{m(t)("beams_intro")}</p>
      <Equation
        tex={String.raw`\gamma = \tfrac{4}{3}\sqrt6\,n\,\delta \approx 3.27\,n\,\delta, \qquad \alpha = \arctan\frac{h}{L}, \qquad \rho = L\tan\gamma`}
        reads={m(t)("beams")}
        symbols={[
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "′" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "′" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
        ]}
      />
      <p>{m(t)("beams_numbers")}</p>
      <Equation
        tex={String.raw`\sin\theta_1 = \frac{3.8317}{\pi}\,\frac{\lambda}{D}, \qquad t = \frac{2L}{c}`}
        reads={m(t)("far")}
        symbols={[
          { tex: String.raw`\theta_1`, meaning: s("theta1"), unit: "rad" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m(t)("far_numbers")}</p>
    </>
  );
}

export function CatseyeModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.catseye.model.intro")}</p>
      <ReversalEquations />
      <ApertureEquations />
      <GlassEquations />
      <BeamEquations />
    </>
  );
}

export function CatseyeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.catseye.computed.${key}`);
  const s = sym(t);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\vec d_{\text{out}} = R_k R_j R_i\,\vec d, \quad R = I - 2\,\vec n\,\vec n^{\mathsf T}, \quad \vec n_i = a\,\vec e_i + b\,(1, 1, 1), \ a^2 = 1 - \sin\delta`}
        reads={c("product")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "I", meaning: s("I") },
          { tex: String.raw`\vec e_i`, meaning: s("e") },
          { tex: "a, b", meaning: s("ab") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CatseyeTrick({ corner }: { corner: Corner | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.catseye.sweet.trick")}</p>
      <p>{t("experiments.catseye.sweet.numbers")}</p>
      {corner && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <EfficiencyChart corner={corner} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.catseye.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

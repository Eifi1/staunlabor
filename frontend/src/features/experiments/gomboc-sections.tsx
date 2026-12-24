/**
 * The text below the play of the body that always gets up: `GombocModel`,
 * `GombocComputed`, `GombocTrick`.
 *
 * Apart from `gomboc-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `gomboc-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./gomboc-views";

/** The slice and why it has two lows at least. */
function PlaneEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.gomboc.model.${key}`);
  const s = (key: string) => t(`experiments.gomboc.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`R^3 = 1 + 3\,(a\cos 2\varphi + b\cos 3\varphi), \qquad \int_0^{2\pi} R^3\,(\cos\varphi, \sin\varphi)\,\mathrm{d}\varphi = 0`}
        reads={m("rim")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{m("plane")}</p>
      <p>{m("weight")}</p>
    </>
  );
}

/** The solid, its rests and its centre of mass. */
function SolidEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.gomboc.model.${key}`);
  const s = (key: string) => t(`experiments.gomboc.symbols.${key}`);
  return (
    <>
      <p>{m("solid_intro")}</p>
      <Equation
        tex={String.raw`r^4 = 1 + 4\varepsilon\,\sin\theta\,\cos(\varphi - P), \qquad P = \tfrac{3\pi}{2}\,\tau\left(z - \tfrac{z^3}{3}\right), \quad z = \cos\theta`}
        reads={m("solid")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "P", meaning: s("P"), unit: "rad" },
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <Equation
        tex={String.raw`c \approx \varepsilon\,\frac{\sin \pi\tau}{\pi\tau}`}
        reads={m("centre")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\tau`, meaning: s("tau") },
        ]}
      />
      <p>{m("centre_numbers")}</p>
      <Equation
        tex="S + U - D = 2"
        reads={m("count")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "U", meaning: s("U") },
          { tex: "D", meaning: s("D") },
        ]}
      />
      <Equation
        tex={String.raw`\varepsilon < \varepsilon_{\max} = \frac{1}{5 + k^2}, \qquad k = \tfrac{3\pi}{2}\,\tau`}
        reads={m("hollow")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\varepsilon_{\max}`, meaning: s("epsmax") },
          { tex: "k", meaning: s("k"), unit: "rad" },
          { tex: String.raw`\tau`, meaning: s("tau") },
        ]}
      />
      <p>{m("hollow_numbers")}</p>
    </>
  );
}

export function GombocModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.gomboc.model.${key}`);
  return (
    <>
      <PlaneEquations />
      <SolidEquations />
      <p>{m("real")}</p>
      <p>
        {m("others")} <TextLink href={exhibitEntry("tippe").path}>{t("experiments.exhibits.tippe.title")}</TextLink>
      </p>
    </>
  );
}

export function GombocComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.gomboc.computed.${key}`);
  const s = (key: string) => t(`experiments.gomboc.symbols.${key}`);
  return (
    <>
      <p>{c("rests")}</p>
      <Equation
        tex={String.raw`\dot{\mathbf{n}} = -v\,\frac{\nabla h}{\sqrt{|\nabla h|^2 + (q\,\Delta h)^2}}`}
        reads={c("rolling")}
        symbols={[
          { tex: String.raw`\mathbf{n}`, meaning: s("n") },
          { tex: "h", meaning: s("h") },
          { tex: String.raw`\nabla h`, meaning: s("grad") },
          { tex: String.raw`\Delta h`, meaning: s("drop") },
          { tex: "v", meaning: s("v"), unit: "rad/s" },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GombocTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.gomboc.sweet.${key}`);
  return (
    <>
      <p>{w("plane")}</p>
      <p>{w("space")}</p>
      <figure className="mx-auto w-full max-w-3xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.gomboc.trick.caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
    </>
  );
}

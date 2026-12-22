/**
 * The text below the echo that chirps' play: `StairsModel`, `StairsComputed`, `StairsTrick`.
 *
 * Apart from `stairs-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `stairs-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./stairs-views";
import { figures, type Stairs } from "./simulate/stairs";

/** The way to a step, its echo and the tone of two of them. */
function EchoEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stairs.model.${key}`);
  const s = (key: string) => t(`experiments.stairs.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`r_k = \sqrt{(x + k\,T)^2 + (k\,H - y)^2}, \qquad k = 0, 1, \ldots, N - 1`}
        reads={m("path")}
        symbols={[
          { tex: "r_k", meaning: s("r"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "k", meaning: s("k") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <Equation
        tex={String.raw`t_k = \frac{2\,r_k}{c}, \qquad c = 343\ \text{m/s}`}
        reads={m("arrival")}
        symbols={[
          { tex: "t_k", meaning: s("t"), unit: "s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`f_k = \frac{1}{t_{k+1} - t_k}, \qquad f_{m,k} = m\,f_k`}
        reads={m("pitch")}
        symbols={[
          { tex: "f_k", meaning: s("f"), unit: "Hz" },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** Why the tone falls: the step laid on the line of sight, and its two ends. */
function FarEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stairs.model.${key}`);
  const s = (key: string) => t(`experiments.stairs.symbols.${key}`);
  return (
    <>
      <p>{m("far_intro")}</p>
      <Equation
        tex={String.raw`t_{k+1} - t_k \approx \frac{2\,(T\cos\theta + H\sin\theta)}{c}, \qquad f \approx \frac{c}{2\,(T\cos\theta + H\sin\theta)}`}
        reads={m("far")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "f", meaning: s("f_far"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`f(0) = \frac{c}{2T}, \qquad f(\varphi) = \frac{c}{2\sqrt{T^2 + H^2}}, \qquad \varphi = \arctan\frac{H}{T}`}
        reads={m("limits")}
        symbols={[{ tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" }]}
      />
      <p>{m("limits_numbers")}</p>
      <p>{m("harmonics")}</p>
    </>
  );
}

export function StairsModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.stairs.model.intro")}</p>
      <EchoEquations />
      <FarEquations />
    </>
  );
}

export function StairsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.stairs.computed.${key}`);
  const s = (key: string) => t(`experiments.stairs.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`s(t) = \delta(t) + a \sum_{k=0}^{N-1} \delta(t - t_k)`}
        reads={c("sum")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "a", meaning: s("a") },
          { tex: "t", meaning: s("t_now"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StairsTrick({ stairs }: { stairs: Stairs | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.stairs.sweet.trick")}</p>
      <p>{t("experiments.stairs.sweet.numbers")}</p>
      {stairs && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView stairs={stairs} shown={figures(stairs)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.stairs.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}

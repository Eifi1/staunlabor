/**
 * The text below the cube-through-the-cube play: `RupertModel`,
 * `RupertComputed`, `RupertTrick`.
 *
 * Apart from `rupert-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `rupert-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { MapView, folded } from "./rupert-views";
import { DEG, cubeMap, nieuwland, wallis, type Passage } from "./simulate/rupert";

/** The trick's map: a cell every 3°, from 0° to 90° both ways. */
const MAP_STEPS = 31;

export function RupertModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.rupert.model.${key}`);
  const s = (key: string) => t(`experiments.rupert.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`X = \begin{pmatrix}\cos\theta\sin\varphi\\ \sin\theta\sin\varphi\\ \cos\varphi\end{pmatrix}, \qquad M = \begin{pmatrix}-\sin\theta & \cos\theta & 0\\ -\cos\theta\cos\varphi & -\sin\theta\cos\varphi & \sin\varphi\end{pmatrix}`}
        reads={m("view")}
        symbols={[
          { tex: "X", meaning: s("X") },
          { tex: "M", meaning: s("M") },
          { tex: String.raw`\theta, \varphi`, meaning: s("angles"), unit: "°" },
        ]}
      />
      <p>{m("fit_intro")}</p>
      <Equation
        tex={String.raw`\mu(\alpha) = \min_k \frac{h_k - \mathbf{n}_k\cdot\mathbf{t}}{\max_j \mathbf{n}_k\cdot R_\alpha\,\mathbf{w}_j}`}
        reads={m("fit")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\mathbf{n}_k, h_k`, meaning: s("nh") },
          { tex: String.raw`\mathbf{w}_j`, meaning: s("w") },
          { tex: String.raw`\mathbf{t}`, meaning: s("t") },
        ]}
      />
      <Equation
        tex={String.raw`\nu = \sup\bigl\{\mu : T_{\mathbf t}\,R_\alpha\,M(\theta', \varphi')(\mu P) \subset M(\theta, \varphi)(P)^\circ\bigr\} > 1`}
        reads={m("rupert")}
        symbols={[
          { tex: String.raw`\nu`, meaning: s("nu") },
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\theta', \varphi'`, meaning: s("copy_angles"), unit: "°" },
          { tex: String.raw`(\ldots)^\circ`, meaning: s("interior") },
        ]}
      />
      <p>{m("wallis_intro")}</p>
      <Equation
        tex={String.raw`a = \sqrt{\tfrac23}\;k \approx 0.816\,k, \qquad s_W = \bigl(\sqrt6 - \sqrt2\bigr)\,k \approx 1.0353\,k`}
        reads={m("wallis")}
        symbols={[
          { tex: "a", meaning: s("a") },
          { tex: "s_W", meaning: s("sW") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`s_N = \sqrt{\bigl(\tfrac34 k\bigr)^2 + \bigl(\tfrac34 k\bigr)^2} = \frac{3\sqrt2}{4}\,k \approx 1.0607\,k, \qquad X_N = \tfrac13\,(2, 2, 1)`}
        reads={m("nieuwland")}
        symbols={[
          { tex: "s_N", meaning: s("sN") },
          { tex: "X_N", meaning: s("XN") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("solids")}</p>
    </>
  );
}

export function RupertComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rupert.computed.${key}`);
  const s = (key: string) => t(`experiments.rupert.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`h_a\,(A_b\cos\alpha + B_b\sin\alpha) = h_b\,(A_a\cos\alpha + B_a\sin\alpha) \;\Rightarrow\; \alpha = \operatorname{atan2}(P, -Q),\ \alpha + 180^\circ`}
        reads={c("turn")}
        symbols={[
          { tex: "A, B", meaning: s("AB") },
          { tex: "P, Q", meaning: s("PQ") },
          { tex: "h_a, h_b", meaning: s("hab") },
        ]}
      />
      <p>{c("cost")}</p>
      <Equation
        tex={String.raw`G = E(\theta, \varphi)^{\mathsf T}\,\tilde R_\alpha\,E(\theta', \varphi'), \qquad G\,\mathbf{v} = \mathbf{v}, \qquad \operatorname{tr} G = 1 + 2\cos\omega`}
        reads={c("space")}
        symbols={[
          { tex: "G", meaning: s("G") },
          { tex: "E", meaning: s("E") },
          { tex: String.raw`\tilde R_\alpha`, meaning: s("Rt") },
          { tex: String.raw`\mathbf{v}`, meaning: s("v") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** Where Nieuwland's three tunnels and Wallis's diagonal lie on the map. */
function marksOf(t: (key: string) => string) {
  const nieuwlands = [
    folded(nieuwland()),
    [Math.atan2(1, 2) * DEG, Math.acos(2 / 3) * DEG],
    [Math.atan2(2, 1) * DEG, Math.acos(2 / 3) * DEG],
  ] as [number, number][];
  return [
    { at: folded(wallis()), label: t("experiments.rupert.map.wallis") },
    ...nieuwlands.map((at, k) => ({ at, label: k === 0 ? t("experiments.rupert.map.nieuwland") : `N${k + 1}` })),
  ];
}

export function RupertTrick({ passage }: { passage: Passage }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const cells = useMemo(() => cubeMap(MAP_STEPS), []);
  const inside = cells.slice(1, -1).flatMap((row) => row.slice(1, -1));
  return (
    <>
      <p>{t("experiments.rupert.sweet.trick")}</p>
      <p>{t("experiments.rupert.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <MapView cells={cells} marks={marksOf(t)} here={folded(passage)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.rupert.trick.caption", {
            least: formatNumber(Math.min(...inside), 4, locale),
            most: formatNumber(Math.max(...inside), 4, locale),
          })}
        </figcaption>
      </figure>
    </>
  );
}

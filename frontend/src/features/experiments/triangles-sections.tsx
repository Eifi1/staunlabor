/**
 * The text below the triangles' play: `TrianglesModel`, `TrianglesComputed`, `TrianglesTrick`.
 *
 * Apart from `triangles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `triangles-views.tsx`
 * the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { NAMES, TRIANGLES, shapes, spreadDeg, type Name } from "./simulate/triangles";
import { MapView, type Marked } from "./triangles-views";

/** A triangle's angles at A, B and C, degrees, by the law of cosines. */
function anglesOf(name: Name): [number, number, number] {
  const [a, b, c] = TRIANGLES[name];
  const at = (x: number, y: number, z: number) => (Math.acos((y * y + z * z - x * x) / (2 * y * z)) * 180) / Math.PI;
  return [at(a, b, c), at(b, c, a), at(c, a, b)];
}

export function TrianglesModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.triangles.model.${key}`);
  const s = (key: string) => t(`experiments.triangles.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`(x', y') = \frac{H}{z}\,(x, y)`}
        reads={m("shadow")}
        symbols={[
          { tex: "x', y'", meaning: s("xy_wall"), unit: "m" },
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <p>{m("lines")}</p>
      <Equation
        tex={String.raw`(A, B; M, Q) = \frac{\overline{AM}\cdot\overline{BQ}}{\overline{BM}\cdot\overline{AQ}} = \frac{\tfrac12\cdot(-\tfrac34)}{(-\tfrac12)\cdot\tfrac14} = 3`}
        reads={m("cross")}
        symbols={[
          { tex: "A, B", meaning: s("AB") },
          { tex: "M, Q", meaning: s("MQ") },
          { tex: String.raw`\overline{AM}, \ldots`, meaning: s("signed"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`t' = \frac{z_B}{z_A + z_B}`}
        reads={m("midpoint")}
        symbols={[
          { tex: "t'", meaning: s("t") },
          { tex: "z_A, z_B", meaning: s("zAB"), unit: "m" },
        ]}
      />
      <p>{m("pose_intro")}</p>
      <Equation
        tex={String.raw`s_2^2 + s_3^2 - 2 s_2 s_3\cos\alpha = a^2, \qquad s_1^2 + s_3^2 - 2 s_1 s_3\cos\beta = b^2, \qquad s_1^2 + s_2^2 - 2 s_1 s_2\cos\gamma = c^2`}
        reads={m("pose")}
        symbols={[
          { tex: "s_1, s_2, s_3", meaning: s("s"), unit: "m" },
          { tex: "a, b, c", meaning: s("abc"), unit: "m" },
          { tex: String.raw`\alpha, \beta, \gamma`, meaning: s("angles"), unit: "°" },
        ]}
      />
      <p>{m("grunert")}</p>
      <Equation
        tex={String.raw`\cos\theta = \frac{H^2 - R^2/2}{H^2 + R^2}, \qquad R = \frac{s}{\sqrt3}`}
        reads={m("spread")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "s", meaning: s("side"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function TrianglesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.triangles.computed.${key}`);
  const s = (key: string) => t(`experiments.triangles.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`s_1 = \frac{c\,\sin(\varphi + \gamma)}{\sin\gamma}, \quad s_2 = \frac{c\,\sin\varphi}{\sin\gamma}, \quad s_3 = s_1\cos\beta \pm \sqrt{b^2 - s_1^2\sin^2\beta}, \quad r(\varphi) = s_2^2 + s_3^2 - 2 s_2 s_3\cos\alpha - a^2`}
        reads={c("walk")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`r`, meaning: s("r"), unit: "m²" },
        ]}
      />
      <p>{c("fit_intro")}</p>
      <Equation
        tex={String.raw`\vartheta = \operatorname{atan2}\Bigl(\sum_i \mathbf{x}_i \times \mathbf{y}_i,\ \sum_i \mathbf{x}_i\cdot\mathbf{y}_i\Bigr), \qquad E = \sum_i |\mathbf{x}_i|^2 + \sum_i |\mathbf{y}_i|^2 - 2\,\Bigl|\Bigl(\sum_i \mathbf{x}_i\cdot\mathbf{y}_i,\ \sum_i \mathbf{x}_i \times \mathbf{y}_i\Bigr)\Bigr|`}
        reads={c("fit")}
        symbols={[
          { tex: String.raw`\mathbf{x}_i`, meaning: s("x_held"), unit: "m" },
          { tex: String.raw`\mathbf{y}_i`, meaning: s("y_cut"), unit: "m" },
          { tex: String.raw`\vartheta`, meaning: s("vartheta"), unit: "°" },
          { tex: "E", meaning: s("E"), unit: "m²" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function TrianglesTrick({ lampM, triangle }: { lampM: number; triangle: Name }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const map = useMemo(() => shapes(lampM), [lampM]);
  const theta = spreadDeg(lampM);
  const possible = map.filter((shape) => shape.count > 0).length;
  const marked: Marked[] = NAMES.map((name) => ({
    angles: anglesOf(name),
    label: t(`experiments.triangles.play.triangles.${name}`),
    current: name === triangle,
  }));
  return (
    <>
      <p>{t("experiments.triangles.sweet.trick")}</p>
      <p>{t("experiments.triangles.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <MapView shapes={map} spreadDeg={theta} marked={marked} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.triangles.trick.caption", {
            lamp: formatNumber(lampM, 2, locale),
            theta: formatNumber(theta, 1, locale),
            possible: String(possible),
            all: String(map.length),
          })}
        </figcaption>
      </figure>
    </>
  );
}

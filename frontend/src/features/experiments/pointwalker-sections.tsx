/**
 * The text below the play of eleven dots, one person: `PointwalkerModel`, `PointwalkerComputed`, `PointwalkerTrick`.
 *
 * Apart from `pointwalker-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `pointwalker-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LoopsView } from "./pointwalker-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.pointwalker.${part}.${key}`);
}

export function PointwalkerModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("johansson")}</p>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\theta = 10^\circ + 20^\circ \cos(2\pi p)`}
        reads={m("hip")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \kappa ={} & 21^\circ + 25^\circ \cos\varphi \\ & {} + 14^\circ \cos 2\varphi \\ \varphi ={} & 2\pi\,(p - 0.72) \end{aligned}`}
        reads={m("knee")}
        symbols={[
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{m("moving")}</p>
      <Equation
        tex={String.raw`\begin{gathered} d = \sqrt{(x_1 - x_2)^2 + (y_1 - y_2)^2} \\ d_\mathrm{max} - d_\mathrm{min} \le 0.002 \end{gathered}`}
        reads={m("pair")}
        symbols={[
          { tex: "d", meaning: s("d") },
          { tex: String.raw`x_1, y_1`, meaning: s("first") },
          { tex: String.raw`x_2, y_2`, meaning: s("second") },
          { tex: String.raw`d_\mathrm{max}, d_\mathrm{min}`, meaning: s("d_ends") },
        ]}
      />
      <p>{m("count")}</p>
      <p>{m("no_eye")}</p>
      <p>
        {m("triangle_link")}{" "}
        <TextLink href={exhibitEntry("illusorytriangle").path}>
          {t("experiments.exhibits.illusorytriangle.title")}
        </TextLink>
      </p>
    </>
  );
}

export function PointwalkerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x_\mathrm{K} &= x_\mathrm{H} + \ell_1 \sin\theta \\ y_\mathrm{K} &= y_\mathrm{H} - \ell_1 \cos\theta \\ x_\mathrm{A} &= x_\mathrm{K} + \ell_2 \sin(\theta - \kappa) \\ y_\mathrm{A} &= y_\mathrm{K} - \ell_2 \cos(\theta - \kappa) \end{aligned}`}
        reads={c("limb")}
        symbols={[
          { tex: String.raw`x_\mathrm{H}, y_\mathrm{H}`, meaning: s("hips") },
          { tex: String.raw`x_\mathrm{K}, y_\mathrm{K}`, meaning: s("knee") },
          { tex: String.raw`x_\mathrm{A}, y_\mathrm{A}`, meaning: s("ankle") },
          { tex: String.raw`\ell_1, \ell_2`, meaning: s("lengths") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \sigma &= 4.5^\circ + 12.2^\circ \cos(2\pi p) \\ \varepsilon &= 13.4^\circ + 14^\circ \cos(2\pi p) \end{aligned}`}
        reads={c("arm")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "°" },
          { tex: "p", meaning: s("p_opposite") },
        ]}
      />
      <Equation
        tex={String.raw`y_\mathrm{H} = 0.532 - 0.014 \cos(4\pi p)`}
        reads={c("hips")}
        symbols={[
          { tex: String.raw`y_\mathrm{H}`, meaning: s("hips_up") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{c("lengths")}</p>
      <p>{c("scattered")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PointwalkerTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("bones")}</p>
      <Equation
        tex={String.raw`y' = 1 - y \quad\Rightarrow\quad d' = d`}
        reads={w("mirror")}
        symbols={[
          { tex: "y, y'", meaning: s("y_both") },
          { tex: "d, d'", meaning: s("d_both") },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LoopsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.pointwalker.loops.caption")}
        </figcaption>
      </figure>
      <p>{w("harder")}</p>
      <p>{w("feet")}</p>
    </>
  );
}

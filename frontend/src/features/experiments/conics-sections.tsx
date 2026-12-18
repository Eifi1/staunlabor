/**
 * The text below the conic sections' play: `ConicsModel`, `ConicsComputed`, `ConicsTrick`.
 *
 * Apart from `conics-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `conics-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { TrickView } from "./conics-views";
import type { Setup } from "./simulate/conics";

export function ConicsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.conics.model.${key}`);
  const s = (key: string) => t(`experiments.conics.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`s = \frac{D\sin\beta}{\sin\beta\cos\alpha - \cos\beta\sin\alpha\cos\varphi}, \qquad u = s\,(\sin\alpha\sin\beta\cos\varphi + \cos\alpha\cos\beta) - D\cos\beta, \qquad v = s\,\sin\alpha\sin\varphi`}
        reads={m("beam")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "u", meaning: s("u"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m" },
        ]}
      />
      <p>{m("quarter")}</p>
      <p>{m("vertex_intro")}</p>
      <Equation
        tex={String.raw`y^2 = (\varepsilon^2 - 1)\,x'^2 + 2p\,x', \qquad \varepsilon = \frac{\cos\beta}{\cos\alpha}, \qquad p = s_z\tan\alpha, \qquad s_z = D\sin\beta`}
        reads={m("vertex")}
        symbols={[
          { tex: "x'", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "s_z", meaning: s("sz"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`u_1 = -\frac{D\sin\alpha}{\sin(\alpha + \beta)}, \qquad u_2 = \frac{D\sin\alpha}{\sin(\beta - \alpha)}`}
        reads={m("vertices")}
        symbols={[
          { tex: "u_1", meaning: s("u1"), unit: "m" },
          { tex: "u_2", meaning: s("u2"), unit: "m" },
        ]}
      />
      <p>{m("kinds")}</p>
      <p>{m("dandelin_intro")}</p>
      <Equation
        tex={String.raw`z_{1,2} = \frac{D\sin\beta}{\sin\beta \pm \sin\alpha}, \qquad r_i = |z_i|\sin\alpha, \qquad u_{F,i} = (z_i - D)\cos\beta, \qquad u_{l,i} = \frac{z_i\cos^2\alpha - D}{\cos\beta}`}
        reads={m("dandelin")}
        symbols={[
          { tex: "z_i", meaning: s("z"), unit: "m" },
          { tex: "r_i", meaning: s("r"), unit: "m" },
          { tex: "u_{F,i}", meaning: s("uF"), unit: "m" },
          { tex: "u_{l,i}", meaning: s("ul"), unit: "m" },
        ]}
      />
      <p>{m("spheres")}</p>
      <Equation
        tex={String.raw`|PF_1| + |PF_2| = |z_2 - z_1|\cos\alpha = 2a, \qquad \bigl|\,|PF_1| - |PF_2|\,\bigr| = 2a, \qquad |PF_1| = \varepsilon\,|Pl_1|`}
        reads={m("focal")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "F_1, F_2", meaning: s("F") },
          { tex: "l_1", meaning: s("l") },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("focal_numbers")}</p>
    </>
  );
}

export function ConicsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.conics.computed.${key}`);
  const s = (key: string) => t(`experiments.conics.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("eigen_intro")}</p>
      <Equation
        tex={String.raw`\lambda_1\,x'^2 + \lambda_2\,y^2 = 2\,\lambda_2\,p\,x', \qquad \lambda_1 = \cos^2\alpha - \cos^2\beta, \quad \lambda_2 = \cos^2\alpha, \qquad \varepsilon^2 = 1 - \frac{\lambda_1}{\lambda_2}`}
        reads={c("eigen")}
        symbols={[
          { tex: String.raw`\lambda_1, \lambda_2`, meaning: s("lambda") },
          { tex: "x', y", meaning: s("xy"), unit: "m" },
        ]}
      />
      <p>{c("eigen_numbers")}</p>
      <Equation
        tex={String.raw`\tan\alpha\,\cos\varphi < \tan\beta, \qquad q = 1 - \frac{1}{\pi}\arccos\frac{\tan\beta}{\tan\alpha}`}
        reads={c("share")}
        symbols={[{ tex: "q", meaning: s("q") }]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function ConicsTrick({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const alpha = setup.half_angle_deg;
  return (
    <>
      <p>{t("experiments.conics.sweet.trick")}</p>
      <p>{t("experiments.conics.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView setup={setup} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.conics.trick.caption", {
            alpha: formatNumber(alpha, Number.isInteger(alpha) ? 0 : 1, locale),
          })}
        </figcaption>
      </figure>
    </>
  );
}

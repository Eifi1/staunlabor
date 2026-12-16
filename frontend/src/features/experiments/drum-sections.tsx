/**
 * The text below the drum exhibit's play: `DrumModel`, `DrumComputed`, `DrumTrick`.
 *
 * Apart from `drum-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `drum-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./drum-views";
import { ladder } from "./simulate/drum";

export function DrumModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.drum.model.${key}`);
  const s = (key: string) => t(`experiments.drum.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{\partial^2 u}{\partial t^2} = c^2\,\nabla^2 u, \qquad u(a, \varphi, t) = 0, \qquad c = \sqrt{\frac{T}{\sigma}}`}
        reads={m("wave")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "T", meaning: s("T"), unit: "N/m" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "kg/m²" },
        ]}
      />
      <p>{m("modes_intro")}</p>
      <Equation
        tex={String.raw`u_{mn} = J_m\!\left(j_{mn}\,\frac{r}{a}\right)\cos(m\varphi)\,\cos(2\pi f_{mn} t), \qquad f_{mn} = \frac{j_{mn}\,c}{2\pi a}`}
        reads={m("modes")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "n", meaning: s("n") },
          { tex: "J_m", meaning: s("Jm") },
          { tex: "j_{mn}", meaning: s("jmn") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "f_{mn}", meaning: s("fmn"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`J_m(x) = \sum_{k=0}^{\infty} \frac{(-1)^k}{k!\,(k+m)!}\left(\frac{x}{2}\right)^{2k+m}`}
        reads={m("bessel")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("zeros")}</p>
      <p>{m("rings")}</p>
      <p>{m("lamp")}</p>
      <Equation
        tex={String.raw`f' = \left|\,f - n_s\,f_s\right|, \qquad n_s = \operatorname{round}\frac{f}{f_s}`}
        reads={m("strobe")}
        symbols={[
          { tex: "f'", meaning: s("fseen"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_s", meaning: s("fs"), unit: "Hz" },
          { tex: "n_s", meaning: s("ns") },
        ]}
      />
      <p>{m("strike_intro")}</p>
      <Equation
        tex={String.raw`b_{mn} = \frac{J_m(j_{mn}\,\rho_0)}{N_{mn}\,j_{mn}}, \qquad N_{mn} = \varepsilon_m\,J_{m+1}(j_{mn})^2, \qquad \varepsilon_0 = \pi,\ \varepsilon_{m \ge 1} = \frac{\pi}{2}`}
        reads={m("strike")}
        symbols={[
          { tex: "b_{mn}", meaning: s("bmn") },
          { tex: String.raw`\rho_0`, meaning: s("rho0") },
          { tex: "N_{mn}", meaning: s("Nmn") },
          { tex: String.raw`\varepsilon_m`, meaning: s("eps") },
        ]}
      />
    </>
  );
}

export function DrumComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.drum.computed.${key}`);
  const s = (key: string) => t(`experiments.drum.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`-\nabla^2 \phi_{mn} = k_{mn}^2\,\phi_{mn}, \quad \phi_{mn}(a) = 0 \ \Rightarrow\ k_{mn} = \frac{j_{mn}}{a}, \qquad \ddot q_{mn} + \omega_{mn}^2\,q_{mn} = 0, \quad \omega_{mn} = c\,k_{mn}`}
        reads={c("eigen")}
        symbols={[
          { tex: String.raw`\phi_{mn}`, meaning: s("shape") },
          { tex: "k_{mn}", meaning: s("kmn"), unit: "1/m" },
          { tex: "q_{mn}", meaning: s("q"), unit: "m" },
          { tex: String.raw`\omega_{mn}`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <p>{c("series")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DrumTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.drum.sweet.trick")}</p>
      <p>{t("experiments.drum.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView ladder={ladder()} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.drum.trick.caption")}</figcaption>
      </figure>
    </>
  );
}

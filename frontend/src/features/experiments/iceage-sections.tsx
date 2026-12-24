/**
 * The text below the play of the beat of the ice ages: `IceageModel`,
 * `IceageComputed`, `IceageTrick`.
 *
 * Apart from `iceage-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `iceage-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BeatsChart } from "./iceage-views";

export function IceageModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.iceage.model.${key}`);
  const s = (key: string) => t(`experiments.iceage.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`Q = \frac{S}{\pi}\left(\frac{R_0}{R}\right)^{2}\left(H\sin\varphi\sin\varepsilon + \cos\varphi\cos\varepsilon\sin H\right), \qquad \cos H = -\tan\varphi\tan\varepsilon`}
        reads={m("light")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "W/m²" },
          { tex: "S", meaning: s("S"), unit: "W/m²" },
          { tex: "R_0/R", meaning: s("near") },
          { tex: "H", meaning: s("H"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{R_0}{R} = \frac{1 + e\sin\varpi}{1 - e^2}`}
        reads={m("nearness")}
        symbols={[
          { tex: "R_0/R", meaning: s("near") },
          { tex: "e", meaning: s("e") },
          { tex: String.raw`\varpi`, meaning: s("varpi"), unit: "°" },
        ]}
      />
      <p>{m("alone")}</p>
      <Equation
        tex={String.raw`\frac{W}{W_{\circ}} = \frac{1}{\sqrt{1 - e^2}}`}
        reads={m("year")}
        symbols={[
          { tex: String.raw`W/W_{\circ}`, meaning: s("ratio") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("hundred")}</p>
      <p>{m("lag")}</p>
      <p>{m("open")}</p>
      <p>{m("warming")}</p>
      <p>
        {m("link_seasons")}{" "}
        <TextLink href={exhibitEntry("seasons").path}>{t("experiments.exhibits.seasons.title")}</TextLink>
      </p>
      <p>
        {m("link_precession")}{" "}
        <TextLink href={exhibitEntry("precession").path}>{t("experiments.exhibits.precession.title")}</TextLink>
      </p>
    </>
  );
}

/** The three sums of swings the axis and the path are written as. */
function PathEquations() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.iceage.computed.${key}`);
  const s = (key: string) => t(`experiments.iceage.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\varepsilon = \varepsilon^{*} + \sum_{i=1}^{10} A_i\cos(f_i t + \delta_i)`}
        reads={c("tilt")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
          { tex: String.raw`\varepsilon^{*}`, meaning: s("eps_mid"), unit: "°" },
          { tex: "A_i", meaning: s("A"), unit: "″" },
          { tex: "f_i", meaning: s("f"), unit: "″/a" },
          { tex: "t", meaning: s("t"), unit: "a" },
          { tex: String.raw`\delta_i`, meaning: s("delta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`e\cos\pi = \sum_{i=1}^{19} M_i\cos(g_i t + \beta_i), \qquad e\sin\pi = \sum_{i=1}^{19} M_i\sin(g_i t + \beta_i)`}
        reads={c("shape")}
        symbols={[
          { tex: "e", meaning: s("e") },
          { tex: String.raw`\pi`, meaning: s("pi"), unit: "°" },
          { tex: "M_i", meaning: s("M") },
          { tex: String.raw`g_i, \beta_i`, meaning: s("g"), unit: "″/a, °" },
          { tex: "t", meaning: s("t"), unit: "a" },
        ]}
      />
      <Equation
        tex={String.raw`\varpi = \pi + \psi + 180^\circ`}
        reads={c("turn")}
        symbols={[
          { tex: String.raw`\varpi`, meaning: s("varpi"), unit: "°" },
          { tex: String.raw`\pi`, meaning: s("pi"), unit: "°" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
        ]}
      />
    </>
  );
}

export function IceageComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.iceage.computed.${key}`);
  const s = (key: string) => t(`experiments.iceage.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <PathEquations />
      <Equation
        tex={String.raw`B(T) = \frac{4}{N}\left|\sum_{k} w_k\,(x_k - \bar{x})\,\mathrm{e}^{-2\pi\mathrm{i}\,t_k/T}\right|`}
        reads={c("beat")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "W/m², ‰" },
          { tex: "T", meaning: s("T"), unit: "a" },
          { tex: String.raw`x_k, \bar{x}`, meaning: s("x"), unit: "W/m², ‰" },
          { tex: "w_k", meaning: s("w") },
          { tex: "t_k", meaning: s("t"), unit: "a" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{c("holds")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function IceageTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.iceage.sweet.trick")}</p>
      <p>{t("experiments.iceage.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BeatsChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.iceage.trick.caption")}</figcaption>
      </figure>
    </>
  );
}

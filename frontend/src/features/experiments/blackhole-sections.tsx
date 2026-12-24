/**
 * The text below the play of the black hole: `BlackholeModel`,
 * `BlackholeComputed`, `BlackholeTrick`.
 *
 * Apart from `blackhole-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `blackhole-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SightView, TurnChart } from "./blackhole-views";
import { exhibitEntry } from "./exhibits";

export function BlackholeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.blackhole.model.${key}`);
  const s = (key: string) => t(`experiments.blackhole.symbols.${key}`);
  const radius = { tex: String.raw`r_\text{s}`, meaning: s("rs"), unit: "m" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`r_\text{s} = \frac{2\,G M}{c^2}`}
        reads={m("horizon")}
        symbols={[radius, { tex: "GM", meaning: s("GM"), unit: "m³/s²" }, { tex: "c", meaning: s("c"), unit: "m/s" }]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm d^2 u}{\mathrm d\varphi^2} = \frac{3}{2}\,u^2 - u, \qquad u = \frac{r_\text{s}}{r}`}
        reads={m("path")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          radius,
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`r = \frac{3}{2}\,r_\text{s}, \qquad a_\text{c} = \frac{\sqrt{27}}{2}\,r_\text{s} = 2.598\,r_\text{s}`}
        reads={m("edge")}
        symbols={[
          { tex: "r", meaning: s("r_circle"), unit: "m" },
          { tex: String.raw`a_\text{c}`, meaning: s("ac"), unit: "m" },
          radius,
        ]}
      />
      <p>{m("unstable")}</p>
      <Equation
        tex={String.raw`\theta = \frac{2\,a_\text{c}}{D} = \frac{\sqrt{27}\;r_\text{s}}{D}`}
        reads={m("angle")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`a_\text{c}`, meaning: s("ac"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          radius,
        ]}
      />
      <p>{m("sgra")}</p>
      <p>{m("m87")}</p>
      <p>{m("history")}</p>
      <p>
        {m("lensing")}{" "}
        <TextLink href={exhibitEntry("lensing").path}>{t("experiments.exhibits.lensing.title")}</TextLink>
      </p>
    </>
  );
}

export function BlackholeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.blackhole.computed.${key}`);
  const s = (key: string) => t(`experiments.blackhole.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u(0) = 0, \qquad u'(0) = \frac{r_\text{s}}{a}, \\[0.4em] \alpha = \varphi_\text{end} - \pi \end{gathered}`}
        reads={c("equation")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "u'", meaning: s("du"), unit: "1/rad" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`r_\text{s}`, meaning: s("rs"), unit: "m" },
          { tex: String.raw`\varphi_\text{end}`, meaning: s("phi_end"), unit: "rad" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BlackholeTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.blackhole.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SightView />
        <figcaption className="text-center text-caption text-muted">{w("caption_sights")}</figcaption>
      </figure>
      <p>{w("round")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TurnChart />
        <figcaption className="text-center text-caption text-muted">{w("caption_chart")}</figcaption>
      </figure>
    </>
  );
}

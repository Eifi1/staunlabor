/**
 * The text below the play of the page on turning in the head: `MentalrotationModel`, `MentalrotationComputed`,
 * `MentalrotationTrick`. The page holds the state and the play, `mentalrotation-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { MeasuredChart } from "./mentalrotation-views";

export function MentalrotationModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mentalrotation.model.${key}`);
  const s = (key: string) => t(`experiments.mentalrotation.symbols.${key}`);
  return (
    <>
      <p>{m("measured")}</p>
      <Equation
        tex={String.raw`t = t_0 + \frac{\theta}{\omega}`}
        reads={m("time")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "t_0", meaning: s("t0"), unit: "s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°/s" },
        ]}
      />
      <p>{m("people")}</p>
      <Equation
        tex={String.raw`\det R = +1, \qquad \det S = -1`}
        reads={m("mirror")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "S", meaning: s("S") },
          { tex: String.raw`\det`, meaning: s("det") },
        ]}
      />
      <p>{m("ends")}</p>
      <p>{m("open")}</p>
      <p>
        {m("to_neckercube")}{" "}
        <TextLink href={exhibitEntry("neckercube").path}>{t("experiments.exhibits.neckercube.title")}</TextLink>
      </p>
    </>
  );
}

export function MentalrotationComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mentalrotation.computed.${key}`);
  const s = (key: string) => t(`experiments.mentalrotation.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x' &= x\cos\alpha + z\sin\alpha \\ z' &= z\cos\alpha - x\sin\alpha \\ y' &= y\cos 25^\circ - z'\sin 25^\circ \end{aligned}`}
        reads={c("drawing")}
        symbols={[
          { tex: "x,\\ y,\\ z", meaning: s("xyz") },
          { tex: "x',\\ y'", meaning: s("sheet") },
          { tex: "z'", meaning: s("depth") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{c("fits")}</p>
      <Equation
        tex={String.raw`\begin{aligned} b &= \frac{\sum(\theta_i - \bar\theta)(t_i - \bar t)}{\sum(\theta_i - \bar\theta)^2} \\ \omega &= \frac{1}{b} \end{aligned}`}
        reads={c("line")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "s/°" },
          { tex: String.raw`\theta_i,\ t_i`, meaning: s("answers"), unit: "°, s" },
          { tex: String.raw`\bar\theta,\ \bar t`, meaning: s("means"), unit: "°, s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°/s" },
        ]}
      />
      <Equation
        tex={String.raw`s_b = \sqrt{\frac{\sum(t_i - a - b\,\theta_i)^2}{(n - 2)\sum(\theta_i - \bar\theta)^2}}`}
        reads={c("error")}
        symbols={[
          { tex: "s_b", meaning: s("sb"), unit: "s/°" },
          { tex: "a", meaning: s("a"), unit: "s" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function MentalrotationTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.mentalrotation.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("space")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("answer")}</p>
    </>
  );
}

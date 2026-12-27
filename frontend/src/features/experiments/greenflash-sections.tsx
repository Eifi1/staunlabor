/**
 * The text below the play of the green flash: `GreenflashModel`, `GreenflashComputed`, `GreenflashTrick`.
 *
 * Apart from `greenflash-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `greenflash-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ImagesView } from "./greenflash-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.greenflash.${part}.${key}`);
}

export function GreenflashModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`R_\lambda = -\int \frac{1}{n_\lambda}\,\frac{\mathrm{d}n_\lambda}{\mathrm{d}z}\,\cos\theta\,\mathrm{d}s`}
        reads={m("bent")}
        symbols={[
          { tex: String.raw`R_\lambda`, meaning: s("R"), unit: "rad" },
          { tex: String.raw`n_\lambda`, meaning: s("n") },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <p>{m("apart")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta t &\approx \frac{\Delta R}{\omega\,\sin\beta} \\ \sin\beta &= \sqrt{\cos^2\varphi - \sin^2\delta} \end{aligned}`}
        reads={m("time")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: String.raw`\Delta R`, meaning: s("dR"), unit: "″" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "″/s" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("mirage")}</p>
      <Equation
        tex={String.raw`h_\lambda(a) = a - R_\lambda(a)`}
        reads={m("image")}
        symbols={[
          { tex: String.raw`h_\lambda`, meaning: s("h"), unit: "′" },
          { tex: "a", meaning: s("a"), unit: "′" },
        ]}
      />
      <p>{m("stretch")}</p>
      <p>{m("colours")}</p>
      <p>{m("real")}</p>
      <p>
        {m("sky_link")} <TextLink href={exhibitEntry("sky").path}>{t("experiments.exhibits.sky.title")}</TextLink>
      </p>
      <p>
        {m("twinkle_link")}{" "}
        <TextLink href={exhibitEntry("twinkle").path}>{t("experiments.exhibits.twinkle.title")}</TextLink>
      </p>
    </>
  );
}

export function GreenflashComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("ray")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}z}{\mathrm{d}s} &= \sin\theta \\ \frac{\mathrm{d}\theta}{\mathrm{d}s} &= \cos\theta\left(\frac{1}{r + z} + \frac{1}{n}\,\frac{\mathrm{d}n}{\mathrm{d}z}\right) \end{aligned}`}
        reads={c("steps")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`T(z) = T_0 - L\,z + \Delta T\,\mathrm{e}^{-z/d}`}
        reads={c("air")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
          { tex: "L", meaning: s("L"), unit: "K/m" },
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{c("young")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GreenflashTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("thin")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ImagesView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.greenflash.images.caption")}
        </figcaption>
      </figure>
      <p>{w("mirage")}</p>
    </>
  );
}

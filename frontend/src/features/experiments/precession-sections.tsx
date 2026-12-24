/**
 * The text below the play of the pole star that will not stay:
 * `PrecessionModel`, `PrecessionComputed`, `PrecessionTrick`.
 *
 * Apart from `precession-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `precession-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TurnsChart } from "./precession-views";

export function PrecessionModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.precession.model.${key}`);
  const s = (key: string) => t(`experiments.precession.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`T = \frac{3}{2}\,\frac{GM}{a^3(1 - e^2)^{3/2}}\,(C - A)\,\sin\varepsilon\,\cos\varepsilon`}
        reads={m("torque")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N·m" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "e", meaning: s("e") },
          { tex: "C", meaning: s("C"), unit: "kg·m²" },
          { tex: "A", meaning: s("A"), unit: "kg·m²" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{T}{C\,\omega\,\sin\varepsilon} = \frac{3}{2}\,\frac{GM}{a^3(1 - e^2)^{3/2}}\,\frac{C - A}{C}\,\frac{\cos\varepsilon}{\omega}`}
        reads={m("rate")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "rad/s" },
          { tex: "T", meaning: s("T"), unit: "N·m" },
          { tex: "C, A", meaning: s("CA"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "a, e", meaning: s("ae"), unit: "m, –" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("bulge")}</p>
      <Equation
        tex={String.raw`\Delta = Y\,\frac{p}{360^\circ}`}
        reads={m("year")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "min" },
          { tex: "Y", meaning: s("Y"), unit: "min" },
          { tex: "p", meaning: s("p_year"), unit: "°/a" },
        ]}
      />
      <p>{m("seasons")}</p>
      <p>
        {m("link_seasons")}{" "}
        <TextLink href={exhibitEntry("seasons").path}>{t("experiments.exhibits.seasons.title")}</TextLink>
      </p>
    </>
  );
}

export function PrecessionComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.precession.computed.${key}`);
  const s = (key: string) => t(`experiments.precession.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\lambda = 90^\circ - p\,(t - 2000)`}
        reads={c("pole")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "°" },
          { tex: "p", meaning: s("p_year"), unit: "°/a" },
          { tex: "t", meaning: s("t"), unit: "a" },
        ]}
      />
      <Equation
        tex={String.raw`\cos d = \cos\varepsilon\,\cos\sigma + \sin\varepsilon\,\sin\sigma\,\cos(\lambda_\ast - \lambda)`}
        reads={c("distance")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "°" },
          { tex: String.raw`\lambda_\ast`, meaning: s("lambda_star"), unit: "°" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "°" },
        ]}
      />
      <p>{c("holds")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PrecessionTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>
        {t("experiments.precession.sweet.trick")}{" "}
        <TextLink href={exhibitEntry("gyroscope").path}>{t("experiments.exhibits.gyroscope.title")}</TextLink>
      </p>
      <p>{t("experiments.precession.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TurnsChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.precession.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}

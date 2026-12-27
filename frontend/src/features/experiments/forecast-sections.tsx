/**
 * The text below the play of the fifty weathers for tomorrow: `ForecastModel`, `ForecastComputed`, `ForecastTrick`.
 *
 * Apart from `forecast-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `forecast-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GrowthChart, ToldChart } from "./forecast-views";
import { growth, told } from "./simulate/forecast";

export function ForecastModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.forecast.model.${key}`);
  const s = (key: string) => t(`experiments.forecast.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{dX_j}{dt} = {}& (X_{j+1} - X_{j-2})\,X_{j-1} \\ & - X_j + F \end{aligned}`}
        reads={m("air")}
        symbols={[
          { tex: "X_j", meaning: s("X") },
          { tex: "j", meaning: s("j") },
          { tex: "t", meaning: s("t"), unit: "5 d" },
          { tex: "F", meaning: s("F") },
        ]}
      />
      <p>{m("chaos")}</p>
      <Equation
        tex={String.raw`T = \tau \log_2\frac{50\,\%}{e_0}`}
        reads={m("horizon")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "d" },
          { tex: "e_0", meaning: s("e0"), unit: "%" },
        ]}
      />
      <p>{m("tenfold")}</p>
      <Equation
        tex={String.raw`p = \frac{n}{50}`}
        reads={m("chance")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>
        {m("pendulum")} <TextLink href={exhibitEntry("chaos").path}>{t("experiments.exhibits.chaos.title")}</TextLink>
      </p>
    </>
  );
}

export function ForecastComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.forecast.computed.${key}`);
  return (
    <>
      <p>{c("steps")}</p>
      <p>{c("starts")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ForecastTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.forecast.sweet.${key}`);
  // Some thousand short forecasts, the same on every visit: worked out once.
  const lines = useMemo(() => growth(), []);
  const groups = useMemo(() => told(), []);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("better")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GrowthChart lines={lines} />
        <figcaption className="text-center text-caption text-muted">{s("growth_caption")}</figcaption>
      </figure>
      <p>{s("seventy")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ToldChart groups={groups} />
        <figcaption className="text-center text-caption text-muted">{s("told_caption")}</figcaption>
      </figure>
      <p>{s("real")}</p>
    </>
  );
}

/**
 * The text below the play of the riders in the slipstream: `SlipstreamModel`, `SlipstreamComputed`, `SlipstreamTrick`.
 * The page holds the state and the play, `slipstream-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GroupChart } from "./slipstream-views";
import type { Setup } from "./simulate/slipstream";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.slipstream.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.slipstream.${key}`),
    symbol,
    share: symbol("s", "s"),
    speed: symbol("v", "v", "m/s"),
    lone: symbol("k", "k", "kg/m"),
    mean: symbol(String.raw`\bar s`, "mean"),
  };
}

export function SlipstreamModel() {
  const { t } = useTranslation();
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F &= s\,k\,v^2 \\[2pt] k &= \tfrac12\,\rho\,c_w A \end{aligned}`}
        reads={p("model.drag")}
        symbols={[
          symbol("F", "F", "N"),
          w.share,
          w.lone,
          w.speed,
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c_w A", "cwA", "m²"),
        ]}
      />
      <p>{p("model.front")}</p>
      <Equation
        tex={String.raw`P = (s\,k\,v^2 + C_r\,m\,g)\,v`}
        reads={p("model.power")}
        symbols={[
          symbol("P", "P", "W"),
          w.share,
          w.lone,
          w.speed,
          symbol("C_r", "Cr"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.power_numbers")}</p>
      <p>{p("model.measured")}</p>
      <p>{p("model.peloton")}</p>
      <p>
        {p("model.to_vformation")}{" "}
        <TextLink href={exhibitEntry("vformation").path}>{t("experiments.exhibits.vformation.title")}</TextLink>
      </p>
      <p>
        {p("model.to_pedal")}{" "}
        <TextLink href={exhibitEntry("pedal").path}>{t("experiments.exhibits.pedal.title")}</TextLink>
      </p>
    </>
  );
}

export function SlipstreamComputed() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("computed.table")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P_0 &= (\bar s\,k\,v^2 + R)\,v \\[2pt] \bar s &= \frac{s_1 + \dots + s_n}{n} \end{aligned}`}
        reads={p("computed.group")}
        symbols={[
          symbol("P_0", "P0", "W"),
          w.mean,
          w.lone,
          w.speed,
          symbol("R", "R", "N"),
          symbol("s_n", "sn"),
          symbol("n", "n"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SlipstreamTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.behind")}</p>
      <p>{p("sweet.turns")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <GroupChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.speed")}</p>
    </>
  );
}

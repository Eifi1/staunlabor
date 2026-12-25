/**
 * The text parts of the page on the sprinkler in reverse: `SprinklerModel`, `SprinklerComputed`, `SprinklerTrick`.
 *
 * Apart from `sprinkler-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `sprinkler-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { SprinklerFigures } from "./simulate/sprinkler";
import { BendView } from "./sprinkler-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.sprinkler.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.sprinkler.${key}`), symbol };
}

export function SprinklerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.blow")}</p>
      <Equation
        tex={String.raw`M = \rho Q\,\big(w R - \omega\,(R^2 + l^2)\big)`}
        reads={p("model.jets")}
        symbols={[
          symbol("M", "torque", "N·m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("Q", "flow", "m³/s"),
          symbol("w", "speed", "m/s"),
          symbol("R", "arm", "m"),
          symbol("l", "tip", "m"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
        ]}
      />
      <p>{p("model.jets_numbers")}</p>
      <p>{p("model.start")}</p>
      <Equation
        tex={String.raw`L = \rho\,R\,l\,Q`}
        reads={p("model.stream")}
        symbols={[
          symbol("L", "stream", "kg·m²/s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("R", "arm", "m"),
          symbol("l", "tip", "m"),
          symbol("Q", "flow", "m³/s"),
        ]}
      />
      <p>{p("model.start_numbers")}</p>
      <p>{p("model.measured")}</p>
      <Equation
        tex={String.raw`M = -\rho\,Q\,w\,e`}
        reads={p("model.inner")}
        symbols={[
          symbol("M", "torque", "N·m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("Q", "flow", "m³/s"),
          symbol("w", "speed", "m/s"),
          symbol("e", "offset", "m"),
        ]}
      />
      <p>{p("model.fitted")}</p>
      <p>{p("model.history")}</p>
    </>
  );
}

export function SprinklerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} J\,\frac{\mathrm d\omega}{\mathrm dt} = {}& \rho R l\,\frac{\mathrm dQ}{\mathrm dt} + M \\ &- k\,\omega\,|\omega| \mp M_\mathrm{r} \end{aligned}`}
        reads={p("computed.balance")}
        symbols={[
          symbol("J", "inertia", "kg·m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("t", "time", "s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("R", "arm", "m"),
          symbol("l", "tip", "m"),
          symbol("Q", "flow_signed", "m³/s"),
          symbol("M", "torque", "N·m"),
          symbol("k", "drag", "kg·m²"),
          symbol(String.raw`M_\mathrm{r}`, "friction", "N·m"),
        ]}
      />
      <Equation
        tex={String.raw`k = \tfrac14\,\rho\,C_D\,d\,R^4`}
        reads={p("computed.drag")}
        symbols={[
          symbol("k", "drag", "kg·m²"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("C_D", "drag_coefficient"),
          symbol("d", "outer", "m"),
          symbol("R", "arm", "m"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** `shown`: the start's figures, once they are there. */
export function SprinklerTrick({ shown }: { shown: SprinklerFigures | null }) {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.backwards")}</p>
      {shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BendView shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.cancel")}</p>
      <p>{p("sweet.rest")}</p>
      <p>
        {p("sweet.hose")}{" "}
        <TextLink href={exhibitEntry("firehose").path}>{t("experiments.exhibits.firehose.title")}</TextLink>
      </p>
    </>
  );
}

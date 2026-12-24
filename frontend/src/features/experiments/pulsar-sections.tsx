/**
 * The text below the play of the star that becomes a top: `PulsarModel`,
 * `PulsarComputed`, `PulsarTrick`.
 *
 * Apart from `pulsar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pulsar-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { HalvesView } from "./pulsar-views";

/** The angular momentum that stays, the limit at the equator and the brake. */
function ModelEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pulsar.model.${key}`);
  const s = (key: string) => t(`experiments.pulsar.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`L = I\,\omega = \tfrac{2}{5}\,M R^2\,\omega = \text{const.} \ \Rightarrow\ \omega \propto \frac{1}{R^2}`}
        reads={m("kept")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("kept_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\omega^2 R}{G M / R^2} = \frac{R_h}{R}, \qquad R_h = \frac{4\pi^2 R_0^4}{G M P_0^2}`}
        reads={m("limit")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "R_h", meaning: s("Rh"), unit: "m" },
          { tex: "R_0", meaning: s("R0"), unit: "m" },
          { tex: "P_0", meaning: s("P0"), unit: "s" },
        ]}
      />
      <p>{m("limit_numbers")}</p>
      <Equation
        tex={String.raw`\dot P = \frac{K}{P} \ \Rightarrow\ P^2 = P_b^2 + 2 K t`}
        reads={m("brake")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: String.raw`\dot P`, meaning: s("Pdot"), unit: "s/s" },
          { tex: "K", meaning: s("K"), unit: "s" },
          { tex: "P_b", meaning: s("Pb"), unit: "s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("brake_numbers")}</p>
    </>
  );
}

export function PulsarModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pulsar.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <ModelEquations />
      <p>{m("real")}</p>
      <p>
        {m("platform")}{" "}
        <TextLink href={exhibitEntry("platform").path}>{t("experiments.exhibits.platform.title")}</TextLink>
      </p>
    </>
  );
}

export function PulsarComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pulsar.computed.${key}`);
  const s = (key: string) => t(`experiments.pulsar.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`P = P_0\left(\frac{\max(R,\,R_h)}{R_0}\right)^2`}
        reads={c("period")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: "P_0", meaning: s("P0"), unit: "s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "R_h", meaning: s("Rh"), unit: "m" },
          { tex: "R_0", meaning: s("R0"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\tau = \frac{P}{2\dot P} = \frac{P^2}{2K} = t + \frac{P_b^2}{2K}`}
        reads={c("age")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: String.raw`\dot P`, meaning: s("Pdot"), unit: "s/s" },
          { tex: "K", meaning: s("K"), unit: "s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "P_b", meaning: s("Pb"), unit: "s" },
        ]}
      />
      <p>{c("age_numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PulsarTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pulsar.sweet.trick")}</p>
      <p>{t("experiments.pulsar.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HalvesView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.pulsar.trick.caption")}</figcaption>
      </figure>
    </>
  );
}

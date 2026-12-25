/**
 * The text below the play of the storm that cuts the power: `SolarstormModel`, `SolarstormComputed`, `SolarstormTrick`.
 *
 * Apart from `solarstorm-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `solarstorm-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { figures, type Storm } from "./simulate/solarstorm";
import { TripsView } from "./solarstorm-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.solarstorm.${part}.${key}`);
}

export function SolarstormModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`E = B\,\sqrt{\frac{2\pi}{T}\cdot\frac{\rho}{\mu_0}}`}
        reads={m("field")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "V/m" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "Ω·m" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "V·s/(A·m)" },
        ]}
      />
      <p>{m("field_numbers")}</p>
      <p>{m("loop")}</p>
      <Equation
        tex={String.raw`I = \frac{E\,L}{\tfrac13\,r\,L + 2R_\mathrm{s}}`}
        reads={m("loop_reads")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "E", meaning: s("E"), unit: "V/km" },
          { tex: "L", meaning: s("L"), unit: "km" },
          { tex: "r", meaning: s("r"), unit: "Ω/km" },
          { tex: String.raw`R_\mathrm{s}`, meaning: s("R_s"), unit: "Ω" },
        ]}
      />
      <p>{m("loop_numbers")}</p>
      <p>{m("transformer")}</p>
      <p>
        {m("aurora_link")}{" "}
        <TextLink href={exhibitEntry("aurora").path}>{t("experiments.exhibits.aurora.title")}</TextLink>
      </p>
      <p>
        {m("transformer_link")}{" "}
        <TextLink href={exhibitEntry("transformer").path}>{t("experiments.exhibits.transformer.title")}</TextLink>
      </p>
    </>
  );
}

export function SolarstormComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("endless")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{I_\infty}{3} = \frac{E}{r} \\ L_{1/2} = \frac{6R_\mathrm{s}}{r} \end{gathered}`}
        reads={c("endless_reads")}
        symbols={[
          { tex: String.raw`I_\infty`, meaning: s("I_inf"), unit: "A" },
          { tex: "E", meaning: s("E"), unit: "V/km" },
          { tex: "r", meaning: s("r"), unit: "Ω/km" },
          { tex: String.raw`L_{1/2}`, meaning: s("L_half"), unit: "km" },
          { tex: String.raw`R_\mathrm{s}`, meaning: s("R_s"), unit: "Ω" },
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("ground")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SolarstormTrick({ start }: { start: Storm | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      {start ? (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TripsView trips={figures(start).trips_s} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.solarstorm.trips.caption")}
          </figcaption>
        </figure>
      ) : null}
      <p>{w("why")}</p>
      <p>{w("warning")}</p>
      <p>{w("since")}</p>
    </>
  );
}

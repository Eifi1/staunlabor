/**
 * The text below the play of why thunder rolls: `ThunderModel`,
 * `ThunderComputed`, `ThunderTrick`.
 *
 * Apart from `thunder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `thunder-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, type Flash } from "./simulate/thunder";
import { TrickView } from "./thunder-views";

/** When a piece is heard and how long the whole lasts. */
function ArrivalEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.thunder.model.${key}`);
  const s = (key: string) => t(`experiments.thunder.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`t = \frac{r}{c}, \qquad c = 331.3\,\sqrt{1 + \frac{\vartheta}{273.15}}`}
        reads={m("arrival")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\vartheta`, meaning: s("theta_air"), unit: "°C" },
        ]}
      />
      <p>{m("arrival_numbers")}</p>
      <Equation
        tex={String.raw`\Delta t = \frac{r_{\text{far}} - r_{\text{near}}}{c}`}
        reads={m("lasts")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: String.raw`r_{\text{far}}`, meaning: s("rfar"), unit: "m" },
          { tex: String.raw`r_{\text{near}}`, meaning: s("rnear"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("lasts_numbers")}</p>
    </>
  );
}

/** Why a stretch across cracks and one along rumbles, and from where on nothing is heard. */
function SoundEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.thunder.model.${key}`);
  const s = (key: string) => t(`experiments.thunder.symbols.${key}`);
  return (
    <>
      <p>{m("clap_intro")}</p>
      <Equation
        tex={String.raw`\Delta t_L = \frac{L\,|\cos\alpha|}{c}`}
        reads={m("clap")}
        symbols={[
          { tex: String.raw`\Delta t_L`, meaning: s("dtL"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("clap_numbers")}</p>
      <p>{m("silence_intro")}</p>
      <Equation
        tex={String.raw`l^2 = \frac{4\,T_0}{\Gamma}\,h`}
        reads={m("silence")}
        symbols={[
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "K/m" },
        ]}
      />
      <p>{m("silence_numbers")}</p>
      <p>{m("warning")}</p>
    </>
  );
}

export function ThunderModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.thunder.model.intro")}</p>
      <ArrivalEquations />
      <SoundEquations />
    </>
  );
}

export function ThunderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.thunder.computed.${key}`);
  const s = (key: string) => t(`experiments.thunder.symbols.${key}`);
  return (
    <>
      <p>{c("channel")}</p>
      <Equation
        tex={String.raw`p_k \propto \sqrt{\sum_{k\tau \,\le\, r_i/c \,<\, (k+1)\tau} \frac{1}{r_i^2}}`}
        reads={c("sum")}
        symbols={[
          { tex: "p_k", meaning: s("pk") },
          { tex: "r_i", meaning: s("ri"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "k", meaning: s("k") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ThunderTrick({ flash }: { flash: Flash | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.thunder.sweet.trick")}</p>
      <p>{t("experiments.thunder.sweet.numbers")}</p>
      {flash && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView flash={flash} f={figures(flash)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.thunder.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.thunder.sweet.far")}</p>
    </>
  );
}

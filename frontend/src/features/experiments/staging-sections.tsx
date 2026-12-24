/**
 * The text below the rocket's play: `StagingModel`, `StagingComputed`, `StagingTrick`.
 *
 * The page (`staging-page.tsx`) holds the state and the play,
 * `staging-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Rocket } from "./simulate/staging";
import { TrickView } from "./staging-views";

/** The words of a group of keys, and of the symbols. */
function useWords(group: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.staging.${group}.${key}`),
    s: (key: string) => t(`experiments.staging.symbols.${key}`),
  };
}

export function StagingModel() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v = v_e \ln\frac{m_0}{m_1}`}
        reads={m("burn")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "v_e", meaning: s("ve"), unit: "km/s" },
          { tex: "m_0", meaning: s("m0"), unit: "t" },
          { tex: "m_1", meaning: s("m1"), unit: "t" },
          { tex: String.raw`\ln`, meaning: s("ln") },
        ]}
      />
      <p>{m("burn_numbers")}</p>
      <p>{m("goal")}</p>
      <Equation
        tex={String.raw`v < v_e \ln\frac{1}{\varepsilon}`}
        reads={m("limit")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "v_e", meaning: s("ve"), unit: "km/s" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
      <p>{m("limit_numbers")}</p>
      <Equation
        tex={String.raw`v = n\,v_e \ln\frac{1}{\varepsilon + (1 - \varepsilon)\,p}, \qquad p = \pi^{1/n}`}
        reads={m("stages")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\pi`, meaning: s("pi") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "v_e", meaning: s("ve"), unit: "km/s" },
        ]}
      />
      <p>{m("stages_numbers")}</p>
    </>
  );
}

export function StagingComputed() {
  const { t } = useTranslation();
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\pi_{\max} = \left(\frac{e^{-v/(n v_e)} - \varepsilon}{1 - \varepsilon}\right)^{n}`}
        reads={m("most")}
        symbols={[
          { tex: String.raw`\pi_{\max}`, meaning: s("pi") },
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "n", meaning: s("n") },
          { tex: "v_e", meaning: s("ve"), unit: "km/s" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
      <Equation
        tex={String.raw`v = \sum_{k=1}^{3} v_k \ln\frac{m_k}{m_k - f_k}`}
        reads={m("saturn")}
        symbols={[
          { tex: "v_k", meaning: s("vk"), unit: "km/s" },
          { tex: "m_k", meaning: s("mk"), unit: "t" },
          { tex: "f_k", meaning: s("fk"), unit: "t" },
        ]}
      />
      <p>{m("data")}</p>
      <p>{m("left_out")}</p>
      <p>
        {m("water")} <TextLink href={exhibitEntry("rocket").path}>{t("experiments.exhibits.rocket.title")}</TextLink>
      </p>
      <p>
        {m("orbit")} <TextLink href={exhibitEntry("orbit").path}>{t("experiments.exhibits.orbit.title")}</TextLink>
      </p>
    </>
  );
}

export function StagingTrick({ start }: { start: Rocket | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.staging.sweet.trick")}</p>
      <p>{t("experiments.staging.sweet.numbers")}</p>
      <p>{t("experiments.staging.sweet.saturn")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.staging.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.staging.sweet.single")}</p>
    </>
  );
}

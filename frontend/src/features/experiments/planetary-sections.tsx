/**
 * The text below the hub gear's play: `PlanetaryModel`, `PlanetaryComputed`, `PlanetaryTrick`.
 *
 * Apart from `planetary-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `planetary-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { RollView } from "./planetary-views";
import type { Gear } from "./simulate/planetary";

/** The sentences and symbols of the page's own catalogue part. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.planetary.model.${key}`),
    s: (key: string) => t(`experiments.planetary.symbols.${key}`),
  };
}

/** The relation between the three speeds and what it gives with the sun held. */
function SpeedEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`N_s\,\omega_s + N_r\,\omega_r = (N_s + N_r)\,\omega_c`}
        reads={m("relation")}
        symbols={[
          { tex: "N_s, N_r", meaning: s("N") },
          { tex: String.raw`\omega_s, \omega_r, \omega_c`, meaning: s("omega"), unit: "1/min" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \omega_s = 0: \\[0.4em] \frac{\omega_c}{\omega_r} = \frac{N_r}{N_s + N_r} = \frac{60}{80} = 0.75, \\[0.4em] \frac{\omega_r}{\omega_c} = \frac{80}{60} \approx 1.33 \end{gathered}`}
        reads={m("sun_held")}
        symbols={[
          { tex: String.raw`\omega_c/\omega_r`, meaning: s("low") },
          { tex: String.raw`\omega_r/\omega_c`, meaning: s("high") },
        ]}
      />
      <p>{m("others")}</p>
      <p>{m("middle")}</p>
    </>
  );
}

/** The teeth that go together, and the planets that stand evenly. */
function TeethEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`N_r = N_s + 2\,N_p`}
        reads={m("teeth")}
        symbols={[
          { tex: "N_s, N_r", meaning: s("N") },
          { tex: "N_p", meaning: s("Np") },
        ]}
      />
      <p>{m("real_teeth")}</p>
      <Equation
        tex={String.raw`\frac{N_s + N_r}{n} \in \mathbb{Z}`}
        reads={m("even")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "N_s, N_r", meaning: s("N") },
          { tex: String.raw`\mathbb{Z}`, meaning: s("Z") },
        ]}
      />
      <p>{m("even_numbers")}</p>
    </>
  );
}

export function PlanetaryModel() {
  const { m, s } = useWords();
  return (
    <>
      <SpeedEquations />
      <TeethEquations />
      <Equation
        tex={String.raw`T_\text{out} = \frac{T_\text{in}}{i}, \qquad T_\text{held} = T_\text{out} - T_\text{in}`}
        reads={m("torque")}
        symbols={[
          { tex: String.raw`T_\text{in}`, meaning: s("Tin"), unit: "N·m" },
          { tex: String.raw`T_\text{out}`, meaning: s("Tout"), unit: "N·m" },
          { tex: String.raw`T_\text{held}`, meaning: s("Theld"), unit: "N·m" },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("torque_numbers")}</p>
    </>
  );
}

export function PlanetaryComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.planetary.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} w_s = N_s, \quad w_r = N_r, \\ w_c = -(N_s + N_r), \\ i = -\frac{w_\text{in}}{w_\text{out}}, \qquad \varphi_\text{out} = i\,\varphi_\text{in} \end{gathered}`}
        reads={c("weights")}
        symbols={[
          { tex: "w_s, w_c, w_r", meaning: s("w") },
          { tex: String.raw`w_\text{in}, w_\text{out}`, meaning: s("winout") },
          { tex: "i", meaning: s("i") },
          { tex: String.raw`\varphi_\text{in}, \varphi_\text{out}`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
      <p>
        {c("gears")} <TextLink href={exhibitEntry("gears").path}>{t("experiments.exhibits.gears.title")}</TextLink>
      </p>
    </>
  );
}

export function PlanetaryTrick({ gear }: { gear: Gear | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.planetary.sweet.trick")}</p>
      <p>{t("experiments.planetary.sweet.numbers")}</p>
      {gear && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RollView gear={gear} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.planetary.sweet.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.planetary.sweet.held")}</p>
    </>
  );
}

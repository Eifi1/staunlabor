/**
 * The text below the play of the pair on one circle: `DeathspiralModel`, `DeathspiralComputed`, `DeathspiralTrick`.
 *
 * Apart from `deathspiral-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `deathspiral-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { IceChart } from "./deathspiral-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/deathspiral";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.deathspiral.${part}.${key}`);
}

/** Where the common centre is, what the arms hold, and what is left for the ice. */
function CircleEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("centre_text")}</p>
      <Equation
        tex={String.raw`\begin{gathered} r_1 = d\,\frac{m_2}{m_1 + m_2} - R \\ r_2 = d\,\frac{m_1}{m_1 + m_2} + R \end{gathered}`}
        reads={m("centre")}
        symbols={[
          { tex: "r_1", meaning: s("r1"), unit: "m" },
          { tex: "r_2", meaning: s("r2"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "m_1", meaning: s("m1"), unit: "kg" },
          { tex: "m_2", meaning: s("m2"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("arms_text")}</p>
      <Equation
        tex={String.raw`F = m_2\,\omega^2\,r_2`}
        reads={m("arms")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "m_2", meaning: s("m2"), unit: "kg" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "r_2", meaning: s("r2"), unit: "m" },
        ]}
      />
      <p>{m("ice_text")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F_\text{E} = F - m_1\,\omega^2\,r_1 \\ = (m_1 + m_2)\,\omega^2\,R \end{gathered}`}
        reads={m("ice")}
        symbols={[
          { tex: String.raw`F_\text{E}`, meaning: s("FE"), unit: "N" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "m_1", meaning: s("m1"), unit: "kg" },
          { tex: "m_2", meaning: s("m2"), unit: "kg" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "r_1", meaning: s("r1"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
    </>
  );
}

export function DeathspiralModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <CircleEquations />
      <p>{m("lean_text")}</p>
      <Equation
        tex={String.raw`\tan\alpha = \frac{\omega^2\,r_2}{g}`}
        reads={m("lean")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "r_2", meaning: s("r2"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("real")}</p>
      <p>
        {m("tugofwar_link")}{" "}
        <TextLink href={exhibitEntry("tugofwar").path}>{t("experiments.exhibits.tugofwar.title")}</TextLink>
      </p>
      <p>
        {m("platform_link")}{" "}
        <TextLink href={exhibitEntry("platform").path}>{t("experiments.exhibits.platform.title")}</TextLink>
      </p>
    </>
  );
}

export function DeathspiralComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steady")}</p>
      <p>{c("closer_text")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \omega' = \frac{\omega}{s^2} \\[6pt] F' = \frac{F}{s^3} \end{gathered}`}
        reads={c("closer")}
        symbols={[
          { tex: String.raw`\omega, \omega'`, meaning: s("omegas"), unit: "rad/s" },
          { tex: "F, F'", meaning: s("Fs"), unit: "N" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <Equation
        tex={String.raw`W = \frac{J\,\omega^2}{2}\left(\frac{1}{s^2} - 1\right)`}
        reads={c("work")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "J", meaning: s("J"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DeathspiralTrick({ start }: { start: Setup | undefined }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <IceChart start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("anchor")}</p>
      <p>{w("closer")}</p>
    </>
  );
}

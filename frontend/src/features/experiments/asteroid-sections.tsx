/**
 * The text below the asteroid's play: `AsteroidModel`, `AsteroidComputed`, `AsteroidTrick`.
 *
 * Apart from `asteroid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `asteroid-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { LeadChart } from "./asteroid-views";
import { exhibitEntry } from "./exhibits";
import { MEASURED_MM_S, shorterMin } from "./simulate/asteroid";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.asteroid.${part}.${key}`);
}

/** The probe's momentum and the rock's, and what the years make of the nudge. */
function NudgeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`M\,\Delta v = \beta\,m\,U`}
        reads={m("push")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "U", meaning: s("U"), unit: "m/s" },
        ]}
      />
      <p>{m("beta")}</p>
      <Equation
        tex={String.raw`\Delta s = 3\,\Delta v\,t`}
        reads={m("years")}
        symbols={[
          { tex: String.raw`\Delta s`, meaning: s("ds"), unit: "m" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("years_numbers")}</p>
      <p>{m("oblong")}</p>
    </>
  );
}

/** How the delay becomes a miss, how much of one is needed, and what the rock bears. */
function MeetingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} b = \Delta s\,\cos\frac{\varphi}{2} \\[0.4em] v_\infty = 2\,v\,\sin\frac{\varphi}{2} \end{gathered}`}
        reads={m("meet")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\Delta s`, meaning: s("ds"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`v_\infty`, meaning: s("vinf"), unit: "km/s" },
          { tex: "v", meaning: s("v"), unit: "km/s" },
        ]}
      />
      <Equation
        tex={String.raw`b_\text{min} = R\,\sqrt{1 + \frac{v_\text{e}^{\,2}}{v_\infty^{\,2}}}`}
        reads={m("needed")}
        symbols={[
          { tex: String.raw`b_\text{min}`, meaning: s("bmin"), unit: "km" },
          { tex: "R", meaning: s("R"), unit: "km" },
          { tex: String.raw`v_\text{e}`, meaning: s("ve"), unit: "km/s" },
          { tex: String.raw`v_\infty`, meaning: s("vinf"), unit: "km/s" },
        ]}
      />
      <p>{m("needed_numbers")}</p>
      <Equation
        tex={String.raw`q = \frac{m\,U^2}{2\,M}`}
        reads={m("shatter")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "J/kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
    </>
  );
}

export function AsteroidModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <NudgeEquations />
      <MeetingEquations />
      <p>{m("sun")}</p>
      <p>
        {m("crater")} <TextLink href={exhibitEntry("crater").path}>{t("experiments.exhibits.crater.title")}</TextLink>
      </p>
    </>
  );
}

export function AsteroidComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} r = \sqrt{k^2 + b^2} - k \\[0.4em] k = \frac{R\,v_\text{e}^{\,2}}{2\,v_\infty^{\,2}} \end{gathered}`}
        reads={c("nearest")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "km" },
          { tex: "k", meaning: s("k"), unit: "km" },
          { tex: "b", meaning: s("b"), unit: "km" },
          { tex: "R", meaning: s("R"), unit: "km" },
          { tex: String.raw`v_\text{e}`, meaning: s("ve"), unit: "km/s" },
          { tex: String.raw`v_\infty`, meaning: s("vinf"), unit: "km/s" },
        ]}
      />
      <p>{c("others")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AsteroidTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("odd")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LeadChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.asteroid.lead.caption")}
        </figcaption>
      </figure>
      <Equation
        tex={String.raw`x = \Delta v \left(\frac{4}{n}\,\sin(n\,t) - 3\,t\right)`}
        reads={w("lead")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>
        {t("experiments.asteroid.sweet.dimorphos", { minutes: formatNumber(shorterMin(MEASURED_MM_S), 1, locale) })}
      </p>
      <p>
        {w("orbit")} <TextLink href={exhibitEntry("orbit").path}>{t("experiments.exhibits.orbit.title")}</TextLink>
      </p>
    </>
  );
}

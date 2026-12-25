/**
 * The text below the play of the lander that brakes until its tank is empty: `MoonlandingModel`, `MoonlandingComputed`,
 * `MoonlandingTrick`.
 *
 * Apart from `moonlanding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `moonlanding-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { MoonlandingRequest } from "@/shared/types/experiments";
import { exhibitEntry } from "./exhibits";
import { CostChart } from "./moonlanding-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.moonlanding.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.moonlanding.${key}`), symbol };
}

/** What the engine can do, what it has to do, and what a second costs. */
function CostEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\Delta v = v_e \ln\frac{m_0}{m}`}
        reads={p("model.rocket")}
        symbols={[
          symbol(String.raw`\Delta v`, "dv", "m/s"),
          symbol("v_e", "ve", "m/s"),
          symbol("m_0", "m0", "kg"),
          symbol("m", "m", "kg"),
        ]}
      />
      <Equation
        tex={String.raw`\Delta v = v_0 - v + g\,t`}
        reads={p("model.law")}
        symbols={[
          symbol(String.raw`\Delta v`, "dv", "m/s"),
          symbol("v_0", "v0", "m/s"),
          symbol("v", "v", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\dot m = \frac{m\,g}{v_e}`}
        reads={p("model.second")}
        symbols={[
          symbol(String.raw`\dot m`, "mdot", "kg/s"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("v_e", "ve", "m/s"),
        ]}
      />
    </>
  );
}

export function MoonlandingModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <CostEquations />
      <p>{p("model.meaning")}</p>
      <Equation
        tex={String.raw`h_z = \frac{m_0}{F}\left(g\,h_0 + \frac{v_0^2 - v_1^2}{2}\right)`}
        reads={p("model.latest")}
        symbols={[
          symbol("h_z", "hz", "m"),
          symbol("m_0", "m0", "kg"),
          symbol("F", "F", "N"),
          symbol("g", "g", "m/s²"),
          symbol("h_0", "h0", "m"),
          symbol("v_0", "v0", "m/s"),
          symbol("v_1", "v1", "m/s"),
        ]}
      />
      <p>{p("model.weak")}</p>
      <p>
        {p("model.to_staging")}{" "}
        <TextLink href={exhibitEntry("staging").path}>{t("experiments.exhibits.staging.title")}</TextLink>
      </p>
      <p>
        {p("model.to_parachute")}{" "}
        <TextLink href={exhibitEntry("parachute").path}>{t("experiments.exhibits.parachute.title")}</TextLink>
      </p>
    </>
  );
}

export function MoonlandingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} m = m_a - q\,t, \qquad q = \frac{F}{v_e} \\ v = v_a + g\,t - v_e \ln\frac{m_a}{m} \\ s = v_a t + \frac{g\,t^2}{2} - v_e\left(t - \frac{m}{q}\ln\frac{m_a}{m}\right) \end{gathered}`}
        reads={p("computed.system")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("m_a", "ma", "kg"),
          symbol("q", "q", "kg/s"),
          symbol("t", "tb", "s"),
          symbol("F", "F", "N"),
          symbol("v_e", "ve", "m/s"),
          symbol("v", "v", "m/s"),
          symbol("v_a", "va", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol("s", "s", "m"),
        ]}
      />
      <p>{p("computed.legs")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MoonlandingTrick({ start }: { start: MoonlandingRequest | null }) {
  const { p } = useWords();
  const lander = useMemo(() => {
    if (!start) return null;
    const { height_m, speed_m_s, thrust_kn, fuel_kg } = start;
    return { height_m, speed_m_s, thrust_kn, fuel_kg };
  }, [start]);
  return (
    <>
      <p>{p("sweet.time")}</p>
      <p>{p("sweet.moment")}</p>
      {lander && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CostChart lander={lander} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.apollo")}</p>
    </>
  );
}

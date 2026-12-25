/**
 * The text below the play of the push like two sheets of paper: `IondriveModel`, `IondriveComputed`, `IondriveTrick`.
 *
 * Apart from `iondrive-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `iondrive-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { VoltageChart } from "./iondrive-views";
import type { Craft } from "./simulate/iondrive";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.iondrive.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.iondrive.${key}`), symbol };
}

/** The ion's speed, the beam's push, and what the lost xenon takes off the exhaust. */
function EngineEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v_i = \sqrt{\frac{2\,e\,V}{M}}`}
        reads={p("model.ion")}
        symbols={[symbol("v_i", "vi", "m/s"), symbol("e", "e", "C"), symbol("V", "V", "V"), symbol("M", "M", "kg")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} T = \gamma\,\frac{I M}{e}\,v_i \\ I = \frac{P}{V + \varepsilon} \end{gathered}`}
        reads={p("model.thrust")}
        symbols={[
          symbol("T", "T", "N"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol("I", "I", "A"),
          symbol("P", "P", "W"),
          symbol(String.raw`\varepsilon`, "eps", "V"),
        ]}
      />
      <Equation
        tex={String.raw`v_e = \gamma\,\eta\,v_i`}
        reads={p("model.exhaust")}
        symbols={[symbol("v_e", "ve", "m/s"), symbol(String.raw`\eta`, "eta")]}
      />
      <p>{p("model.fitted")}</p>
    </>
  );
}

/** Why the push is weak, and what the ship gains. */
function ShipEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`T = \frac{2\,P_s}{v_e}`}
        reads={p("model.jet")}
        symbols={[symbol("T", "T", "N"), symbol("P_s", "Ps", "W"), symbol("v_e", "ve", "m/s")]}
      />
      <Equation
        tex={String.raw`v = v_e \ln\frac{m_0}{m}`}
        reads={p("model.rocket")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("v_e", "ve", "m/s"),
          symbol("m_0", "m0", "kg"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("model.dawn")}</p>
    </>
  );
}

export function IondriveModel() {
  const { t, p } = useWords();
  return (
    <>
      <EngineEquations />
      <ShipEquations />
      <p>
        {p("model.to_staging")}{" "}
        <TextLink href={exhibitEntry("staging").path}>{t("experiments.exhibits.staging.title")}</TextLink>
      </p>
      <p>
        {p("model.to_lightsail")}{" "}
        <TextLink href={exhibitEntry("lightsail").path}>{t("experiments.exhibits.lightsail.title")}</TextLink>
      </p>
    </>
  );
}

export function IondriveComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \dot m = \frac{T}{v_e}, \qquad m = m_0 - \dot m\,t \\ s = v_e\left(t - \frac{m}{\dot m}\ln\frac{m_0}{m}\right) \end{gathered}`}
        reads={p("computed.way")}
        symbols={[
          symbol("s", "s", "m"),
          symbol("t", "t", "s"),
          symbol(String.raw`\dot m`, "mdot", "kg/s"),
          symbol("T", "T", "N"),
          symbol("v_e", "ve", "m/s"),
          symbol("m_0", "m0", "kg"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function IondriveTrick({ craft }: { craft: Craft | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.fast")}</p>
      <p>{p("sweet.weak")}</p>
      {craft && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <VoltageChart craft={craft} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.earth")}</p>
    </>
  );
}

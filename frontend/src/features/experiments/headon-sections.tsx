/**
 * The text below the play of the two cars: `HeadonModel`, `HeadonComputed`, `HeadonTrick`.
 *
 * Apart from `headon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `headon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { EnergyBars } from "./headon-views";
import type { Setup } from "./simulate/headon";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.headon.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.headon.${key}`), symbol };
}

export function HeadonModel() {
  const { t, p, symbol } = useWords();
  const masses = [symbol("m_1", "m1", "kg"), symbol("m_2", "m2", "kg")];
  const speeds = [symbol("v_1", "v1", "m/s"), symbol("v_2", "v2", "m/s")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`V = \frac{m_1 v_1 - m_2 v_2}{m_1 + m_2}`}
        reads={p("model.wreck")}
        symbols={[symbol("V", "V", "m/s"), ...masses, ...speeds]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \Delta v_1 = \frac{m_2\,(v_1 + v_2)}{m_1 + m_2} \\ \Delta v_2 = \frac{m_1\,(v_1 + v_2)}{m_1 + m_2} \end{gathered}`}
        reads={p("model.changes")}
        symbols={[
          symbol(String.raw`\Delta v_1`, "dv1", "m/s"),
          symbol(String.raw`\Delta v_2`, "dv2", "m/s"),
          ...masses,
          ...speeds,
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.lighter")}</p>
      <Equation
        tex={String.raw`\begin{gathered} E = \tfrac{1}{2}\,\mu\,(v_1 + v_2)^2 \\ \mu = \frac{m_1 m_2}{m_1 + m_2} \end{gathered}`}
        reads={p("model.energy")}
        symbols={[symbol("E", "E", "J"), symbol(String.raw`\mu`, "mu", "kg"), ...masses, ...speeds]}
      />
      <p>{p("model.share")}</p>
      <p>
        {p("model.to_airbag")}{" "}
        <TextLink href={exhibitEntry("airbag").path}>{t("experiments.exhibits.airbag.title")}</TextLink>
      </p>
    </>
  );
}

export function HeadonComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F = k\,x, \quad \omega = \sqrt{k/m} \\ x(t) = \frac{\Delta v}{\omega}\,\sin(\omega t) \end{gathered}`}
        reads={p("computed.front")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("k", "k", "N/m"),
          symbol("x", "x", "m"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("m", "m", "kg"),
          symbol(String.raw`\Delta v`, "dv", "m/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.stiff")}</p>
      <Equation
        tex={String.raw`\begin{gathered} E_1 = \tfrac{1}{2}\,m_1\,\Delta v_1^2 \\ E_2 = \tfrac{1}{2}\,m_2\,\Delta v_2^2 \end{gathered}`}
        reads={p("computed.each")}
        symbols={[
          symbol("E_1", "E1", "J"),
          symbol("E_2", "E2", "J"),
          symbol("m_1", "m1", "kg"),
          symbol("m_2", "m2", "kg"),
          symbol(String.raw`\Delta v_1`, "dv1", "m/s"),
          symbol(String.raw`\Delta v_2`, "dv2", "m/s"),
        ]}
      />
      <p>{p("computed.source")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HeadonTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.mirror")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <EnergyBars start={start} />
          <figcaption className="text-center text-caption text-muted">{p("bars.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.hundred")}</p>
      <p>{p("sweet.unequal")}</p>
    </>
  );
}

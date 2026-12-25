/**
 * The text below the play of the way home from space: `HeatshieldModel`, `HeatshieldComputed`, `HeatshieldTrick`.
 *
 * Apart from `heatshield-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `heatshield-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { AngleChart, NoseChart } from "./heatshield-views";
import type { Body } from "./simulate/heatshield";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.heatshield.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.heatshield.${key}`), symbol };
}

/** The heat into the foremost point, and how hot a wall gets that only radiates. */
function HeatEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`q = k\,\sqrt{\frac{\rho}{R}}\;v^3`}
        reads={p("model.flow")}
        symbols={[
          symbol("q", "q", "W/m²"),
          symbol("k", "k", "kg½/m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("R", "R", "m"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("model.shock")}</p>
      <Equation
        tex={String.raw`T = \left(\frac{q}{\sigma}\right)^{1/4}`}
        reads={p("model.wall")}
        symbols={[symbol("T", "T", "K"), symbol("q", "q", "W/m²"), symbol(String.raw`\sigma`, "sigma", "W/(m²·K⁴)")]}
      />
    </>
  );
}

/** How the air brakes, and what the form has to do with it. */
function DragEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`a = \frac{\rho\,v^2}{2B}, \qquad B = \frac{m}{c_d A}`}
        reads={p("model.brake")}
        symbols={[
          symbol("a", "a", "m/s²"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("v", "v", "m/s"),
          symbol("B", "B", "kg/m²"),
          symbol("m", "m", "kg"),
          symbol("c_d", "cd"),
          symbol("A", "A", "m²"),
        ]}
      />
      <p>{p("model.high")}</p>
      <Equation
        tex={String.raw`\begin{aligned} c_d &= 2 - \left(\frac{D}{2R}\right)^2 && R \ge \tfrac{D}{2} \\ c_d &= 2\sin^2\theta && R \to 0 \end{aligned}`}
        reads={p("model.drag")}
        symbols={[
          symbol("c_d", "cd"),
          symbol("D", "D", "m"),
          symbol("R", "R", "m"),
          symbol(String.raw`\theta`, "theta", "rad"),
        ]}
      />
    </>
  );
}

export function HeatshieldModel() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <HeatEquations />
      <DragEquations />
      <p>{p("model.real")}</p>
      <p>
        {p("model.see_also")}{" "}
        <TextLink href={exhibitEntry("meteor").path}>{t("experiments.exhibits.meteor.title")}</TextLink>
        {", "}
        <TextLink href={exhibitEntry("boom").path}>{t("experiments.exhibits.boom.title")}</TextLink>
      </p>
    </>
  );
}

export function HeatshieldComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.path")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot v &= g \sin\gamma - \frac{\rho\,v^2}{2B} \\ \dot\gamma &= \left(\frac{g}{v} - \frac{v}{r}\right)\cos\gamma \\ \dot h &= -v \sin\gamma \\ \rho &= \rho_0\,e^{-h/H} \end{aligned}`}
        reads={p("computed.system")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol(String.raw`\gamma`, "gamma", "rad"),
          symbol("h", "h", "m"),
          symbol("g", "g", "m/s²"),
          symbol("r", "r", "m"),
          symbol("B", "B", "kg/m²"),
          symbol(String.raw`\rho_0`, "rho0", "kg/m³"),
          symbol("H", "H", "m"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`a_{\max} = \frac{V^2 \sin\gamma}{2\,\mathrm{e}\,H}`}
        reads={p("computed.steep")}
        symbols={[
          symbol(String.raw`a_{\max}`, "amax", "m/s²"),
          symbol("V", "V", "m/s"),
          symbol(String.raw`\gamma`, "gamma", "rad"),
          symbol(String.raw`\mathrm{e}`, "e"),
          symbol("H", "H", "m"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HeatshieldTrick({ start }: { start: Body | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.two")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <NoseChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.noses")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.same")}</p>
      <p>{p("sweet.corridor")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <AngleChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.angles")}</figcaption>
        </figure>
      )}
    </>
  );
}

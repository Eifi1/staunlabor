/**
 * The text below the countersteering play: `CountersteerModel`, `CountersteerComputed`, `CountersteerTrick`.
 *
 * Apart from `countersteer-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `countersteer-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SidewaysChart } from "./countersteer-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/countersteer";

/** The page's words under `key`, and a legend's line by its symbol. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string) => t(`experiments.countersteer.${key}`),
    s: (key: string) => t(`experiments.countersteer.symbols.${key}`),
  };
}

/** The lean a bend needs, and what leans the machine. */
function LeanEquations() {
  const { p, s } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tan\varphi = \frac{v^2}{g\,\rho}`}
        reads={p("model.bend")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
        ]}
      />
      <p>{p("model.bend_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I\,\ddot\varphi &= h M g\,\varphi - \frac{h M v^2 + 2 v H}{L}\,\delta \\ &\quad - \Big(\frac{h b M v}{L} + H\Big)\,\dot\delta \end{aligned}`}
        reads={p("model.lean")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "N·m·s" },
        ]}
      />
      <p>{p("model.lean_numbers")}</p>
    </>
  );
}

/** What turns the bars, and the wheels' spin's share. */
function BarsEquations() {
  const { p, s } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("model.bars_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I_s\,\ddot\delta &= T + H\,\dot\varphi + \frac{M g b\,\Delta}{L}\,\varphi \\ &\quad - \frac{M b v^2 \Delta}{L^2}\,\delta - \Gamma\,\dot\delta \end{aligned}`}
        reads={p("model.bars")}
        symbols={[
          { tex: "I_s", meaning: s("Is"), unit: "kg·m²" },
          { tex: "T", meaning: s("T"), unit: "N·m" },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "m" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "N·m·s" },
        ]}
      />
      <p>{p("model.course")}</p>
      <p>{p("model.hold")}</p>
      <Equation
        tex={String.raw`\frac{2 v H}{h M v^2} = \frac{2\,I_0}{r\,h\,M}, \qquad H = \frac{I_0\,v}{r}`}
        reads={p("model.spin")}
        symbols={[
          { tex: "I_0", meaning: s("I0"), unit: "kg·m²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{p("model.spin_numbers")}</p>
      <p>
        {p("model.selfsteer")}{" "}
        <TextLink href={exhibitEntry("bicycle").path}>{t("experiments.exhibits.bicycle.title")}</TextLink>
      </p>
    </>
  );
}

export function CountersteerModel() {
  return (
    <>
      <LeanEquations />
      <BarsEquations />
    </>
  );
}

export function CountersteerComputed() {
  const { p, s } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot\psi &= \frac{v}{L}\,\delta, \qquad \dot y = v\,\psi \\ y_W &= y + b\,\psi, \qquad y_S = y_W + h\,\varphi \end{aligned}`}
        reads={p("computed.path")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "y_W", meaning: s("yW"), unit: "m" },
          { tex: "y_S", meaning: s("yS"), unit: "m" },
        ]}
      />
      <p>{p("computed.source")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CountersteerTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SidewaysChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("aside.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.direct")}</p>
    </>
  );
}

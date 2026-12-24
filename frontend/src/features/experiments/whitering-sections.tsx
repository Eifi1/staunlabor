/**
 * The text below the white ring's play: `WhiteringModel`, `WhiteringComputed`, `WhiteringTrick`.
 *
 * Apart from `whitering-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `whitering-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./whitering-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.whitering.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.whitering.${key}`), symbol };
}

const D_N = String.raw`D_\mathrm{N}`;
const D_H = String.raw`D_\mathrm{H}`;

/** The textbook's reading, and how a gas really spreads through air. */
function SpreadEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \bar v = \sqrt{\frac{8\,R\,T}{\pi\,M}} \\ \frac{\bar v_\mathrm{N}}{\bar v_\mathrm{H}} = \sqrt{\frac{36.46}{17.03}} = 1.46 \end{gathered}`}
        reads={p("model.speeds")}
        symbols={[
          symbol(String.raw`\bar v`, "v", "m/s"),
          symbol("R", "R", "J/(mol K)"),
          symbol("T", "T", "K"),
          symbol("M", "M", "kg/mol"),
          symbol(String.raw`\bar v_\mathrm{N},\ \bar v_\mathrm{H}`, "vNH", "m/s"),
        ]}
      />
      <p>{p("model.crowd")}</p>
      <Equation
        tex={String.raw`p(x, t) = p_0\, \operatorname{erfc}\frac{x}{2\sqrt{D\,t}}`}
        reads={p("model.spread")}
        symbols={[
          symbol("p", "p", "hPa"),
          symbol("p_0", "p0", "hPa"),
          symbol("x", "x", "cm"),
          symbol("t", "t", "s"),
          symbol("D", "D", "cm²/s"),
          symbol(String.raw`\operatorname{erfc}`, "erfc"),
        ]}
      />
    </>
  );
}

/** The first ring and the last one. */
function RingEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \frac{x_\mathrm{N}}{x_\mathrm{H}} = \sqrt{\frac{D_\mathrm{N}}{D_\mathrm{H}}} \cdot \frac{z_\mathrm{N}}{z_\mathrm{H}} \\ \operatorname{erfc} z = \frac{p^*}{p_0} \end{gathered}`}
        reads={p("model.first")}
        symbols={[
          symbol(String.raw`x_\mathrm{N},\ x_\mathrm{H}`, "xNH", "cm"),
          symbol(`${D_N},\\ ${D_H}`, "DNH", "cm²/s"),
          symbol(String.raw`z_\mathrm{N},\ z_\mathrm{H}`, "zNH"),
          symbol("p^*", "pstar", "hPa"),
          symbol("p_0", "p0", "hPa"),
        ]}
      />
      <Equation
        tex={String.raw`D_\mathrm{N}\,\frac{p_\mathrm{N}}{x_\mathrm{N}} = D_\mathrm{H}\,\frac{p_\mathrm{H}}{x_\mathrm{H}}`}
        reads={p("model.last")}
        symbols={[
          symbol(String.raw`p_\mathrm{N},\ p_\mathrm{H}`, "pNH", "hPa"),
          symbol(String.raw`x_\mathrm{N},\ x_\mathrm{H}`, "xNH", "cm"),
          symbol(`${D_N},\\ ${D_H}`, "DNH", "cm²/s"),
        ]}
      />
    </>
  );
}

export function WhiteringModel() {
  const { t, p } = useWords();
  return (
    <>
      <SpreadEquations />
      <RingEquations />
      <p>{p("model.measured")}</p>
      <p>
        {p("model.brownian")}{" "}
        <TextLink href={exhibitEntry("brownian").path}>{t("experiments.exhibits.brownian.title")}</TextLink>
      </p>
      <p>
        {p("model.breath")}{" "}
        <TextLink href={exhibitEntry("breath").path}>{t("experiments.exhibits.breath.title")}</TextLink>
      </p>
    </>
  );
}

export function WhiteringComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\partial w}{\partial t} = \frac{\partial^2 (D\,w)}{\partial x^2} \\ w = p_\mathrm{H} - p_\mathrm{N} \end{gathered}`}
        reads={p("computed.drift")}
        symbols={[
          symbol("w", "w", "hPa"),
          symbol(String.raw`p_\mathrm{N},\ p_\mathrm{H}`, "pNH_here", "hPa"),
          symbol("D", "Dw", "cm²/s"),
          symbol("x", "x_nh3", "cm"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WhiteringTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.zigzag")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.luck")}</p>
    </>
  );
}

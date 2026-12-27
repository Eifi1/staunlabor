/**
 * The text below the climbing water's play: `PapertowelModel`, `PapertowelComputed`, `PapertowelTrick`.
 *
 * Apart from `papertowel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `papertowel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { WidthChart } from "./papertowel-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.papertowel.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.papertowel.${key}`),
    symbol,
    gamma: symbol(String.raw`\gamma`, "gamma", "N/m"),
    theta: symbol(String.raw`\theta`, "theta", "°"),
    rho: symbol(String.raw`\rho`, "rho", "kg/m³"),
    g: symbol("g", "g", "m/s²"),
    r: symbol("r", "r", "m"),
    eta: symbol(String.raw`\eta`, "eta", "Pa·s"),
    h: symbol("h", "h", "m"),
    t: symbol("t", "t", "s"),
    abc: [symbol("a", "a", "m²/s"), symbol("b", "b", "m/s"), symbol("c", "c", "1/s")],
  };
}

export function PapertowelModel() {
  const { p, symbol, ...w } = useWords();
  return (
    <>
      <p>{p("model.wets")}</p>
      <Equation
        tex={String.raw`H = \frac{2\,\gamma\cos\theta}{\rho\,g\,r}`}
        reads={p("model.jurin")}
        symbols={[symbol("H", "H", "m"), w.gamma, w.theta, w.rho, w.g, w.r]}
      />
      <p>{p("model.rubs")}</p>
      <Equation
        tex={String.raw`h = \sqrt{\frac{\gamma\,r\cos\theta}{2\,\eta}\,t}`}
        reads={p("model.root")}
        symbols={[w.h, w.gamma, w.r, w.theta, w.eta, w.t]}
      />
      <p>{p("model.both")}</p>
      <Equation
        tex={String.raw`h\,\frac{\mathrm{d}h}{\mathrm{d}t} = a - b\,h - c\,h^2`}
        reads={p("model.balance")}
        symbols={[w.h, w.t, ...w.abc]}
      />
      <p>{p("model.drying")}</p>
    </>
  );
}

export function PapertowelComputed() {
  const { p, symbol, ...w } = useWords();
  const [a, b, c] = w.abc;
  return (
    <>
      <p>{p("computed.tube_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a = \frac{\gamma\,r\cos\theta}{4\,\eta} \\ b = \frac{\rho\,g\,r^2}{8\,\eta} \end{gathered}`}
        reads={p("computed.tube")}
        symbols={[a, b, w.gamma, w.r, w.theta, w.eta, w.rho, w.g]}
      />
      <p>{p("computed.paper_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a = \frac{L^2}{2\,T}\cos\theta \\ b = \frac{L^2}{2\,T}\cdot\frac{\rho\,g\,R}{2\,\gamma} \\ c = \frac{e}{\rho\,\varphi\,d} \end{gathered}`}
        reads={p("computed.paper")}
        symbols={[
          a,
          b,
          c,
          symbol("L", "L", "m"),
          symbol("T", "T", "s"),
          w.theta,
          w.rho,
          w.g,
          symbol("R", "R", "m"),
          w.gamma,
          symbol("e", "e", "kg/(m²·s)"),
          symbol(String.raw`\varphi`, "phi"),
          symbol("d", "d", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \begin{aligned} c\,(h_1 + h_2)\,t = &-h_1\ln\left(1 - \frac{h}{h_1}\right) \\ &- h_2\ln\left(1 + \frac{h}{h_2}\right) \end{aligned} \\ h_1 h_2 = \frac{a}{c} \\ h_2 - h_1 = \frac{b}{c} \end{gathered}`}
        reads={p("computed.solved")}
        symbols={[w.t, w.h, symbol("h_1", "h1", "m"), symbol("h_2", "h2", "m"), ...w.abc]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.unsure")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PapertowelTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.trade")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WidthChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.best")}</p>
      <p>{p("sweet.paper")}</p>
      <p>{p("sweet.home")}</p>
      <p>
        {p("sweet.tree")} <TextLink href={exhibitEntry("tree").path}>{t("experiments.exhibits.tree.title")}</TextLink>
      </p>
      <p>
        {p("sweet.pen")}{" "}
        <TextLink href={exhibitEntry("chromatography").path}>{t("experiments.exhibits.chromatography.title")}</TextLink>
      </p>
    </>
  );
}

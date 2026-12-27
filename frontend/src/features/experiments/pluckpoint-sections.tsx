/**
 * The text below the plucked and touched string's play: `PluckpointModel`, `PluckpointComputed`, `PluckpointTrick`.
 *
 * Apart from `pluckpoint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `pluckpoint-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { shareText } from "./pluckpoint-marks";
import { MirrorView } from "./pluckpoint-views";

/** The page's words and its symbols, which the checks' formulas share. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.pluckpoint.${key}`, o),
    symbol: (tex: string, key: string, unit?: string) => ({
      tex,
      meaning: t(`experiments.checks.symbols.pluckpoint_${key}`),
      unit,
    }),
  };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function PluckpointModel() {
  const { p, symbol } = useWords();
  const n = symbol("n", "n");
  const f1 = symbol("f_1", "f1", "Hz");
  const gamma = symbol(String.raw`\gamma_n`, "gamma", "1/s");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} a_n &= \frac{2h\,\sin(n\pi\beta)}{n^2\pi^2\,\beta(1-\beta)} \\ F_n &= T\,\frac{n\pi}{L}\,a_n \end{aligned}`}
        reads={p("model.pluck")}
        symbols={[
          symbol("a_n", "a", "m"),
          symbol("F_n", "F", "N"),
          n,
          symbol(String.raw`\beta`, "beta"),
          symbol("h", "h", "m"),
          symbol("T", "T", "N"),
          symbol("L", "L", "m"),
        ]}
      />
      <p>
        {p("model.to_pluck")} <ExhibitLink to="pluck" />
      </p>
      <p>{p("model.finger")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \gamma_n &= \frac{R}{\mu L}\,\sin^2(n\pi\varphi) \\ &= 2g f_1\,\sin^2(n\pi\varphi) \\ R &= g\sqrt{T\mu} \end{aligned}`}
        reads={p("model.damping")}
        symbols={[
          gamma,
          symbol("R", "R", "N·s/m"),
          symbol(String.raw`\mu`, "mu", "kg/m"),
          symbol(String.raw`\varphi`, "phi"),
          symbol("g", "g"),
          f1,
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`F_n(t) = F_n\,e^{-n t/\tau}\,e^{-\gamma_n t_F}`}
        reads={p("model.level")}
        symbols={[symbol("t", "t", "s"), symbol(String.raw`\tau`, "tau", "s"), symbol("t_F", "tF", "s"), gamma]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \beta = \frac{p}{e}, \quad \varphi = \frac{q}{d} \\ f = d\,f_1 \quad (e \nmid d) \end{gathered}`}
        reads={p("model.rule")}
        symbols={[symbol("e", "e"), symbol("d", "d"), symbol(String.raw`p,\,q`, "pq"), symbol("f", "f", "Hz"), f1]}
      />
      <p>{p("model.examples")}</p>
      <p>{p("model.beside")}</p>
    </>
  );
}

export function PluckpointComputed() {
  const { p, symbol } = useWords();
  const n = symbol("n", "n");
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot q_n &+ 2\Big(\frac{n}{\tau} + \gamma_n\Big)\,\dot q_n \\ &+ (2\pi n f_1)^2\,q_n = 0 \end{aligned}`}
        reads={p("computed.mode")}
        symbols={[
          symbol("q_n", "q", "m"),
          n,
          symbol(String.raw`\tau`, "tau", "s"),
          symbol(String.raw`\gamma_n`, "gamma", "1/s"),
          symbol("f_1", "f1", "Hz"),
        ]}
      />
      <Equation
        tex={String.raw`y(x,t) = \sum_{n=1}^{16} q_n(t)\,\sin\frac{n\pi x}{L}`}
        reads={p("computed.sum")}
        symbols={[symbol("y", "y", "m"), symbol("x", "x", "m"), symbol("L", "L", "m"), symbol("q_n", "q", "m")]}
      />
      <p>{p("computed.exact")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PluckpointTrick({ at }: { at: number }) {
  const { p } = useWords();
  const locale = useLocale();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <MirrorView at={at} />
        <figcaption className="text-center text-caption text-muted">
          {p("sweet.caption", { at: shareText(at, locale) })}
        </figcaption>
      </figure>
      <p>{p("sweet.helmholtz")}</p>
      <p>{p("sweet.play")}</p>
      <p>
        {p("sweet.to_timbre")} <ExhibitLink to="timbre" />
      </p>
    </>
  );
}

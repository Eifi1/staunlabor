/**
 * The text below the clarinet's play: `ClarinetModel`, `ClarinetComputed`, `ClarinetTrick`.
 *
 * Apart from `clarinet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `clarinet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TonesView } from "./clarinet-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.clarinet.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.clarinet.${key}`), symbol };
}

const DP = String.raw`\Delta p`;

/** The tubes' tones, and why the cone is no clarinet. */
function TubeEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`f_n = \frac{n\,c}{2L}, \qquad n = 1, 2, 3, \dots`}
        reads={p("model.open")}
        symbols={[symbol("f_n", "fn", "Hz"), symbol("n", "n"), symbol("c", "c", "m/s"), symbol("L", "L", "m")]}
      />
      <Equation
        tex={String.raw`f_n = \frac{(2n - 1)\,c}{4L}, \qquad n = 1, 2, 3, \dots`}
        reads={p("model.closed")}
        symbols={[symbol("f_n", "fn", "Hz")]}
      />
      <Equation
        tex={String.raw`P(r) \propto \frac{\sin(2\pi f_n r/c)}{r}`}
        reads={p("model.cone")}
        symbols={[symbol("P(r)", "P", "Pa"), symbol("r", "r", "m")]}
      />
      <p>{p("model.real")}</p>
    </>
  );
}

/** The reed as a valve. */
function ReedEquation() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.reed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u = \zeta\,(1 - ${DP})\sqrt{${DP}} \\ ${DP} = \gamma - p \end{gathered}`}
        reads={p("model.flow")}
        symbols={[
          symbol("u", "u"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol(DP, "dp"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol("p", "p"),
        ]}
      />
    </>
  );
}

export function ClarinetModel() {
  const { t, p } = useWords();
  const links = [
    ["pipes", "to_pipes"],
    ["timbre", "to_timbre"],
  ] as const;
  return (
    <>
      <TubeEquations />
      <ReedEquation />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ClarinetComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} p^-(t) = -\lambda\,p^+\!\left(t - \frac{2L}{c}\right) \\ \lambda = e^{-2\alpha L} \end{gathered}`}
        reads={p("computed.back")}
        symbols={[
          symbol("p^+", "p_out"),
          symbol("p^-", "p_back"),
          symbol(String.raw`\lambda`, "lambda"),
          symbol(String.raw`\alpha`, "alpha", "1/m"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \gamma_0 = \tfrac{1}{9}\left(s + \sqrt{3 + s^2}\right)^2 \\ s = \frac{\tanh(\alpha L)}{\zeta} \end{gathered}`}
        reads={p("computed.least")}
        symbols={[symbol(String.raw`\gamma_0`, "gamma0"), symbol("s", "s")]}
      />
      <p>{p("computed.rounding")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ClarinetTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.laps")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TonesView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.gaps")}</p>
      <p>{p("sweet.cone")}</p>
      <p>{p("sweet.reed")}</p>
      <p>{p("sweet.soft")}</p>
    </>
  );
}

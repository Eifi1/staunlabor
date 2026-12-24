/**
 * The text below the play of the egg in the sheet: `EggcatchModel`, `EggcatchComputed`, `EggcatchTrick`.
 *
 * Apart from `eggcatch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `eggcatch-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./eggcatch-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/eggcatch";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.eggcatch.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.eggcatch.${key}`), symbol };
}

export function EggcatchModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tfrac12\,m\,v^2 = \tfrac{n}{2}\,F\,s \ \Rightarrow\ F = \frac{m\,v^2}{n\,s}`}
        reads={p("model.energy")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
          symbol("F", "F", "N"),
          symbol("s", "s", "m"),
          symbol("n", "n"),
        ]}
      />
      <p>{p("model.speed")}</p>
      <Equation
        tex={String.raw`m\,v = \int_0^{T} F(t)\,\mathrm{d}t`}
        reads={p("model.momentum")}
        symbols={[symbol("F(t)", "Ft", "N"), symbol("t", "t", "s"), symbol("T", "T", "s")]}
      />
      <p>{p("model.shell_intro")}</p>
      <Equation
        tex={String.raw`E = \frac{F_\mathrm{B}^2}{2\,k}, \qquad k = \frac{F_\mathrm{B}}{\Delta}`}
        reads={p("model.shell")}
        symbols={[
          symbol("E", "E", "J"),
          symbol(String.raw`F_\mathrm{B}`, "FB", "N"),
          symbol("k", "k", "N/m"),
          symbol(String.raw`\Delta`, "D", "m"),
        ]}
      />
      <p>{p("model.spread")}</p>
      {(["brakes", "bungee"] as const).map((near) => (
        <p key={near}>
          {p(`model.${near}`)}{" "}
          <TextLink href={exhibitEntry(near).path}>{t(`experiments.exhibits.${near}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function EggcatchComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{F^2}{k} + n\,F\,s = m\,v^2 \\ F = \frac{2\,m\,v^2}{n\,s + \sqrt{n^2 s^2 + 4\,m\,v^2/k}} \end{gathered}`}
        reads={p("computed.force")}
        symbols={[symbol("F", "F", "N"), symbol("k", "k", "N/m"), symbol("n", "n"), symbol("s", "s", "m")]}
      />
      <Equation
        tex={String.raw`m\,\frac{\mathrm{d}^2x}{\mathrm{d}t^2} = -F(x)`}
        reads={p("computed.motion")}
        symbols={[symbol("x", "x", "m"), symbol("F(x)", "Fx", "N"), symbol("t", "t", "s")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function EggcatchTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.hands")}</p>
      <p>{p("sweet.record")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}

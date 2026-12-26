/**
 * The text below the play of the magnet that shoots: `GaussgunModel`, `GaussgunComputed`, `GaussgunTrick`.
 *
 * Apart from `gaussgun-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `gaussgun-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BlowView } from "./gaussgun-views";
import type { Setup } from "./simulate/gaussgun";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.gaussgun.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.gaussgun.${key}`), symbol };
}

export function GaussgunModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.in_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} K_1 = K_0 + U_n \\ v_1 = \sqrt{2\,K_1/M} \end{gathered}`}
        reads={p("model.in")}
        symbols={[
          symbol("K_0", "K0", "J"),
          symbol("K_1", "K1", "J"),
          symbol("U_n", "Un", "J"),
          symbol("n", "n"),
          symbol("v_1", "v1", "m/s"),
          symbol("M", "M", "kg"),
        ]}
      />
      <p>{p("model.wells")}</p>
      <p>{p("model.through_intro")}</p>
      <Equation
        tex={String.raw`\eta = 0.61 - 0.024\,(n + m + 1)`}
        reads={p("model.through")}
        symbols={[symbol(String.raw`\eta`, "eta"), symbol("n", "n"), symbol("m", "m")]}
      />
      <p>
        {p("model.to_cradle")}{" "}
        <TextLink href={exhibitEntry("cradle").path}>{t("experiments.exhibits.cradle.title")}</TextLink>
      </p>
      <Equation
        tex={String.raw`K = \eta\,(K_0 + U_n) - U_{m-1}`}
        reads={p("model.out")}
        symbols={[
          symbol("K", "K", "J"),
          symbol(String.raw`\eta`, "eta"),
          symbol("K_0", "K0", "J"),
          symbol("U_n", "Un", "J"),
          symbol("U_{m-1}", "Um", "J"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`W = U_n - U_{m-1}`}
        reads={p("model.hand")}
        symbols={[symbol("W", "W", "J"), symbol("U_n", "Un", "J"), symbol("U_{m-1}", "Um", "J")]}
      />
      <p>{p("model.momentum")}</p>
    </>
  );
}

export function GaussgunComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} U(x) = U_n\,(x_0/x)^6 \\ v(x) = \sqrt{\frac{2\,(K_0 + U(x))}{M}} \\ t = \int \frac{\mathrm{d}x}{v(x)} \end{gathered}`}
        reads={p("computed.way")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("x_0", "x0", "m"),
          symbol("U(x)", "Ux", "J"),
          symbol("U_n", "Un", "J"),
          symbol("K_0", "K0", "J"),
          symbol("v(x)", "vx", "m/s"),
          symbol("M", "M", "kg"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.sum")}</p>
      <Equation
        tex={String.raw`\begin{gathered} K_{i+1} = \eta\,(K_i + U_n) - U_{m-1} \\ K_\infty = \frac{\eta\,U_n - U_{m-1}}{1 - \eta} \end{gathered}`}
        reads={p("computed.stages")}
        symbols={[
          symbol("K_i", "Ki", "J"),
          symbol(String.raw`K_\infty`, "Kinf", "J"),
          symbol(String.raw`\eta`, "eta"),
          symbol("U_n", "Un", "J"),
          symbol("U_{m-1}", "Um", "J"),
        ]}
      />
      <p>{p("computed.source")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GaussgunTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.near_far")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <BlowView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("blow.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.second")}</p>
      <p>{p("sweet.hand")}</p>
    </>
  );
}

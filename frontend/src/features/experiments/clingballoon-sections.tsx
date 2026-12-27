/**
 * The text below the balloon's play: `ClingballoonModel`, `ClingballoonComputed`, `ClingballoonTrick`.
 *
 * Apart from `clingballoon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `clingballoon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ForcesView, GapChart } from "./clingballoon-views";
import { exhibitEntry } from "./exhibits";
import { figures, type Balloon } from "./simulate/clingballoon";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.clingballoon.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.clingballoon.${key}`), symbol };
}

export function ClingballoonModel() {
  const { p, symbol } = useWords();
  const [F, W] = [symbol("F", "F", "N"), symbol("W", "W", "N")];
  return (
    <>
      <p>{p("model.wall")}</p>
      <Equation
        tex={String.raw`K = \frac{\varepsilon - 1}{\varepsilon + 1}`}
        reads={p("model.image")}
        symbols={[symbol("K", "K"), symbol(String.raw`\varepsilon`, "eps")]}
      />
      <p>{p("model.pull_intro")}</p>
      <Equation
        tex={String.raw`F = K\,\frac{\sigma^2}{2\,\varepsilon_0}\,\pi a^2\,S`}
        reads={p("model.pull")}
        symbols={[
          F,
          symbol("K", "K"),
          symbol(String.raw`\sigma`, "sigma", "C/m²"),
          symbol(String.raw`\varepsilon_0`, "eps0", "F/m"),
          symbol("a", "a", "m"),
          symbol("S", "S"),
        ]}
      />
      <p>{p("model.balance_intro")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ForcesView />
        <figcaption className="text-center text-caption text-muted">{p("model.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\begin{gathered} F \cdot R\,\theta = W \cdot R \\ \theta = \frac{W}{F} \end{gathered}`}
        reads={p("model.balance")}
        symbols={[F, symbol("R", "R", "m"), symbol(String.raw`\theta`, "theta", "rad"), W]}
      />
      <p>{p("model.falls")}</p>
      <p>{p("model.friction")}</p>
    </>
  );
}

export function ClingballoonComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.gap_intro")}</p>
      <Equation
        tex={String.raw`d = \frac{\tfrac{1}{2}a^2 + (R\,\theta)^2}{2R}`}
        reads={p("computed.gap")}
        symbols={[
          symbol("d", "d", "m"),
          symbol("a", "a", "m"),
          symbol("R", "R", "m"),
          symbol(String.raw`\theta`, "theta", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} S = h\int_0^2 \frac{o(s)\,s}{(s^2 + h^2)^{3/2}}\,\mathrm{d}s \\ h = \frac{2d}{a} \end{gathered}`}
        reads={p("computed.share")}
        symbols={[
          symbol("S", "S"),
          symbol("h", "h"),
          symbol("s", "s"),
          symbol("o(s)", "o"),
          symbol("d", "d", "m"),
          symbol("a", "a", "m"),
        ]}
      />
      <p>{p("computed.leak_intro")}</p>
      <Equation
        tex={String.raw`\sigma(t) = \sigma_0 \cdot 2^{-t/T}`}
        reads={p("computed.leak")}
        symbols={[
          symbol(String.raw`\sigma(t)`, "sigma_t", "C/m²"),
          symbol(String.raw`\sigma_0`, "sigma_0", "C/m²"),
          symbol("t", "t", "min"),
          symbol("T", "T", "min"),
        ]}
      />
      <p>{p("computed.unknown")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ClingballoonTrick({ balloon }: { balloon: Balloon | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {balloon && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <GapChart balloon={balloon} shown={figures(balloon)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.close")}</p>
      <p>{p("sweet.early")}</p>
      <p>{p("sweet.home")}</p>
      <p>
        {p("sweet.water")}{" "}
        <TextLink href={exhibitEntry("polarwater").path}>{t("experiments.exhibits.polarwater.title")}</TextLink>
      </p>
    </>
  );
}

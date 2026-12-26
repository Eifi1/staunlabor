/**
 * The text below the summer smog's play: `SmogModel`, `SmogComputed`, `SmogTrick`.
 *
 * Apart from `smog-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `smog-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Smog } from "./simulate/smog";
import { NoxChart } from "./smog-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.smog.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.smog.${key}`),
    symbol,
    ozone: symbol(String.raw`[\mathrm{O_3}]`, "O3", "ppb"),
    no2: symbol(String.raw`[\mathrm{NO_2}]`, "NO2", "ppb"),
    no: symbol(String.raw`[\mathrm{NO}]`, "NO", "ppb"),
    splits: symbol("j", "j", "1/s"),
    meets: symbol("k", "k", "1/(ppb·s)"),
    exhaust: symbol("N", "N", "ppb"),
    height: symbol("h", "h", "°"),
  };
}

export function SmogModel() {
  const { p, symbol, ozone, no2, no, splits, meets, exhaust } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`j\,[\mathrm{NO_2}] = k\,[\mathrm{NO}]\,[\mathrm{O_3}]`}
        reads={p("model.balance")}
        symbols={[splits, no2, meets, no, ozone]}
      />
      <Equation
        tex={String.raw`[\mathrm{O_3}] + [\mathrm{NO_2}] = R + \tfrac{N}{10}`}
        reads={p("model.sum")}
        symbols={[ozone, no2, symbol("R", "R", "ppb"), exhaust]}
      />
      <p>{p("model.smog")}</p>
      <p>{p("model.afternoon")}</p>
    </>
  );
}

export function SmogComputed() {
  const { p, symbol, splits, meets, exhaust, height } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} x^2 + (N - S + a)\,x - a\,S = 0 \\ a = \frac{j}{k} \end{gathered}`}
        reads={p("computed.root")}
        symbols={[symbol("x", "x", "ppb"), exhaust, symbol("S", "S", "ppb"), symbol("a", "a", "ppb"), splits, meets]}
      />
      <Equation
        tex={String.raw`\begin{gathered} j = B_1 G - B_2 G^2 \\ G = s\,G_0 \sin h\; e^{-0.059/\sin h} \end{gathered}`}
        reads={p("computed.light")}
        symbols={[
          splits,
          symbol("G", "G", "W/m²"),
          symbol("B_1", "B1", "m²/(W·s)"),
          symbol("B_2", "B2", "m⁴/(W²·s)"),
          symbol("s", "s"),
          symbol("G_0", "G0", "W/m²"),
          height,
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \sin h ={}& \sin\varphi \sin\delta \\ & + \cos\varphi \cos\delta \cos\tau \end{aligned}`}
        reads={p("computed.sun")}
        symbols={[
          height,
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\delta`, "delta", "°"),
          symbol(String.raw`\tau`, "tau", "°"),
        ]}
      />
      <p>{p("computed.settled")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SmogTrick({ smog }: { smog: Smog | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {smog && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <NoxChart smog={smog} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.sun")}</p>
      <p>{p("sweet.country")}</p>
      <p>{p("sweet.measured")}</p>
      <p>
        {p("sweet.shield")}{" "}
        <TextLink href={exhibitEntry("ozone").path}>{t("experiments.exhibits.ozone.title")}</TextLink>
      </p>
    </>
  );
}

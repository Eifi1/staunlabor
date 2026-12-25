/**
 * The text below the play of the safe three of five open: `SecretshareModel`, `SecretshareComputed`, `SecretshareTrick`.
 *
 * Apart from `secretshare-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `secretshare-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { FanView } from "./secretshare-views";

/** The page's words, and an equation's symbol with its meaning. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.secretshare.symbols.${key}`) });
  return { t, p: (key: string) => t(`experiments.secretshare.${key}`), symbol };
}

export function SecretshareModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["padlock", "to_padlock"],
    ["keys", "to_keys"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`y = \left(S + a_1 x + a_2 x^2\right) \bmod p`}
        reads={p("model.share")}
        symbols={[
          symbol("y", "y"),
          symbol("x", "x"),
          symbol("S", "S"),
          symbol("a_1, a_2", "a"),
          symbol("p", "p"),
          symbol(String.raw`\bmod`, "mod"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} S = \Bigl(\; & y_1\,\tfrac{x_2\,x_3}{(x_2-x_1)(x_3-x_1)} \\ +\; & y_2\,\tfrac{x_1\,x_3}{(x_1-x_2)(x_3-x_2)} \\ +\; & y_3\,\tfrac{x_1\,x_2}{(x_1-x_3)(x_2-x_3)} \Bigr) \bmod p \end{aligned}`}
        reads={p("model.open")}
        symbols={[symbol("S", "S"), symbol("x_1, x_2, x_3", "xs"), symbol("y_1, y_2, y_3", "ys"), symbol("p", "p")]}
      />
      <Equation
        tex={String.raw`S' = \left(S + c\,x_1 x_2\right) \bmod p`}
        reads={p("model.two")}
        symbols={[symbol("S'", "S2"), symbol("S", "S"), symbol("c", "c"), symbol("x_1, x_2", "xs2"), symbol("p", "p")]}
      />
      <p>{p("model.plain")}</p>
      <Equation
        tex={String.raw`\begin{gathered} N = \binom{n}{k-1} \\ K = \binom{n-1}{k-1} \end{gathered}`}
        reads={p("model.locks")}
        symbols={[
          symbol("N", "N"),
          symbol("K", "K"),
          symbol("n", "n"),
          symbol("k", "k"),
          symbol(String.raw`\tbinom{n}{k}`, "binom"),
        ]}
      />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SecretshareComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.way")}</p>
      <Equation
        tex={String.raw`b \cdot b^{\,p-2} \bmod p = 1`}
        reads={p("computed.divide")}
        symbols={[symbol("b", "b"), symbol("p", "p")]}
      />
      <p>{p("computed.example")}</p>
      <p>{p("computed.count")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SecretshareTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.fan")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FanView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.roll")}</p>
      <p>{p("sweet.use")}</p>
    </>
  );
}

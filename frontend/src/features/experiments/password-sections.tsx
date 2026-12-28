/**
 * The text below the passwords' play: `PasswordModel`, `PasswordComputed`, `PasswordTrick`.
 *
 * Apart from `password-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `password-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PiecesView } from "./password-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.password.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.password.${key}`),
    symbol,
    count: symbol("Z", "Z"),
    set: symbol("N", "N"),
    length: symbol("L", "L"),
    bits: symbol("H", "H", "bit"),
  };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function PasswordModel() {
  const { p, symbol, count, set, length, bits } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation tex="Z = N^L" reads={p("model.count")} symbols={[count, set, length]} />
      <Equation
        tex={String.raw`H = \log_2 Z = L \log_2 N`}
        reads={p("model.bits")}
        symbols={[bits, count, length, set]}
      />
      <p>{p("model.time_intro")}</p>
      <Equation
        tex={String.raw`t = \frac{Z}{2\,v}`}
        reads={p("model.time")}
        symbols={[symbol("t", "t", "s"), count, symbol("v", "v", "1/s")]}
      />
      <p>{p("model.habit_intro")}</p>
      <Equation
        tex={String.raw`Z = 7776 \cdot 2 \cdot 10^d \cdot 32`}
        reads={p("model.habit")}
        symbols={[count, symbol("d", "d")]}
      />
    </>
  );
}

export function PasswordComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <p>{p("computed.rates")}</p>
      <Linked text={p("computed.hashing")} exhibit="hashing" />
      <p>{p("computed.people")}</p>
      <p>{p("computed.login")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PasswordTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.pieces")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PiecesView />
        <figcaption className="text-center text-caption text-muted">{p("pieces.caption")}</figcaption>
      </figure>
      <p>{p("sweet.longer")}</p>
      <p>{p("sweet.lot")}</p>
      <Linked text={p("sweet.entropy")} exhibit="entropy" />
      <Linked text={p("sweet.lock")} exhibit="numberlock" />
    </>
  );
}

/**
 * The text below the play of the last match: `NimModel` (the groups, the nim-sum, why one good
 * move is always there or never, and the last match that loses), `NimComputed` (how many starts are
 * lost, and who only guesses) and `NimTrick`.
 *
 * Apart from `nim-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the game, `nim-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./nim-views";

const OTHERS: readonly Exhibit[] = ["hamming", "bridges", "maze"];

export function NimModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.nim.model.${key}`);
  const s = (key: string) => t(`experiments.nim.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex="h = 8\,h_8 + 4\,h_4 + 2\,h_2 + h_1"
        reads={m("groups")}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: "h_8, h_4, h_2, h_1", meaning: s("digits") },
        ]}
      />
      <Equation
        tex={String.raw`X = a \oplus b \oplus c \oplus d`}
        reads={m("sum")}
        symbols={[
          { tex: "X", meaning: s("X") },
          { tex: "a, b, c, d", meaning: s("heaps") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
        ]}
      />
      <p>{m("leaving")}</p>
      <Equation
        tex={String.raw`h' = h \oplus X < h`}
        reads={m("move")}
        symbols={[
          { tex: "h'", meaning: s("after") },
          { tex: "h", meaning: s("h") },
          { tex: "X", meaning: s("X") },
        ]}
      />
      <p>{m("so")}</p>
      <p>{m("misere")}</p>
      <p>{m("history")}</p>
      <p>{m("beyond")}</p>
      <p>
        {m("others")}{" "}
        {OTHERS.map((exhibit, k) => (
          <span key={exhibit}>
            {k > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function NimComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.nim.computed.${key}`);
  const s = (key: string) => t(`experiments.nim.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`S = \frac{(2^{n-1} - 1)(2^n - 1)}{3}`}
        reads={c("count")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{2^{n-1} - 1}{2^{n-1}\,(2^n + 1)}`}
        reads={c("share")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`W = \frac{1}{Z}\sum_{i=1}^{Z} W_i`}
        reads={c("guess")}
        symbols={[
          { tex: "W", meaning: s("W") },
          { tex: "Z", meaning: s("Z") },
          { tex: "W_i", meaning: s("Wi") },
        ]}
      />
      <p>{c("reply")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function NimTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.nim.sweet.trick")}</p>
      <div className="mx-auto w-full max-w-2xl">
        <TrickView />
      </div>
      <p>{t("experiments.nim.sweet.answer")}</p>
    </>
  );
}

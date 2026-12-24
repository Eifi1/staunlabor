/**
 * The text below the play on an error that gives itself away: `HammingModel`, `HammingComputed`, `HammingTrick`.
 *
 * Apart from `hamming-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hamming-views.tsx` the
 * drawings. The check digits' numbers are the port's (`cousins`).
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./hamming-views";
import { cousins, POSITIONS, receive } from "./simulate/hamming";

/** One parity bit, Hamming's three checks, the checking number and how few checks it takes. */
function CodeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hamming.model.${key}`);
  const s = (key: string) => t(`experiments.hamming.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`c = d_1 \oplus d_2 \oplus \cdots \oplus d_m`}
        reads={m("parity")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "d_i", meaning: s("di") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
        ]}
      />
      <p>{m("checks_intro")}</p>
      <Equation
        tex={String.raw`p_1 = d_1 \oplus d_2 \oplus d_4, \qquad p_2 = d_1 \oplus d_3 \oplus d_4, \qquad p_4 = d_2 \oplus d_3 \oplus d_4`}
        reads={m("checks")}
        symbols={[
          { tex: "p_c", meaning: s("pc") },
          { tex: String.raw`d_1 \dots d_4`, meaning: s("d14") },
        ]}
      />
      <p>{m("checks_numbers")}</p>
      <Equation
        tex={String.raw`z_c = \bigoplus_{i \,:\, i \,\&\, c \,\ne\, 0} r_i, \qquad s = 4\,z_4 + 2\,z_2 + z_1`}
        reads={m("syndrome")}
        symbols={[
          { tex: "r_i", meaning: s("ri") },
          { tex: "z_c", meaning: s("zc") },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\&`, meaning: s("and") },
        ]}
      />
      <p>{m("syndrome_numbers")}</p>
      <Equation
        tex={String.raw`2^k \ge m + k + 1`}
        reads={m("bound")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("bound_numbers")}</p>
      <p>{m("two")}</p>
      <Equation
        tex={String.raw`p_8 = r_1 \oplus r_2 \oplus \cdots \oplus r_7`}
        reads={m("extra")}
        symbols={[{ tex: "p_8", meaning: s("p8") }]}
      />
      <p>{m("extra_numbers")}</p>
    </>
  );
}

/** The chances on a noisy line, and the cousins: an ISBN's and an IBAN's check. */
function LineEquations() {
  const { t } = useTranslation();
  const m = (key: string, o?: Record<string, string>) => t(`experiments.hamming.model.${key}`, o);
  const s = (key: string) => t(`experiments.hamming.symbols.${key}`);
  const c = cousins();
  return (
    <>
      <Equation
        tex={String.raw`P = (1-p)^7 + 7p\,(1-p)^6 = 1 - \sum_{r=2}^{7} \binom{7}{r}\, p^r (1-p)^{7-r}, \qquad P_0 = (1-p)^4`}
        reads={m("chance")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "P", meaning: s("P") },
          { tex: "P_0", meaning: s("P0") },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\binom{7}{r}`, meaning: s("binom") },
        ]}
      />
      <p>{m("chance_numbers")}</p>
      <p>{m("cousins_intro")}</p>
      <Equation
        tex={String.raw`x_{13} = \big(10 - (x_1 + 3x_2 + x_3 + 3x_4 + \cdots + 3x_{12}) \bmod 10\big) \bmod 10`}
        reads={m("isbn")}
        symbols={[
          { tex: "x_i", meaning: s("xi") },
          { tex: String.raw`\bmod`, meaning: s("mod") },
        ]}
      />
      <p>
        {m("isbn_numbers", { sum: String(c.isbn_sum), digit: String(c.isbn_digit), swapped: String(c.swapped_digit) })}
      </p>
      <Equation tex={String.raw`N \bmod 97 = 1`} reads={m("iban")} symbols={[{ tex: "N", meaning: s("N") }]} />
      <p>{m("iban_numbers", { iban: String(c.iban), swapped: String(c.iban_swapped) })}</p>
    </>
  );
}

export function HammingModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.hamming.model.intro")}</p>
      <CodeEquations />
      <LineEquations />
    </>
  );
}

export function HammingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hamming.computed.${key}`);
  const s = (key: string) => t(`experiments.hamming.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`P(A) = \sum_{e \in A} p^{\,|e|}\,(1-p)^{\,n-|e|}`}
        reads={c("sum")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "e", meaning: s("e") },
          { tex: "|e|", meaning: s("w") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("line")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick, for the word as the play left it: the position its checking number names, the circles odd. */
export function HammingTrick({ received }: { received: readonly number[] }) {
  const { t } = useTranslation();
  // Before the start has come, no word yet: nothing named.
  const heard = received.length >= POSITIONS ? receive(received.slice(0, POSITIONS)) : null;
  return (
    <>
      <p>{t("experiments.hamming.sweet.trick")}</p>
      <p>{t("experiments.hamming.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView named={heard?.syndrome ?? 0} odd={heard?.circles ?? [0, 0, 0]} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.hamming.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}

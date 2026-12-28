/**
 * The text below the play of a text's fingerprint: `HashingModel`, `HashingComputed`, `HashingTrick`.
 *
 * Apart from `hashing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `hashing-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HashingRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrailView } from "./hashing-views";
import { look, sweep } from "./simulate/hashing";

/** The page's words, and an equation's symbol with its meaning. No symbol here has a unit but bits, which its meaning names. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.hashing.symbols.${key}`) });
  const p = (key: string, words?: Record<string, string>) => t(`experiments.hashing.${key}`, words);
  return { p, symbol };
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

/** What one round does. */
function RoundEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} T_1 = {} & h + \Sigma_1(e) + \mathrm{Ch}(e,f,g) \\ & + K_t + W_t \\ T_2 = {} & \Sigma_0(a) + \mathrm{Maj}(a,b,c) \\ A = {} & T_1 + T_2, \quad E = d + T_1 \end{aligned}`}
        reads={p("model.round")}
        symbols={[
          symbol("a,\\,\\ldots,\\,h", "words"),
          symbol("A,\\ E", "fresh"),
          symbol("W_t", "wt"),
          symbol("K_t", "kt"),
          symbol("\\mathrm{Ch}", "ch"),
          symbol("\\mathrm{Maj}", "maj"),
          symbol("T_1,\\ T_2", "sums"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Sigma_0(a) &= a^{\circlearrowright 2} \oplus a^{\circlearrowright 13} \oplus a^{\circlearrowright 22} \\ \Sigma_1(e) &= e^{\circlearrowright 6} \oplus e^{\circlearrowright 11} \oplus e^{\circlearrowright 25} \end{aligned}`}
        reads={p("model.turns")}
        symbols={[symbol("a^{\\circlearrowright n}", "turned"), symbol("\\oplus", "xor")]}
      />
    </>
  );
}

export function HashingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <p>{p("model.words")}</p>
      <RoundEquations />
      <p>{p("model.spread")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \bar{n} &= 256 \cdot \tfrac12 = 128 \\ s &= \sqrt{256 \cdot \tfrac12 \cdot \tfrac12} = 8 \end{aligned}`}
        reads={p("model.half")}
        symbols={[symbol("\\bar{n}", "nbar"), symbol("s", "s")]}
      />
      <p>{p("model.exist")}</p>
      <Equation
        tex={String.raw`N_1 = 2^b`}
        reads={p("model.match")}
        symbols={[symbol("N_1", "n1"), symbol("b", "b")]}
      />
      <Equation
        tex={String.raw`N_2 \approx \sqrt{\frac{\pi}{2}\,2^b} + \frac23`}
        reads={p("model.twins")}
        symbols={[symbol("N_2", "n2"), symbol("b", "b")]}
      />
      <p>{p("model.whole")}</p>
      <p>{p("model.older")}</p>
      <Linked text={p("model.link_birthday")} exhibit="birthday" />
    </>
  );
}

export function HashingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.block")}</p>
      <p>{p("computed.look")}</p>
      <Equation
        tex={String.raw`\begin{aligned} n_r = \sum_{i=0}^{7} \mathrm{ones}\big( & (H_i + x_i) \\ {} \oplus {} & (H_i + y_i)\big) \end{aligned}`}
        reads={p("computed.count")}
        symbols={[
          symbol("n_r", "nr"),
          symbol("x_i,\\ y_i", "xy"),
          symbol("H_i", "hi"),
          symbol("\\mathrm{ones}", "ones"),
          symbol("\\oplus", "xor"),
        ]}
      />
      <p>{p("computed.search")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** Every bit of the reader's text flipped once, in one sentence; nothing for a text without a letter. */
function SweepLine({ text }: { text: string }) {
  const { p } = useWords();
  const locale = useLocale();
  const counted = useMemo(() => sweep(text), [text]);
  if (!counted) return null;
  return (
    <p>
      {p("sweet.sweep", {
        flips: String(counted.flips),
        low: String(counted.low),
        high: String(counted.high),
        mean: formatNumber(counted.mean, 1, locale),
      })}
    </p>
  );
}

/** The trick, for the texts and the round the play has. */
export function HashingTrick({ setup }: { setup: HashingRequest | null }) {
  const { p } = useWords();
  const trail = useMemo(() => (setup ? look(setup).trail : []), [setup]);
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrailView trail={trail} rounds={setup?.rounds ?? 0} />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <SweepLine text={setup?.text ?? ""} />
      <p>{p("sweet.trust")}</p>
      <p>{p("sweet.passwords")}</p>
      <Linked text={p("sweet.link_barcode")} exhibit="barcode" />
      <Linked text={p("sweet.link_blockchain")} exhibit="blockchain" />
    </>
  );
}

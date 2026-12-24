/**
 * The text below the key exchange's play: `KeysModel`, `KeysComputed`, `KeysTrick`.
 *
 * Apart from `keys-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `keys-duel.tsx` the
 * larger primes and `keys-views.tsx` the drawings, two of which stand here.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { JumpView, PaintView } from "./keys-views";

export function KeysModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.keys.model.${key}`);
  const s = (key: string) => t(`experiments.keys.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`A = g^a \bmod p, \qquad B = g^b \bmod p`}
        reads={m("call")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "g", meaning: s("g") },
          { tex: "a, b", meaning: s("ab") },
          { tex: "A, B", meaning: s("AB") },
          { tex: String.raw`\bmod`, meaning: s("mod") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} K &= B^a \bmod p = g^{ba} \bmod p \\ &= A^b \bmod p = g^{ab} \bmod p \end{aligned}`}
        reads={m("key")}
        symbols={[{ tex: "K", meaning: s("K") }]}
      />
      <Equation
        tex={String.raw`g^x \bmod p = A \quad\Rightarrow\quad K = B^x \bmod p`}
        reads={m("listener")}
        symbols={[{ tex: "x", meaning: s("x") }]}
      />
      <Equation
        tex={String.raw`g^{\operatorname{ord}(g)} \bmod p = 1, \qquad \operatorname{ord}(g) \mid p - 1`}
        reads={m("order")}
        symbols={[{ tex: String.raw`\operatorname{ord}(g)`, meaning: s("ord") }]}
      />
      <Equation
        tex={String.raw`\begin{aligned} M &= g^m \bmod p \\ K_A &= g^{am} \bmod p \\ K_B &= g^{bm} \bmod p \end{aligned}`}
        reads={m("middle")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "M", meaning: s("M") },
          { tex: "K_A, K_B", meaning: s("KAKB") },
        ]}
      />
      <p>{m("real")}</p>
      <p>{m("quantum")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function KeysComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.keys.computed.${key}`);
  const s = (key: string) => t(`experiments.keys.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`S(a) = \lfloor \log_2 a \rfloor + z(a) - 1 \le 2 \log_2 p`}
        reads={c("power")}
        symbols={[
          { tex: "S(a)", meaning: s("S") },
          { tex: "z(a)", meaning: s("z") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} A \cdot \left(g^{-s}\right)^i \bmod p &= g^j \bmod p \\ x &= i\,s + j \\ s &= \left\lceil \sqrt{p - 1}\, \right\rceil \end{aligned}`}
        reads={c("leaps")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "i", meaning: s("i") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{c("duel")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function KeysTrick({ p, g }: { p: number; g: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.keys.sweet.${key}`);
  return (
    <>
      <p>{w("paint")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PaintView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.keys.paint.caption")}</figcaption>
      </figure>
      <p>{w("jumps")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <JumpView p={p} g={g} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.keys.jumps.caption", { g: String(g), p: String(p) })}
        </figcaption>
      </figure>
      <p>{w("numbers")}</p>
    </>
  );
}

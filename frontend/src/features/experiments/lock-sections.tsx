/**
 * The text below the lock's play: `LockModel`, `LockComputed`, `LockTrick`.
 *
 * Apart from `lock-page.tsx` from the first line (the size limits): the page holds the state and
 * the play, `lock-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { LockRequest } from "@/shared/types/experiments";
import { KeysChart } from "./lock-views";

export function LockModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lock.model.${key}`);
  const s = (key: string) => t(`experiments.lock.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`a_1 = c_1,\quad a_2 = c_2,\quad \dots,\quad a_P = c_P`}
        reads={m("fits")}
        symbols={[
          { tex: "a_i", meaning: s("a") },
          { tex: "c_i", meaning: s("c") },
          { tex: "P", meaning: s("P") },
        ]}
      />
      <Equation
        tex={String.raw`D^P = 7^5 = 16\,807`}
        reads={m("all")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "P", meaning: s("P") },
        ]}
      />
      <p>{m("rule")}</p>
      <Equation
        tex={String.raw`|a_i - a_{i+1}| \le m`}
        reads={m("step")}
        symbols={[
          { tex: "a_i", meaning: s("a") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("rule_numbers")}</p>
      <p>{m("master")}</p>
      <Equation
        tex={String.raw`\begin{gathered} K = \underbrace{2 \cdot 2 \cdots 2}_{P} = 2^P \\[4pt] p = \frac{K}{N} = \frac{32}{10\,483} \approx \frac{1}{328} \end{gathered}`}
        reads={m("chance")}
        symbols={[
          { tex: "K", meaning: s("K") },
          { tex: "P", meaning: s("P") },
          { tex: "p", meaning: s("p") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("real")}</p>
    </>
  );
}

export function LockComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lock.computed.${key}`);
  const s = (key: string) => t(`experiments.lock.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} w_1(a) = 1 \\[4pt] w_{i+1}(b) = \sum_{|a - b| \le m} w_i(a) \\[4pt] N = \sum_{a=1}^{D} w_P(a) \end{gathered}`}
        reads={c("recursion")}
        symbols={[
          { tex: "w_i(a)", meaning: s("w") },
          { tex: "a, b", meaning: s("ab") },
          { tex: "m", meaning: s("m") },
          { tex: "N", meaning: s("N") },
          { tex: "D", meaning: s("D") },
          { tex: "P", meaning: s("P") },
        ]}
      />
      <Equation
        tex={String.raw`B = \log_2 \frac{N}{K}`}
        reads={c("bits")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "bit" },
          { tex: "N", meaning: s("N") },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LockTrick({ start }: { start: LockRequest | undefined }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.lock.sweet.all_at_once")}</p>
      <p>{t("experiments.lock.sweet.master")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <KeysChart depths={start.depths} step={start.step} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.lock.chart.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}

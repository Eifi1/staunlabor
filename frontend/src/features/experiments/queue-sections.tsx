/**
 * The text below the play of why one always waits: `QueueModel`,
 * `QueueComputed`, `QueueTrick`.
 *
 * Apart from `queue-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `queue-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./queue-views";

/** How busy a till is, how often how many are there, and how many that is on average. */
function OneTill() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.queue.model.${key}`);
  const s = (key: string) => t(`experiments.queue.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\varrho = \frac{\lambda\, s}{c}`}
        reads={m("busy")}
        symbols={[
          { tex: String.raw`\varrho`, meaning: s("rho") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/min" },
          { tex: "s", meaning: s("s"), unit: "min" },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \lambda\, p_{n-1} = \frac{1}{s}\, p_n \\[4pt] p_n = (1 - \varrho)\,\varrho^n \end{gathered}`}
        reads={m("balance")}
        symbols={[
          { tex: "p_n", meaning: s("pn") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/min" },
          { tex: "s", meaning: s("s"), unit: "min" },
          { tex: String.raw`\varrho`, meaning: s("rho") },
        ]}
      />
      <Equation
        tex={String.raw`L = \sum_{n=0}^{\infty} n\,p_n = \frac{\varrho}{1 - \varrho}`}
        reads={m("mean")}
        symbols={[
          { tex: "L", meaning: s("L") },
          { tex: "p_n", meaning: s("pn") },
          { tex: String.raw`\varrho`, meaning: s("rho") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`L = \lambda\, W`}
        reads={m("little")}
        symbols={[
          { tex: "L", meaning: s("L") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/min" },
          { tex: "W", meaning: s("W"), unit: "min" },
        ]}
      />
      <p>{m("little_numbers")}</p>
    </>
  );
}

/** Several tills with one line, and what the evenness of the service is worth. */
function MoreTills() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.queue.model.${key}`);
  const s = (key: string) => t(`experiments.queue.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} C = \frac{\dfrac{a^c}{c!}\,\dfrac{1}{1 - \varrho}}{\displaystyle\sum_{k=0}^{c-1} \frac{a^k}{k!} + \frac{a^c}{c!}\,\frac{1}{1 - \varrho}} \\[8pt] W_q = \frac{C\,s}{c\,(1 - \varrho)} \end{gathered}`}
        reads={m("erlang")}
        symbols={[
          { tex: "C", meaning: s("C") },
          { tex: "a", meaning: s("a") },
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\varrho`, meaning: s("rho") },
          { tex: "W_q", meaning: s("Wq"), unit: "min" },
          { tex: "s", meaning: s("s"), unit: "min" },
        ]}
      />
      <p>{m("together")}</p>
      <Equation
        tex={String.raw`L_q = \frac{\varrho^2}{2\,(1 - \varrho)}\left(1 + \frac{\sigma^2}{s^2}\right)`}
        reads={m("even")}
        symbols={[
          { tex: "L_q", meaning: s("Lq") },
          { tex: String.raw`\varrho`, meaning: s("rho") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "min" },
          { tex: "s", meaning: s("s"), unit: "min" },
        ]}
      />
      <p>{m("history")}</p>
    </>
  );
}

export function QueueModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.queue.model.intro")}</p>
      <OneTill />
      <MoreTills />
    </>
  );
}

export function QueueComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.queue.computed.${key}`);
  const s = (key: string) => t(`experiments.queue.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} z = -\frac{1}{\lambda}\,\ln(1 - u) \\[4pt] b_k = \max(a_k,\; b_{k-1} + s_{k-1}) \end{gathered}`}
        reads={c("day")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "min" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/min" },
          { tex: "u", meaning: s("u") },
          { tex: "a_k", meaning: s("ak"), unit: "min" },
          { tex: "b_k", meaning: s("bk"), unit: "min" },
          { tex: "s_k", meaning: s("sk"), unit: "min" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}p_n}{\mathrm{d}t} = \lambda\,p_{n-1} - \left(\lambda + \frac{1}{s}\right) p_n + \frac{1}{s}\,p_{n+1}`}
        reads={c("course")}
        symbols={[
          { tex: "p_n", meaning: s("pnt") },
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/min" },
          { tex: "s", meaning: s("s"), unit: "min" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function QueueTrick({ busy }: { busy: number }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.queue.sweet.lost")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView busy={busy} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.queue.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.queue.sweet.climb")}</p>
      <p>{t("experiments.queue.sweet.help")}</p>
    </>
  );
}

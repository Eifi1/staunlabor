/**
 * The text below the play on the machine of four rules: `TuringModel`,
 * `TuringComputed`, `TuringTrick`.
 *
 * Apart from `turing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `turing-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { OctagonX, Repeat } from "lucide-react";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { machines } from "./simulate/turing";
import { LapsView } from "./turing-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.turing.${part}.${key}`);
};

/** The proved records of one to five cards: the machines, the longest way, the most ones. */
const RECORDS = [
  [1, 1],
  [6, 4],
  [21, 6],
  [107, 13],
  [47_176_870, 4_098],
] as const;

function RecordsTable() {
  const r = useWords("records");
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <figure className="space-y-1">
      <div className="overflow-x-auto">
        <table className="mx-auto text-right font-mono text-micro sm:text-sm">
          <thead>
            <tr>
              <th className="pr-4 font-normal">{r("cards")}</th>
              <th className="pr-4 font-normal">{r("machines")}</th>
              <th className="pr-4 font-normal">{r("steps")}</th>
              <th className="font-normal">{r("ones")}</th>
            </tr>
          </thead>
          <tbody>
            {RECORDS.map(([steps, ones], i) => (
              <tr key={steps}>
                <td className="pr-4">{i + 1}</td>
                <td className="pr-4">{n(machines(i + 1))}</td>
                <td className="pr-4">{n(steps)}</td>
                <td>{n(ones)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="text-center text-caption text-muted">{r("caption")}</figcaption>
    </figure>
  );
}

/** How many machines there are, the longest way among them, and when a way repeats. */
function CountEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`N(n) = \big(2 \cdot 2 \cdot (n + 1)\big)^{2n} = \big(4\,(n + 1)\big)^{2n}`}
        reads={m("count")}
        symbols={[
          { tex: "N(n)", meaning: s("N") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("count_numbers")}</p>
      <Equation
        tex={String.raw`S(n) = \max_{M \in E_n} s(M)`}
        reads={m("longest")}
        symbols={[
          { tex: "S(n)", meaning: s("S") },
          { tex: "s(M)", meaning: s("sM") },
          { tex: "E_n", meaning: s("E") },
        ]}
      />
      <RecordsTable />
      <p>{m("records")}</p>
      <Equation
        tex={String.raw`\begin{gathered} q_{t+p} = q_t, \qquad x_{t+p} = x_t + d \\ b_{t+p}(x + d) = b_t(x) \end{gathered}`}
        reads={m("repeats")}
        symbols={[
          { tex: "q_t", meaning: s("q") },
          { tex: "x_t", meaning: s("x") },
          { tex: "b_t(x)", meaning: s("b") },
          { tex: "p, d", meaning: s("pd") },
        ]}
      />
      <p>{m("repeats_numbers")}</p>
    </>
  );
}

/** The champion of five cards in laps, and the six cards nobody knows the end of. */
function LapEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("laps_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} C(3k) &\to C(5k + 6) \\ C(3k + 1) &\to C(5k + 9) \\ C(3k + 2) &\to \mathrm{H} \end{aligned}`}
        reads={m("laps")}
        symbols={[
          { tex: "C(m)", meaning: s("C") },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\mathrm{H}`, meaning: s("H") },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LapsView />
        <figcaption className="text-center text-caption text-muted">{m("laps_caption")}</figcaption>
      </figure>
      <p>{m("laps_numbers")}</p>
      <Equation
        tex={String.raw`m \to \left\lfloor \tfrac{3}{2}\,m \right\rfloor, \qquad m_0 = 8`}
        reads={m("hydra")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\lfloor\;\rfloor`, meaning: s("floor") },
        ]}
      />
      <p>{m("hydra_numbers")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function TuringModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <CountEquations />
      <LapEquations />
    </>
  );
}

export function TuringComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (w, d, q_{t+1}) = \delta\big(q_t, b_t(x_t)\big) \\ b_{t+1}(x_t) = w, \qquad x_{t+1} = x_t + d \end{gathered}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "w, d", meaning: s("wd") },
          { tex: "q_t", meaning: s("q") },
          { tex: "x_t", meaning: s("x") },
          { tex: "b_t(x)", meaning: s("b") },
        ]}
      />
      <p>{c("fast")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** What the examiner says of the contrary machine, and what that then does. */
function Contrary({ says }: { says: "stops" | "runs" }) {
  const w = useWords("sweet");
  // It does the opposite of what was said of it.
  const Does = says === "stops" ? Repeat : OctagonX;
  return (
    <div className="space-y-2 rounded-lg border border-subtle bg-surface-2 p-3 text-center text-sm">
      <p>{w(`${says}.says`)}</p>
      <Does className="mx-auto size-8" aria-hidden />
      <p>{w(`${says}.does`)}</p>
      <p className="font-medium text-danger">{w("wrong")}</p>
    </div>
  );
}

/** The trick: why no machine can tell of every machine whether it stops. */
export function TuringTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("suppose")}</p>
      <p>{w("contrary")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Contrary says="stops" />
          <Contrary says="runs" />
        </div>
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("so")}</p>
      <p>{w("still")}</p>
    </>
  );
}

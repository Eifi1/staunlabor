/**
 * The text below the bicycle's speedometer: `BikecomputerModel`, `BikecomputerComputed`, `BikecomputerTrick`. The page holds
 * the state and the play, `bikecomputer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { MethodsView } from "./bikecomputer-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/bikecomputer";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bikecomputer.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The rule, and what a wrong length does to it. */
function SpeedEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`V = \frac{C'}{T}`}
        reads={m("rule")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: "C'", meaning: s("Cset"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("example")}</p>
      <Equation
        tex={String.raw`\frac{V}{v} = \frac{C'}{C}`}
        reads={m("share")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "C", meaning: s("C"), unit: "m" },
        ]}
      />
      <p>{m("tyre")}</p>
      <p>{m("tables")}</p>
    </>
  );
}

/** The silence between two clicks, and counting instead of timing. */
function WaitEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("silence")}</p>
      <Equation
        tex={String.raw`t_w = \frac{C'}{V_{\min}}`}
        reads={m("wait")}
        symbols={[
          { tex: "t_w", meaning: s("tw"), unit: "s" },
          { tex: "C'", meaning: s("Cset"), unit: "m" },
          { tex: String.raw`V_{\min}`, meaning: s("Vmin"), unit: "m/s" },
        ]}
      />
      <p>{m("lag")}</p>
      <Equation
        tex={String.raw`V = n\,\frac{C'}{G}`}
        reads={m("count")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: "n", meaning: s("n") },
          { tex: "C'", meaning: s("Cset"), unit: "m" },
          { tex: "G", meaning: s("G"), unit: "s" },
        ]}
      />
    </>
  );
}

export function BikecomputerModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("answer")}</p>
      <Linked text={m("switch")} exhibit="hall" />
      <SpeedEquations />
      <WaitEquations />
      <p>{m("real")}</p>
      <Linked text={m("gps")} exhibit="gps" />
    </>
  );
}

export function BikecomputerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("ride")}</p>
      <Equation
        tex={String.raw`\begin{gathered} s_n = \left(n - \tfrac{1}{2}\right) C \\ t_n = \frac{s_n}{v} \quad (s_n \le v\,t_b) \\ t_n = t_b + \frac{v - \sqrt{v^2 - 2a\,(s_n - v\,t_b)}}{a} \end{gathered}`}
        reads={c("reads")}
        symbols={[
          { tex: "s_n", meaning: s("sn"), unit: "m" },
          { tex: "t_n", meaning: s("tn"), unit: "s" },
          { tex: "n", meaning: s("nth") },
          { tex: "C", meaning: s("C"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t_b", meaning: s("tb"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
        ]}
      />
      <p>{c("display")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BikecomputerTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MethodsView start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("longer")}</p>
    </>
  );
}

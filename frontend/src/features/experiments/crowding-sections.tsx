/**
 * The text below the play on crowding: `CrowdingModel`, `CrowdingComputed`, `CrowdingTrick`.
 *
 * Apart from `crowding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `crowding-trial.tsx` the visitor's test, `crowding-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SpanView } from "./crowding-views";
import { exhibitEntry } from "./exhibits";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.crowding.symbols.<key>`. */
const SYMBOLS = {
  sc: { tex: "s_c", unit: "°" },
  sq: { tex: "s_q", unit: "°" },
  b: { tex: "b" },
  E: { tex: "E", unit: "°" },
  S: { tex: "S(E)", unit: "′" },
  Ec: { tex: "E_c", unit: "°" },
  s: { tex: "s", unit: "°" },
  n: { tex: "n" },
  bk: { tex: "b_k" },
  k: { tex: "k" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.crowding.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.crowding.symbols.${key}`) }))}
    />
  );
}

export function CrowdingModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.crowding.model.${key}`);
  return (
    <>
      <p>{m("answer")}</p>
      <Formula
        tex={String.raw`\begin{aligned} s_c &= b\,E \\ s_q &= 0.55\,b\,E \end{aligned}`}
        reads="model.rule"
        symbols={["sc", "sq", "b", "E"]}
      />
      <p>{m("people")}</p>
      <Formula tex={String.raw`E_c = \frac{s}{b}`} reads="model.gaze" symbols={["Ec", "s", "b"]} />
      <Formula tex={String.raw`S(E) = 5'\left(1 + \frac{E}{2^\circ}\right)`} reads="model.size" symbols={["S", "E"]} />
      <p>
        {m("fovea")} <TextLink href={exhibitEntry("fovea").path}>{t("experiments.exhibits.fovea.title")}</TextLink>
      </p>
      <p>{m("why")}</p>
    </>
  );
}

export function CrowdingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.crowding.computed.${key}`);
  return (
    <>
      <p>{c("ratio")}</p>
      <Formula tex={String.raw`b_k = 0.5 \cdot 10^{k/10}`} reads="computed.test" symbols={["bk", "k"]} />
      <p>{c("result")}</p>
      <p>{c("left_out")}</p>
      <p>{c("grouping")}</p>
    </>
  );
}

/** The rows of letters, the visitor's own among them once he has a result. */
export function CrowdingTrick({ mine }: { mine: number | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.crowding.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SpanView mine={mine} />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <Formula
        tex={String.raw`n = 1 + 2\left\lfloor \frac{1}{b} \right\rfloor`}
        reads="sweet.span"
        symbols={["n", "b"]}
      />
      <p>{s("reading")}</p>
    </>
  );
}

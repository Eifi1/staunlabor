/**
 * The text below the play of the page "Did it push?": `CausalityModel`, `CausalityComputed`, `CausalityTrick`.
 *
 * Apart from `causality-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `causality-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { GroupsChart } from "./causality-views";
import { exhibitEntry } from "./exhibits";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.causality.symbols.<key>`. */
const SYMBOLS = {
  P: { tex: "P" },
  g: { tex: "g" },
  u: { tex: "u" },
  a: { tex: "a" },
  t: { tex: "t", unit: "ms" },
  tau: { tex: String.raw`\tau`, unit: "ms" },
  theta: { tex: String.raw`\theta`, unit: "°" },
  phi: { tex: String.raw`\varphi`, unit: "°" },
  limit: { tex: "t^*", unit: "ms" },
  dp: { tex: String.raw`\Delta p` },
  p: { tex: "p" },
  L: { tex: "L" },
  n: { tex: "n_i" },
  Pi: { tex: "P_i" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.causality.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.causality.symbols.${key}`) }))}
    />
  );
}

/** A sentence that ends in the name of another exhibit, which is a link to it. */
function Neighbour({ text, exhibit }: { text: string; exhibit: "cradle" | "phi" }) {
  const { t } = useTranslation();
  return (
    <p>
      {t(`experiments.causality.${text}`)}{" "}
      <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function CausalityModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.causality.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`u = a - \frac{t}{\tau} - \frac{\theta}{\varphi}`}
        reads="model.odds"
        symbols={["u", "a", "t", "tau", "theta", "phi"]}
      />
      <Formula tex={String.raw`P = g + \frac{1-g}{1+e^{-u}}`} reads="model.share" symbols={["P", "g", "u"]} />
      <Formula
        tex={String.raw`\begin{gathered} \frac{t^*}{\tau} = a - \frac{\theta}{\varphi} \\ {} - \ln(1 - 2g) \end{gathered}`}
        reads="model.limit"
        symbols={["limit", "tau", "a", "theta", "phi", "g"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("momentum")}</p>
      <Formula
        tex={String.raw`\frac{\Delta p}{p} = 2 \sin\frac{\theta}{2}`}
        reads="model.bend"
        symbols={["dp", "p", "theta"]}
      />
      <p>{m("real")}</p>
      <Neighbour text="model.cradle" exhibit="cradle" />
    </>
  );
}

export function CausalityComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.causality.computed.${key}`);
  return (
    <>
      <p>{c("fit")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \ln L = \sum_i \bigl[\, n_i \ln P_i \\ {} + (1 - n_i) \ln(1 - P_i) \bigr] \end{gathered}`}
        reads="computed.likelihood"
        symbols={["L", "n", "Pi"]}
      />
      <p>{c("misses")}</p>
      <p>{c("own")}</p>
      <p>{c("screen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CausalityTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.causality.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GroupsChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.causality.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("context")}</p>
      <p>{s("michotte")}</p>
      <Neighbour text="sweet.phi" exhibit="phi" />
    </>
  );
}

/**
 * The text below the play of iron's hidden magnets: `DomainsModel`, `DomainsComputed`, `DomainsTrick`.
 *
 * `domains-page.tsx` holds the state and the play, `domains-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./domains-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.domains.${part}.${key}`);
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

/** The symbols more than one formula uses. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    H: { tex: "H", meaning: s("H") },
    J: { tex: "J", meaning: s("J") },
    Si: { tex: "S_i", meaning: s("Si") },
    Sj: { tex: "S_j", meaning: s("Sj") },
    h: { tex: "h_i", meaning: s("h") },
    K: { tex: "K", meaning: s("K") },
    Bs: { tex: String.raw`B_\text{s}`, meaning: s("Bs"), unit: "T" },
  };
}

export function DomainsModel() {
  const m = useWords("model");
  const { s, H, J, Si, Sj, h, K, Bs } = useSymbols();
  const push = { tex: "F_i", meaning: s("F") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation tex={String.raw`F_i = H + J \sum_{j} S_j + h_i`} reads={m("push")} symbols={[push, H, J, Sj, h]} />
      <Equation
        tex={String.raw`\begin{aligned} F_i \ge K &\;\Rightarrow\; S_i \to +1 \\ F_i \le -K &\;\Rightarrow\; S_i \to -1 \end{aligned}`}
        reads={m("turn")}
        symbols={[Si, push, K]}
      />
      <p>{m("avalanche")}</p>
      <p>{m("dirt")}</p>
      <p>{m("grip")}</p>
      <Equation
        tex={String.raw`\bar{B} = B_\text{s}\,\frac{1}{N} \sum_{i} S_i`}
        reads={m("mean")}
        symbols={[{ tex: String.raw`\bar{B}`, meaning: s("Bmean"), unit: "T" }, Bs, { tex: "N", meaning: s("N") }, Si]}
      />
      <p>{m("real")}</p>
      <Linked text={m("to_curie")} exhibit="curie" />
      <Linked text={m("to_compass")} exhibit="compass" />
      <Linked text={m("to_transformer")} exhibit="transformer" />
    </>
  );
}

export function DomainsComputed() {
  const c = useWords("computed");
  const { s, H, J, Si, Sj, h, K, Bs } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`H' = \min_{S_i = -1} \Bigl( K - J \sum_{j} S_j - h_i \Bigr)`}
        reads={c("next")}
        symbols={[{ ...H, tex: "H'", meaning: s("Hnext") }, Si, K, J, Sj, h]}
      />
      <p>{c("order")}</p>
      <p>{c("shake")}</p>
      <Equation
        tex={String.raw`B_\text{s} = \mu_0\,\sigma\,\rho = 2.15\ \text{T}`}
        reads={c("full")}
        symbols={[
          Bs,
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "T·m/A" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "J/(T·kg)" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function DomainsTrick() {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.domains.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("numbers")}</p>
      <p>{s("hammer")}</p>
    </>
  );
}

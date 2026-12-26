/**
 * The text below the play of the bump in the data: `DatabumpModel`, `DatabumpComputed`, `DatabumpTrick`.
 *
 * Apart from `databump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `databump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SearchesChart } from "./databump-views";
import { exhibitEntry } from "./exhibits";
import { emptySearches } from "./simulate/databump";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.databump.${part}.${key}`);
}

export function DatabumpModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`M^2 = 2\,E_1\,E_2\,(1 - \cos\theta)`}
        reads={m("mass")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "GeV" },
          { tex: "E_1, E_2", meaning: s("E"), unit: "GeV" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("window")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Z \approx \frac{s}{\sqrt{b}} \\ s \propto D, \quad b \propto D \\ \Rightarrow\ Z \propto \sqrt{D} \end{gathered}`}
        reads={m("sigma")}
        symbols={[
          { tex: "Z", meaning: s("Z"), unit: "σ" },
          { tex: "s", meaning: s("s") },
          { tex: "b", meaning: s("b") },
          { tex: "D", meaning: s("D") },
        ]}
      />
      <p>{m("needed")}</p>
      <Equation
        tex={String.raw`p = \frac{1}{\sqrt{2\pi}} \int_Z^\infty e^{-x^2/2}\,\mathrm{d}x`}
        reads={m("chance")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "Z", meaning: s("Z"), unit: "σ" },
          { tex: "x", meaning: s("x"), unit: "σ" },
        ]}
      />
      <p>{m("atlas")}</p>
      <p>{m("false_bump")}</p>
      <p>
        {m("positron_link")}{" "}
        <TextLink href={exhibitEntry("positron").path}>{t("experiments.exhibits.positron.title")}</TextLink>
      </p>
      <p>
        {m("neutrino_link")}{" "}
        <TextLink href={exhibitEntry("neutrino").path}>{t("experiments.exhibits.neutrino.title")}</TextLink>
      </p>
    </>
  );
}

export function DatabumpComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`g(m) = g_0\,e^{-(m - 100\,\text{GeV})/w}`}
        reads={c("ground")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "1/GeV" },
          { tex: "g_0", meaning: s("g0"), unit: "1/GeV" },
          { tex: "m", meaning: s("m"), unit: "GeV" },
          { tex: "w", meaning: s("w"), unit: "GeV" },
        ]}
      />
      <Equation
        tex={String.raw`P(n) = \frac{\lambda^n}{n!}\,e^{-\lambda}`}
        reads={c("poisson")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "n", meaning: s("k") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <Equation
        tex={String.raw`Z = \sqrt{2\,\Big(n\,\ln\frac{n}{b} + b - n\Big)}`}
        reads={c("search")}
        symbols={[
          { tex: "Z", meaning: s("Z"), unit: "σ" },
          { tex: "n", meaning: s("n") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{c("empty")}</p>
      <p>{c("picked")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DatabumpTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("grows")}</p>
      <p>{w("everywhere")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SearchesChart empty={emptySearches()} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.databump.searches.caption")}
        </figcaption>
      </figure>
      <p>{w("five")}</p>
    </>
  );
}

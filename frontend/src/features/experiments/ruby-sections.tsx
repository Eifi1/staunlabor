/**
 * The text below the play of the red ruby: `RubyModel`, `RubyComputed`, `RubyTrick`.
 *
 * Apart from `ruby-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `ruby-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LevelsView, RIBBON_STONE, RibbonView } from "./ruby-views";
import { figures } from "./simulate/ruby";

/** A sentence that leads to another exhibit, and its name. */
function Leads({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function RubyModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ruby.model.${key}`);
  const s = (key: string) => t(`experiments.ruby.symbols.${key}`);
  return (
    <>
      <p>{m("clear")}</p>
      <p>{m("field")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LevelsView />
        <figcaption className="text-center text-caption text-muted">{m("levels")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\lambda_1 = \frac{h c}{\Delta}`}
        reads={m("lift")}
        symbols={[
          { tex: String.raw`\lambda_1`, meaning: s("lambda1"), unit: "nm" },
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "eV" },
          { tex: "h c", meaning: s("hc"), unit: "eV nm" },
        ]}
      />
      <p>{m("second")}</p>
      <p>{m("leaves")}</p>
      <Equation
        tex={String.raw`T = e^{-n\,d\,\sigma}`}
        reads={m("beer")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: "n", meaning: s("n"), unit: "1/cm³" },
          { tex: "d", meaning: s("d"), unit: "cm" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "cm²" },
        ]}
      />
      <p>{m("glow")}</p>
      <Leads says={m("laser")} to="laser" />
      <Leads says={m("leaf")} to="greenleaf" />
      <Leads says={m("dye")} to="dyecolour" />
      <Leads says={m("dot")} to="quantumdot" />
      <Leads says={m("eye")} to="metamer" />
    </>
  );
}

export function RubyComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ruby.computed.${key}`);
  const s = (key: string) => t(`experiments.ruby.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} E_1 &= \Delta \\ E_2 &= \tfrac{15}{2}B + \tfrac{3}{2}\Delta \\ &\quad - \tfrac{1}{2}\sqrt{225B^2 + \Delta^2 - 18B\Delta} \end{aligned}`}
        reads={c("bands")}
        symbols={[
          { tex: "E_1, E_2", meaning: s("E12"), unit: "eV" },
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "eV" },
          { tex: "B", meaning: s("B"), unit: "eV" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \sigma = \sigma_0\,(g_1 + g_2) \\ g_i = 2^{-\left((E - E_i)/w_i\right)^2} \end{gathered}`}
        reads={c("shape")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "cm²" },
          { tex: String.raw`\sigma_0`, meaning: s("sigma0"), unit: "cm²" },
          { tex: "E", meaning: s("E"), unit: "eV" },
          { tex: "E_i", meaning: s("Ei"), unit: "eV" },
          { tex: "w_i", meaning: s("w"), unit: "eV" },
        ]}
      />
      <p>{c("places")}</p>
      <p>{c("sources")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RubyTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ruby.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RibbonView depth={figures(RIBBON_STONE).depth} />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("between")}</p>
      <p>{s("why")}</p>
    </>
  );
}

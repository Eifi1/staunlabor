/**
 * The text below the play of matter out of light: `PairmakingModel`, `PairmakingComputed`, `PairmakingTrick`.
 *
 * Apart from `pairmaking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `pairmaking-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MomentumView } from "./pairmaking-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.pairmaking.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.pairmaking.${key}`), symbol };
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

export function PairmakingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <Equation
        tex={String.raw`E = 2\,m c^2 + T_+ + T_-`}
        reads={p("model.account")}
        symbols={[
          symbol("E", "E", "MeV"),
          symbol("m", "m", "MeV/c²"),
          symbol("c", "c", "m/s"),
          symbol("T_+", "Tp", "MeV"),
          symbol("T_-", "Te", "MeV"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.charge")}</p>
      <p>{p("model.metals")}</p>
      <Linked text={p("model.link_track")} exhibit="curvedtrack" />
      <Linked text={p("model.link_end")} exhibit="positron" />
    </>
  );
}

export function PairmakingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`p\,c = \sqrt{T\,(T + 2\,m c^2)}`}
        reads={p("computed.momentum")}
        symbols={[
          symbol("p", "p", "MeV/c"),
          symbol("c", "c", "m/s"),
          symbol("T", "T", "MeV"),
          symbol("m", "m", "MeV/c²"),
        ]}
      />
      <Equation
        tex={String.raw`r = \frac{p}{299.79\,B}`}
        reads={p("computed.bend")}
        symbols={[symbol("r", "r", "m"), symbol("p", "p", "MeV/c"), symbol("B", "B", "T")]}
      />
      <Equation
        tex={String.raw`N = 1000\,\frac{\kappa}{\mu}\left(1 - e^{-\mu\,\rho\,d}\right)`}
        reads={p("computed.count")}
        symbols={[
          symbol("N", "N"),
          symbol(String.raw`\kappa`, "kappa", "cm²/g"),
          symbol(String.raw`\mu`, "mu", "cm²/g"),
          symbol(String.raw`\rho`, "rho", "g/cm³"),
          symbol("d", "d", "cm"),
        ]}
      />
      <p>{p("computed.table")}</p>
      <p>{p("computed.theory")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PairmakingTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`\frac{p_+ + p_-}{p_\gamma} \le \sqrt{1 - \left(\frac{2\,m c^2}{E}\right)^2}`}
        reads={p("sweet.most")}
        symbols={[
          symbol("p_+", "pp", "MeV/c"),
          symbol("p_-", "pe", "MeV/c"),
          symbol(String.raw`p_\gamma`, "pg", "MeV/c"),
          symbol("m", "m", "MeV/c²"),
          symbol("c", "c", "m/s"),
          symbol("E", "E", "MeV"),
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <MomentumView />
        <figcaption className="text-center text-caption text-muted">{p("push.caption")}</figcaption>
      </figure>
      <p>{p("sweet.nucleus")}</p>
      <p>{p("sweet.story")}</p>
    </>
  );
}

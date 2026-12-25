/**
 * The text below the dune's play: `SingingsandModel`, `SingingsandComputed`, `SingingsandTrick`.
 *
 * Apart from `singingsand-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `singingsand-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { AccountsChart } from "./singingsand-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.singingsand.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.singingsand.${key}`), symbol };
}

export function SingingsandModel() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`f = 0.4\,\sqrt{\frac{g}{d}}`}
        reads={p("model.beat")}
        symbols={[symbol("f", "f", "Hz"), symbol("g", "g", "m/s²"), symbol("d", "d", "m")]}
      />
      <Equation
        tex={String.raw`U = f\,h \;\geq\; 0.23\,\mathrm{m/s}`}
        reads={p("model.speed")}
        symbols={[symbol("U", "U", "m/s"), symbol("h", "h", "m")]}
      />
      <p>{p("model.step")}</p>
      <Equation
        tex={String.raw`f_\mathrm{S} = \frac{c_1}{2\,H\,\sqrt{1 - \left(\frac{c_1}{c_2}\right)^2}}`}
        reads={p("model.layer")}
        symbols={[
          symbol(String.raw`f_\mathrm{S}`, "fS", "Hz"),
          symbol("c_1", "c1", "m/s"),
          symbol("c_2", "c2", "m/s"),
          symbol("H", "H", "m"),
        ]}
      />
      <p>
        {p("model.heap")}{" "}
        <TextLink href={exhibitEntry("sandpile").path}>{t("experiments.exhibits.sandpile.title")}</TextLink>
      </p>
    </>
  );
}

export function SingingsandComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.direct")}</p>
      <Equation
        tex={String.raw`\begin{gathered} z = \sum_{k=1}^{6} \left(\sqrt{1 - a_k^2} - \tfrac{\sqrt{3}}{2}\right) \\ a_k = \tfrac{1}{2} - \min(\varphi_k,\, 1 - \varphi_k) \end{gathered}`}
        reads={p("computed.surface")}
        symbols={[symbol("z", "z"), symbol("k", "k"), symbol("a_k", "a"), symbol(String.raw`\varphi_k`, "phi")]}
      />
      <p>{p("computed.mixed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SingingsandTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.sand")}</p>
      <p>{p("sweet.dispute")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <AccountsChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.open")}</p>
    </>
  );
}

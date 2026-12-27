/**
 * The text below the melting sheet's play: `MeltingModel`, `MeltingComputed`, `MeltingTrick`.
 *
 * Apart from `melting-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `melting-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShareChart } from "./melting-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.melting.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.melting.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function MeltingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`V = 4\varepsilon\left[\left(\frac{\sigma}{r}\right)^{12} - \left(\frac{\sigma}{r}\right)^{6}\right]`}
        reads={p("model.pair")}
        symbols={[
          symbol("V", "V", "J"),
          symbol("r", "r", "m"),
          symbol(String.raw`\varepsilon`, "eps", "J"),
          symbol(String.raw`\sigma`, "sigma", "m"),
        ]}
      />
      <Equation
        tex={String.raw`m\,\vec a_i = -\sum_{j \neq i} \nabla_i V(r_{ij})`}
        reads={p("model.newton")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol(String.raw`\vec a_i`, "ai", "m/s²"),
          symbol("r_{ij}", "rij", "m"),
          symbol(String.raw`\nabla_i`, "nabla", "1/m"),
        ]}
      />
      <Equation
        tex={String.raw`N k T = \tfrac{1}{2}\,m \sum_i v_i^2`}
        reads={p("model.temperature")}
        symbols={[
          symbol("T", "T", "K"),
          symbol("N", "N"),
          symbol("k", "k", "J/K"),
          symbol("v_i", "vi", "m/s"),
          symbol("m", "m", "kg"),
        ]}
      />
      <Equation
        tex={String.raw`Q = N k\,\Delta T + \Delta U`}
        reads={p("model.balance")}
        symbols={[
          symbol("Q", "Q", "J"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol(String.raw`\Delta U`, "dU", "J"),
          symbol("N", "N"),
          symbol("k", "k", "J/K"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.real")}</p>
      <p>{p("model.debated")}</p>
      <Linked text={p("model.to_packing")} to="packing" />
    </>
  );
}

export function MeltingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot L &= \eta\,L \\ \dot \eta &= \frac{2K\,(1 + 1/N) + W}{M} \end{aligned}`}
        reads={p("computed.box")}
        symbols={[
          symbol("L", "L", "m"),
          symbol(String.raw`\eta`, "eta", "1/s"),
          symbol("K", "K", "J"),
          symbol("W", "W", "J"),
          symbol("M", "M", "kg·m²"),
          symbol("N", "N"),
        ]}
      />
      <p>{p("computed.heater")}</p>
      <p>{p("computed.reading")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MeltingTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.cold")}</p>
      <p>{p("sweet.gives")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShareChart />
        <figcaption className="text-center text-caption text-muted">{p("share.caption")}</figcaption>
      </figure>
      <p>{p("sweet.edge")}</p>
      <Linked text={p("sweet.to_saltice")} to="saltice" />
      <Linked text={p("sweet.to_contact")} to="contact" />
    </>
  );
}

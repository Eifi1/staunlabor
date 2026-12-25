/**
 * The text below the play of the trapped electrons: `FlashmemoryModel`, `FlashmemoryComputed`, `FlashmemoryTrick`.
 *
 * Apart from `flashmemory-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `flashmemory-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { WaitChart } from "./flashmemory-views";
import type { Cell } from "./simulate/flashmemory";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.flashmemory.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.flashmemory.${key}`), symbol };
}

export function FlashmemoryModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>
        {p("model.tunnel")}{" "}
        <TextLink href={exhibitEntry("tunnel").path}>{t("experiments.exhibits.tunnel.title")}</TextLink>
      </p>
      <p>{p("model.wall_intro")}</p>
      <Equation
        tex={String.raw`U = \frac{d}{d + d_o}\,U_P \mp \frac{n\,e}{C_o + C_W}`}
        reads={p("model.wall")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("U_P", "UP", "V"),
          symbol("d", "d", "nm"),
          symbol("d_o", "do", "nm"),
          symbol("n", "n"),
          symbol("e", "e", "A·s"),
          symbol("C_o, C_W", "CoCW", "F"),
        ]}
      />
      <p>{p("model.wall_numbers")}</p>
      <p>{p("model.current_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} j = A\,E^2\,\mathrm{e}^{-B/E}, \\[0.3em] E = \frac{U}{d} \end{gathered}`}
        reads={p("model.current")}
        symbols={[
          symbol("j", "j", "A/m²"),
          symbol("E", "E", "V/m"),
          symbol("U", "U", "V"),
          symbol("d", "d", "nm"),
          symbol("A", "A", "A/V²"),
          symbol("B", "B", "V/m"),
        ]}
      />
      <p>{p("model.current_numbers")}</p>
      <p>
        {p("model.read_intro")}{" "}
        <TextLink href={exhibitEntry("transistor").path}>{t("experiments.exhibits.transistor.title")}</TextLink>
      </p>
      <Equation
        tex={String.raw`\Delta U_S = \frac{n\,e}{C_o}`}
        reads={p("model.read")}
        symbols={[
          symbol(String.raw`\Delta U_S`, "dUS", "V"),
          symbol("n", "n"),
          symbol("e", "e", "A·s"),
          symbol("C_o", "Co", "F"),
        ]}
      />
      <p>{p("model.levels")}</p>
      <p>
        {p("model.dram")} <TextLink href={exhibitEntry("dram").path}>{t("experiments.exhibits.dram.title")}</TextLink>
      </p>
    </>
  );
}

export function FlashmemoryComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.sum_intro")}</p>
      <Equation
        tex={String.raw`t = \sum_n \frac{e}{j(U_n)\,S}`}
        reads={p("computed.sum")}
        symbols={[
          symbol("t", "t", "s"),
          symbol("n", "n"),
          symbol("e", "e", "A·s"),
          symbol("j", "j", "A/m²"),
          symbol("U_n", "Un", "V"),
          symbol("S", "S", "m²"),
        ]}
      />
      <p>{p("computed.low")}</p>
      <p>{p("computed.sources")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FlashmemoryTrick({ start }: { start: Cell | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaitChart cell={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.thin")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}

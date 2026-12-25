/**
 * The text below the play of the head that flies over the disc: `HarddiskModel`, `HarddiskComputed`, `HarddiskTrick`.
 *
 * Apart from `harddisk-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `harddisk-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PiecesChart } from "./harddisk-views";
import type { Setup } from "./simulate/harddisk";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.harddisk.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.harddisk.${key}`), symbol };
}

export function HarddiskModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.find_intro")}</p>
      <Equation
        tex={String.raw`t_\text{F} = t_\text{S} + \frac{T}{2}`}
        reads={p("model.find")}
        symbols={[
          symbol(String.raw`t_\text{F}`, "find", "ms"),
          symbol(String.raw`t_\text{S}`, "swing", "ms"),
          symbol("T", "turn", "ms"),
        ]}
      />
      <p>{p("model.find_numbers")}</p>
      <p>{p("model.total_intro")}</p>
      <Equation
        tex={String.raw`t = n\,t_\text{F} + t_\text{L}`}
        reads={p("model.total")}
        symbols={[
          symbol("t", "total", "s"),
          symbol("n", "n"),
          symbol(String.raw`t_\text{F}`, "find", "s"),
          symbol(String.raw`t_\text{L}`, "read", "s"),
        ]}
      />
      <p>{p("model.total_numbers")}</p>
      <p>{p("model.height_intro")}</p>
      <Equation
        tex={String.raw`\frac{A}{A_0} = e^{-2\pi h/\lambda}`}
        reads={p("model.height")}
        symbols={[
          symbol("A", "A"),
          symbol("A_0", "A0"),
          symbol("h", "h", "nm"),
          symbol(String.raw`\lambda`, "lambda", "nm"),
        ]}
      />
      <p>{p("model.height_numbers")}</p>
      <p>
        {p("model.domains")}{" "}
        <TextLink href={exhibitEntry("domains").path}>{t("experiments.exhibits.domains.title")}</TextLink>
      </p>
    </>
  );
}

export function HarddiskComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.drive")}</p>
      <Equation
        tex={String.raw`\frac{t_\text{S}}{\text{ms}} = \begin{cases} 0.8 + 19.5\,\sqrt{w} & w < 0.12 \\ 6.2 + 11.1\,w & w \ge 0.12 \end{cases}`}
        reads={p("computed.swing")}
        symbols={[symbol(String.raw`t_\text{S}`, "swing", "ms"), symbol("w", "w")]}
      />
      <p>{p("computed.swing_numbers")}</p>
      <p>{p("computed.tracks")}</p>
      <p>{p("computed.compare")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HarddiskTrick({ start }: { start: Setup | null }) {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PiecesChart setup={start} label={p("view_trick")} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.near")}</p>
      <p>
        {p("sweet.flash")}{" "}
        <TextLink href={exhibitEntry("flashmemory").path}>{t("experiments.exhibits.flashmemory.title")}</TextLink>
      </p>
    </>
  );
}

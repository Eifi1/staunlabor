/**
 * The text below the play of the mug that changes colour: `MagicmugModel`, `MagicmugComputed`, `MagicmugTrick`.
 *
 * Apart from `magicmug-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `magicmug-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MemoryChart } from "./magicmug-views";
import type { Mug } from "./simulate/magicmug";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.magicmug.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.magicmug.${key}`), symbol };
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

export function MagicmugTrick({ start }: { start: Mug | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.memory")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MemoryChart roomC={start.room_c} />
        </figure>
      )}
      <p>{p("sweet.pen")}</p>
      <p>{p("sweet.capsules")}</p>
    </>
  );
}

export function MagicmugModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.three")}</p>
      <p>{p("model.melting")}</p>
      <Linked text={p("model.to_glasses")} to="photochrom" />
      <Equation
        tex={String.raw`f_{\uparrow} = \frac{T_2 - T}{T_2 - T_1}`}
        reads={p("model.warming")}
        symbols={[
          symbol(String.raw`f_{\uparrow}`, "f_up"),
          symbol("T", "T", "°C"),
          symbol("T_1", "T1", "°C"),
          symbol("T_2", "T2", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`f_{\downarrow} = \frac{T_3 - T}{T_3 - T_4}`}
        reads={p("model.cooling")}
        symbols={[
          symbol(String.raw`f_{\downarrow}`, "f_down"),
          symbol("T", "T", "°C"),
          symbol("T_3", "T3", "°C"),
          symbol("T_4", "T4", "°C"),
        ]}
      />
      <Linked text={p("model.to_heatpack")} to="heatpack" />
      <p>{p("model.receipt")}</p>
    </>
  );
}

export function MagicmugComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} C_\mathrm{d}\,\dot T_\mathrm{d} &= -G\,(T_\mathrm{d} - T) \\ C_\mathrm{w}\,\dot T &= G\,(T_\mathrm{d} - T) \\ &\quad - K\,(T - T_\mathrm{r}) \end{aligned}`}
        reads={p("computed.heat")}
        symbols={[
          symbol(String.raw`T_\mathrm{d}`, "Td", "°C"),
          symbol("T", "T", "°C"),
          symbol(String.raw`T_\mathrm{r}`, "Tr", "°C"),
          symbol(String.raw`\dot T_\mathrm{d},\ \dot T`, "dT", "K/s"),
          symbol(String.raw`C_\mathrm{d},\ C_\mathrm{w}`, "C", "J/K"),
          symbol("G", "G", "W/K"),
          symbol("K", "K", "W/K"),
        ]}
      />
      <Linked text={p("computed.to_coffee")} to="coffee" />
      <Equation
        tex={String.raw`f = \max\bigl(f_{\downarrow},\ \min(f_{\uparrow},\ f_\mathrm{old})\bigr)`}
        reads={p("computed.held")}
        symbols={[
          symbol("f", "f"),
          symbol(String.raw`f_\mathrm{old}`, "f_old"),
          symbol(String.raw`f_{\uparrow}`, "f_up"),
          symbol(String.raw`f_{\downarrow}`, "f_down"),
        ]}
      />
      <p>{p("computed.straight")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

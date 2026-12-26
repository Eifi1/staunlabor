/**
 * The text below the play about the cable reel: `CablereelModel`, `CablereelComputed`, `CablereelTrick`.
 * The page holds the state and the play, `cablereel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { BearsBars } from "./cablereel-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/cablereel";

/** The page's words, and the symbols several equations share. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cablereel.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.cablereel.${key}`),
    symbol,
    heat: symbol("P'", "P", "W/m"),
    ohm: symbol("R'", "R", "Ω/m"),
    current: symbol("I", "I", "A"),
  };
}

export function CablereelModel() {
  const { p, symbol, heat, ohm, current } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`P' = 2R'\,I^2\,\bigl(1 + \alpha\,(T - 20)\bigr)`}
        reads={p("model.heat")}
        symbols={[heat, ohm, current, symbol(String.raw`\alpha`, "alpha", "1/K"), symbol("T", "T", "°C")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} C\,\frac{\mathrm{d}T_k}{\mathrm{d}t} &= P' - G_k\,(T_k - T_\mathrm{L}) \\ &\quad + K\,(T_{k-1} - T_k) \\ &\quad + K\,(T_{k+1} - T_k) \end{aligned}`}
        reads={p("model.balance")}
        symbols={[
          symbol("T_k", "Tk", "°C"),
          symbol("t", "t", "s"),
          symbol("C", "C", "J/(K·m)"),
          heat,
          symbol("G_k", "G", "W/(K·m)"),
          symbol(String.raw`T_\mathrm{L}`, "TL", "°C"),
          symbol("K", "K", "W/(K·m)"),
        ]}
      />
    </>
  );
}

export function CablereelComputed() {
  const { p, symbol, ohm, current } = useWords();
  return (
    <>
      <p>{p("computed.cable")}</p>
      <p>{p("computed.reel")}</p>
      <Equation
        tex={String.raw`U_\mathrm{V} = 2R'\,L\,I`}
        reads={p("computed.volts")}
        symbols={[symbol(String.raw`U_\mathrm{V}`, "UV", "V"), ohm, symbol("L", "L", "m"), current]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CablereelTrick({ start }: { start: Setup | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "fuse" | "downjacket" | "powerline") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BearsBars start={start} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.bars_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.skin")}</p>
      <Equation
        tex={String.raw`f = \sqrt{\frac{2}{\pi\,n}}`}
        reads={p("sweet.share")}
        symbols={[symbol("f", "f"), symbol("n", "n")]}
      />
      <p>{p("sweet.table")}</p>
      <p>{p("sweet.slow")}</p>
      <p>{p("sweet.runaway")}</p>
      <p>{p("sweet.coil")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.fuse")} {link("fuse")}
      </p>
      <p>
        {p("sweet.downjacket")} {link("downjacket")}
      </p>
      <p>
        {p("sweet.powerline")} {link("powerline")}
      </p>
    </>
  );
}

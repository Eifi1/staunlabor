/**
 * The text below the steam locomotive page's play: `SteamlocomotiveModel`, `SteamlocomotiveComputed`, `SteamlocomotiveTrick`.
 *
 * Apart from `steamlocomotive-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `steamlocomotive-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/steamlocomotive";
import { SteamChart } from "./steamlocomotive-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.steamlocomotive.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.steamlocomotive.${key}`),
    symbol,
    fresh: symbol("p_1", "p1", "bar"),
    back: symbol("p_0", "p0", "bar"),
    cut: symbol("c", "c"),
    room: symbol(String.raw`\varepsilon`, "eps"),
    mean: symbol(String.raw`p_\text{m}`, "pm", "bar"),
    steam: symbol("m", "m", "kg/m³"),
  };
}

export function SteamlocomotiveModel() {
  const { p, symbol, fresh, back, cut, room, mean, steam } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`p = p_1\,\frac{c + \varepsilon}{x + \varepsilon}`}
        reads={p("model.expands")}
        symbols={[symbol("p", "p", "bar"), fresh, cut, room, symbol("x", "x")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} p_\text{m} &= p_1\Bigl[c + (c + \varepsilon) \\ &\quad \cdot \ln\frac{1 + \varepsilon}{c + \varepsilon}\Bigr] - p_0 \end{aligned}`}
        reads={p("model.mean")}
        symbols={[mean, fresh, cut, room, back]}
      />
      <Equation
        tex={String.raw`D = \frac{36\,m}{p_\text{m}}`}
        reads={p("model.rate")}
        symbols={[symbol("D", "D", "kg/kWh"), steam, mean]}
      />
      <p>{p("model.valve")}</p>
      <p>{p("model.history")}</p>
    </>
  );
}

export function SteamlocomotiveComputed() {
  const { p, symbol, fresh, back, cut, room, steam } = useWords();
  const density = symbol(String.raw`\varrho`, "rho", "kg/m³");
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`m = \varrho\,\Bigl(c + \varepsilon - \varepsilon\,\frac{p_0}{p_1}\Bigr)`}
        reads={p("computed.steam")}
        symbols={[steam, density, cut, room, back, fresh]}
      />
      <Equation
        tex={String.raw`\varrho = 5.145\,\Bigl(\frac{p_1}{10}\Bigr)^{0.95}`}
        reads={p("computed.density")}
        symbols={[density, fresh]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, what it costs, and where the real engine parts from the model. */
export function SteamlocomotiveTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "governor" | "engine" | "stirling") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.price")}</p>
      <p>{p("sweet.real")}</p>
      {setup !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SteamChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.walls")}</p>
      <p>{p("sweet.coal")}</p>
      <p>
        {p("sweet.links")} {link("governor")}, {link("engine")}, {link("stirling")}
      </p>
    </>
  );
}

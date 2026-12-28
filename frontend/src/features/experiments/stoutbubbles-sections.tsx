/**
 * The text below the play of the sinking bubbles' page: `StoutbubblesModel`, `StoutbubblesComputed`, `StoutbubblesTrick`.
 *
 * Apart from `stoutbubbles-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `stoutbubbles-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/stoutbubbles";
import { TugView } from "./stoutbubbles-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.stoutbubbles.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.stoutbubbles.${key}`), symbol };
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

export function StoutbubblesModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v = \frac{\Delta\rho\,g\,d^2}{18\,\mu}`}
        reads={p("model.own")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol(String.raw`\Delta\rho`, "drho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("d", "d", "m"),
          symbol(String.raw`\mu`, "mu", "Pa·s"),
        ]}
      />
      <Linked text={p("model.link_bubbles")} exhibit="bubbles" />
      <p>{p("model.leaves")}</p>
      <p>{p("model.runs")}</p>
      <p>{p("model.carried")}</p>
      <p>{p("model.other_way")}</p>
      <p>{p("model.real")}</p>
    </>
  );
}

export function StoutbubblesComputed() {
  const { p, symbol } = useWords();
  const delta = symbol(String.raw`\delta`, "delta", "m");
  const beta = symbol(String.raw`\beta`, "beta", "°");
  const phi = symbol(String.raw`\varphi`, "phi");
  return (
    <>
      <p>{p("computed.balance")}</p>
      <Equation
        tex={String.raw`\delta = \left(\frac{d^2\,s\,\tan\beta}{6\,\varphi}\right)^{1/3}`}
        reads={p("computed.film")}
        symbols={[delta, symbol("d", "d", "m"), symbol("s", "s", "m"), beta, phi]}
      />
      <Equation
        tex={String.raw`U = \frac{\Delta\rho\,\varphi\,g\cos\beta\;\delta^2}{2\,\mu}`}
        reads={p("computed.stream")}
        symbols={[
          symbol("U", "U", "m/s"),
          symbol(String.raw`\Delta\rho`, "drho", "kg/m³"),
          phi,
          symbol("g", "g", "m/s²"),
          beta,
          delta,
          symbol(String.raw`\mu`, "mu", "Pa·s"),
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{\delta}{v\,\sin\beta}`}
        reads={p("computed.ready")}
        symbols={[symbol("t", "t", "s"), delta, symbol("v", "v", "m/s"), beta]}
      />
      <p>{p("computed.settles")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.link_foam")} exhibit="beerfoam" />
    </>
  );
}

export function StoutbubblesTrick({ start }: { start: Setup | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <TugView shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">{p("tug.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.cylinder")}</p>
      <p>{p("sweet.coarse")}</p>
    </>
  );
}

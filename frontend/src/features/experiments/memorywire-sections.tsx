/**
 * The text below the play of the wire that remembers: `MemorywireModel`, `MemorywireComputed`, `MemorywireTrick`.
 *
 * Apart from `memorywire-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `memorywire-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CycleView } from "./memorywire-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.memorywire.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.memorywire.${key}`), symbol };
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

export function MemorywireModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.forms")}</p>
      <p>{p("model.cooling")}</p>
      <p>{p("model.bending")}</p>
      <Equation
        tex={String.raw`\sigma = E\,(\varepsilon - \varepsilon_L\,\xi_S)`}
        reads={p("model.stress")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "MPa"),
          symbol("E", "E", "MPa"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol(String.raw`\varepsilon_L`, "epsL"),
          symbol(String.raw`\xi_S`, "xiS"),
        ]}
      />
      <p>{p("model.warming")}</p>
      <Equation
        tex={String.raw`\xi_S = \frac{\xi_{S0}}{2}\left(1 + \cos\pi\,\frac{T - A_s}{A_f - A_s}\right)`}
        reads={p("model.upright")}
        symbols={[
          symbol(String.raw`\xi_S`, "xiS"),
          symbol(String.raw`\xi_{S0}`, "xiS0"),
          symbol("T", "T", "°C"),
          symbol("A_s", "As", "°C"),
          symbol("A_f", "Af", "°C"),
        ]}
      />
      <p>{p("model.gap")}</p>
      <p>{p("model.springy")}</p>
      <p>{p("model.shape_set")}</p>
      <Linked text={p("model.link_steel")} exhibit="steel" />
      <Linked text={p("model.link_bimetal")} exhibit="bimetal" />
    </>
  );
}

export function MemorywireComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\varepsilon = \frac{d}{2R} = \frac{d\,\varphi}{2L}`}
        reads={p("computed.fibre")}
        symbols={[
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("d", "d", "mm"),
          symbol("R", "R", "mm"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol("L", "L", "mm"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \xi_S &= \tfrac12\left(1 - \cos\pi\,\frac{\sigma - \sigma_0}{\sigma_f - \sigma_s}\right) \\ \sigma_0 &= \sigma_s + C_M\,(T - M_s) \end{aligned}`}
        reads={p("computed.turning")}
        symbols={[
          symbol(String.raw`\xi_S`, "xiS"),
          symbol(String.raw`\sigma`, "sigma", "MPa"),
          symbol(String.raw`\sigma_0`, "sigma0", "MPa"),
          symbol(String.raw`\sigma_s`, "sigmas", "MPa"),
          symbol(String.raw`\sigma_f`, "sigmaf", "MPa"),
          symbol("C_M", "CM", "MPa/K"),
          symbol("T", "T", "°C"),
          symbol("M_s", "Ms", "°C"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.shifted")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** Why there is only one way back. */
export function MemorywireTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <CycleView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.why")}</p>
    </>
  );
}

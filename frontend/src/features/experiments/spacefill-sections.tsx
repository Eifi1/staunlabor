/**
 * The text below the play of "Solids that fill space": `SpacefillModel`, `SpacefillComputed`, `SpacefillTrick`.
 *
 * Apart from `spacefill-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `spacefill-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WallsView } from "./spacefill-views";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.spacefill.symbols.<key>`. */
const SYMBOLS = {
  theta: { tex: String.raw`\theta`, unit: "°" },
  normals: { tex: "n_1, n_2" },
  n: { tex: "n" },
  delta: { tex: String.raw`\delta`, unit: "°" },
  thetaT: { tex: String.raw`\theta_T`, unit: "°" },
  thetaO: { tex: String.raw`\theta_O`, unit: "°" },
  theta66: { tex: String.raw`\theta_{66}`, unit: "°" },
  theta46: { tex: String.raw`\theta_{46}`, unit: "°" },
  s: { tex: "s" },
  A: { tex: "A" },
  V: { tex: "V" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.spacefill.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.spacefill.symbols.${key}`) }))}
    />
  );
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function SpacefillModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spacefill.model.${key}`);
  return (
    <>
      <p>{m("angle")}</p>
      <Formula tex={String.raw`\cos\theta = -\,n_1\cdot n_2`} reads="model.dihedral" symbols={["theta", "normals"]} />
      <p>{m("round")}</p>
      <Formula tex={String.raw`\delta = 360^\circ - n\,\theta`} reads="model.crack" symbols={["delta", "n", "theta"]} />
      <p>{m("flat")}</p>
      <p>{m("two")}</p>
      <Formula
        tex={String.raw`2\,\theta_T + 2\,\theta_O = 360^\circ`}
        reads="model.mixed"
        symbols={["thetaT", "thetaO"]}
      />
      <Formula
        tex={String.raw`\theta_{66} + 2\,\theta_{46} = 360^\circ`}
        reads="model.truncated"
        symbols={["theta66", "theta46"]}
      />
      <p>{m("proof")}</p>
    </>
  );
}

export function SpacefillComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.spacefill.computed.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Formula tex={String.raw`s = \frac{A}{V^{2/3}}`} reads="computed.surface" symbols={["s", "A", "V"]} />
      <p>{c("foams")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SpacefillTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.spacefill.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("aristotle")}</p>
      <p>{s("foam")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WallsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.spacefill.walls.caption")}
        </figcaption>
      </figure>
      <p>{s("weaire")}</p>
      <p>{s("ice")}</p>
      <Linked text={s("honeycomb_link")} exhibit="honeycomb" />
      <Linked text={s("packing_link")} exhibit="packing" />
    </>
  );
}

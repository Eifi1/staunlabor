/**
 * The text below the play of "Ball, cone and cylinder": `ArchimedesModel`, `ArchimedesComputed`, `ArchimedesTrick`.
 *
 * Apart from `archimedes-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `archimedes-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ProfileView } from "./archimedes-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas; its meaning is `experiments.archimedes.symbols.<key>`. */
const SYMBOLS = {
  r: { tex: "r", unit: "cm" },
  y: { tex: "y", unit: "cm" },
  x: { tex: "x", unit: "cm" },
  rho: { tex: String.raw`\rho`, unit: "cm" },
  V: { tex: "V", unit: "cm³" },
  S: { tex: "S", unit: "cm²" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.archimedes.model.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.archimedes.symbols.${key}`) }))}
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

export function ArchimedesModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.archimedes.model.${key}`);
  return (
    <>
      <p>{m("side_by_side")}</p>
      <Formula tex={String.raw`\rho^2 = r^2 - y^2`} reads="pythagoras" symbols={["rho", "r", "y"]} />
      <Formula tex={String.raw`\pi (r^2 - y^2) + \pi y^2 = \pi r^2`} reads="slices" symbols={["r", "y"]} />
      <p>{m("same_volume")}</p>
      <Formula
        tex={String.raw`\begin{aligned} V &= 2\pi r^3 - \tfrac{2}{3}\pi r^3 \\ &= \tfrac{4}{3}\pi r^3 \end{aligned}`}
        reads="volume"
        symbols={["V", "r"]}
      />
      <p>{m("lever")}</p>
      <Formula
        tex={String.raw`\begin{gathered} \bigl(\pi x(2r - x) + \pi x^2\bigr)\cdot 2r \\ = 4\pi r^2 \cdot x \end{gathered}`}
        reads="balance"
        symbols={["r", "x"]}
      />
      <p>{m("whole")}</p>
      <Formula
        tex={String.raw`\bigl(V + \tfrac{8}{3}\pi r^3\bigr)\cdot 2r = 8\pi r^3 \cdot r`}
        reads="whole_balance"
        symbols={["V", "r"]}
      />
      <p>{m("peel")}</p>
      <Formula
        tex={String.raw`V = \frac{S\,r}{3} \;\Rightarrow\; S = 4\pi r^2`}
        reads="surface"
        symbols={["V", "S", "r"]}
      />
    </>
  );
}

export function ArchimedesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.archimedes.computed.${key}`);
  return (
    <>
      <p>{c("shape")}</p>
      <p>{c("stretch")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ArchimedesTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.archimedes.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("three")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ProfileView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("letter")}</p>
      <p>{s("tomb")}</p>
      <p>{s("later")}</p>
      <Linked text={s("mobile_link")} exhibit="mobile" />
      <Linked text={s("crown_link")} exhibit="crown" />
    </>
  );
}

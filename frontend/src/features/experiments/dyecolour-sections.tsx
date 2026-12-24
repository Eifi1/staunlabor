/**
 * The text below the play of why carrots are orange: `DyecolourModel`, `DyecolourComputed`,
 * `DyecolourTrick`.
 *
 * Apart from `dyecolour-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `dyecolour-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ChainsView, CyaninesView } from "./dyecolour-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.dyecolour.${part}.${key}`);
}

/** A sentence and, after it, the exhibit it points to. */
function Pointer({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The levels of a box and the jump with the gap on top. */
function JumpEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`E_k = \frac{k^2\,h^2}{8\,m\,L^2}`}
        reads={m("levels")}
        symbols={[
          { tex: "E_k", meaning: s("Ek"), unit: "J" },
          { tex: "k", meaning: s("k") },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("gap")}</p>
      <Equation
        tex={String.raw`\Delta E = V_0\left(1 - \frac{1}{N}\right) + \frac{h^2\,(N + 1)}{8\,m\,L^2}`}
        reads={m("jump")}
        symbols={[
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J" },
          { tex: "V_0", meaning: s("V0"), unit: "J" },
          { tex: "N", meaning: s("N") },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
    </>
  );
}

export function DyecolourModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <JumpEquations />
      <Equation
        tex={String.raw`\lambda = \frac{h\,c}{\Delta E}`}
        reads={m("light")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J" },
        ]}
      />
      <p>{m("rings")}</p>
      <p>{m("nature")}</p>
      <Pointer text={m("quantumdot")} exhibit="quantumdot" />
      <Pointer text={m("fluorescence")} exhibit="fluorescence" />
    </>
  );
}

export function DyecolourComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("fit")}</p>
      <Equation
        tex={String.raw`L = (N + 1)\,\ell`}
        reads={c("length")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "nm" },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "nm" },
        ]}
      />
      <Equation
        tex={String.raw`D(\lambda) = 10^{-A\,s(\lambda)}`}
        reads={c("through")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "A", meaning: s("A") },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
        ]}
      />
      <p>{c("colour")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DyecolourTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ChainsView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("gap")}</p>
      <p>{w("cyanines")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CyaninesView />
        <figcaption className="text-center text-caption text-muted">{w("caption_cyanines")}</figcaption>
      </figure>
    </>
  );
}

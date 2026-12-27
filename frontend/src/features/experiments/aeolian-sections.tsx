/**
 * The text below the play of the singing wires: `AeolianModel`, `AeolianComputed`, `AeolianTrick`.
 *
 * Apart from `aeolian-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `aeolian-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./aeolian-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.aeolian.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.aeolian.${key}`), symbol };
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

export function AeolianModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <Linked text={p("model.intro")} exhibit="vortex" />
      <Equation
        tex={String.raw`f = \mathrm{St}\,\frac{v}{d}`}
        reads={p("model.tone")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol(String.raw`\mathrm{St}`, "St"),
          symbol("v", "v", "m/s"),
          symbol("d", "d", "m"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.not_in_it")}</p>
      <Equation
        tex={String.raw`f_n = \frac{n\,c}{2L}, \qquad c = \sqrt{\frac{T}{\mu}}`}
        reads={p("model.own")}
        symbols={[
          symbol("f_n", "fn", "Hz"),
          symbol("n", "n"),
          symbol("c", "c", "m/s"),
          symbol("L", "L", "m"),
          symbol("T", "T", "N"),
          symbol(String.raw`\mu`, "mu", "kg/m"),
        ]}
      />
      <p>{p("model.meet")}</p>
    </>
  );
}

export function AeolianComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.law_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{St} = 0.195\left(1 - \frac{20.1}{\mathrm{Re}}\right) \\[4pt] \mathrm{Re} = \frac{v\,d}{\nu} \end{gathered}`}
        reads={p("computed.law")}
        symbols={[
          symbol(String.raw`\mathrm{St}`, "St"),
          symbol(String.raw`\mathrm{Re}`, "Re"),
          symbol("v", "v", "m/s"),
          symbol("d", "d", "m"),
          symbol(String.raw`\nu`, "nu", "m²/s"),
        ]}
      />
      <Equation
        tex={String.raw`f = \frac{0.195}{d}\left(v - \frac{20.1\,\nu}{d}\right)`}
        reads={p("computed.line")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("v", "v", "m/s"),
          symbol("d", "d", "m"),
          symbol(String.raw`\nu`, "nu", "m²/s"),
        ]}
      />
      <Equation
        tex={String.raw`s = \frac{v}{f} = \frac{d}{\mathrm{St}}`}
        reads={p("computed.path")}
        symbols={[
          symbol("s", "s", "m"),
          symbol("v", "v", "m/s"),
          symbol("f", "f", "Hz"),
          symbol("d", "d", "m"),
          symbol(String.raw`\mathrm{St}`, "St"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.others")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function AeolianTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.two")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.line")}</p>
      <p>{p("sweet.damper")}</p>
      <Linked text={p("sweet.bridge")} exhibit="flutter" />
    </>
  );
}

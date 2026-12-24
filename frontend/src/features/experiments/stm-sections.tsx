/**
 * The text below the needle's play: `StmModel`, `StmComputed`, `StmTrick`.
 *
 * Apart from `stm-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `stm-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FallChart } from "./stm-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.stm.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.stm.${key}`), symbol };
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

export function StmModel() {
  const { p, symbol } = useWords();
  const kappa = symbol(String.raw`\kappa`, "kappa", "1/nm");
  const current = symbol("I", "current", "nA");
  const gap = symbol("d", "gap", "nm");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\kappa = \frac{\sqrt{2\,m\,\varphi}}{\hbar}`}
        reads={p("model.kappa")}
        symbols={[
          kappa,
          symbol("m", "mass", "kg"),
          symbol(String.raw`\varphi`, "wall", "J"),
          symbol(String.raw`\hbar`, "hbar", "J·s"),
        ]}
      />
      <Equation
        tex={String.raw`I = \frac{2e^2}{h}\,U\,e^{-2\kappa d}`}
        reads={p("model.current")}
        symbols={[current, symbol("e", "charge", "C"), symbol("h", "planck", "J·s"), symbol("U", "voltage", "V"), gap]}
      />
      <p>{p("model.current_numbers")}</p>
      <Equation
        tex={String.raw`s = \frac{a}{\sqrt{2}}, \qquad \ell = \frac{a}{\sqrt{3}}`}
        reads={p("model.copper")}
        symbols={[symbol("s", "spacing", "nm"), symbol(String.raw`\ell`, "layer", "nm"), symbol("a", "cell", "nm")]}
      />
      <p>{p("model.swell")}</p>
      <Equation
        tex={String.raw`z_{n+1} = z_n + g\,\frac{\ln(I_n/I_0)}{2\kappa}`}
        reads={p("model.control")}
        symbols={[
          symbol("z_n", "height", "nm"),
          symbol("g", "gain"),
          symbol("I_n", "current_n", "nA"),
          symbol("I_0", "set", "nA"),
          kappa,
        ]}
      />
      <p>{p("model.real")}</p>
    </>
  );
}

export function StmComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.points")}</p>
      <Equation
        tex={String.raw`\Delta_n = (1 - g)^n\,\Delta_0`}
        reads={p("computed.left")}
        symbols={[
          symbol(String.raw`\Delta_n`, "off_n", "nm"),
          symbol(String.raw`\Delta_0`, "off_0", "nm"),
          symbol("g", "gain"),
          symbol("n", "steps"),
        ]}
      />
      <p>{p("computed.limit")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function StmTrick({ wallEv }: { wallEv: number | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.atom")}</p>
      {wallEv !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <FallChart wallEv={wallEv} />
          <figcaption className="text-center text-caption text-muted">{p("fall.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.tip")}</p>
      <Linked text={p("sweet.tunnel")} exhibit="tunnel" />
      <Linked text={p("sweet.governor")} exhibit="governor" />
    </>
  );
}

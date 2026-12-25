/**
 * The text below the play of the mirror on the Moon: `MoonmirrorModel`, `MoonmirrorComputed`, `MoonmirrorTrick`.
 *
 * Apart from `moonmirror-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `moonmirror-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ErrorChart } from "./moonmirror-views";
import type { Link } from "./simulate/moonmirror";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.moonmirror.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.moonmirror.${key}`), symbol };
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

/** The two spreadings, there and back, and the ground without a mirror. */
function PhotonEquations() {
  const { p, symbol } = useWords();
  const distance = symbol("d", "d", "m");
  const prism = symbol("D", "D", "m");
  const telescope = symbol("a", "a", "m");
  return (
    <>
      <Equation
        tex={String.raw`\frac{N_1}{N_0} = n\left(\frac{D}{\theta\,d}\right)^2`}
        reads={p("model.there")}
        symbols={[
          symbol("N_0", "N0"),
          symbol("N_1", "N1"),
          symbol("n", "n"),
          prism,
          symbol(String.raw`\theta`, "theta", "rad"),
          distance,
        ]}
      />
      <p>{p("model.there_numbers")}</p>
      <Equation
        tex={String.raw`\frac{N_2}{N_1} = 0.15\,s\left(\frac{a\,D}{\lambda\,d}\right)^2`}
        reads={p("model.back")}
        symbols={[
          symbol("N_2", "N2"),
          symbol("N_1", "N1"),
          symbol("s", "s"),
          telescope,
          prism,
          symbol(String.raw`\lambda`, "lambda", "m"),
          distance,
        ]}
      />
      <p>{p("model.back_numbers")}</p>
      <p>{p("model.fourth")}</p>
      <Equation
        tex={String.raw`\frac{N_2}{N_0} = p\left(\frac{a}{2\,d}\right)^2`}
        reads={p("model.ground")}
        symbols={[symbol("N_2", "N2"), symbol("N_0", "N0"), symbol("p", "p"), telescope, distance]}
      />
      <p>{p("model.ground_numbers")}</p>
    </>
  );
}

export function MoonmirrorModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`d = \frac{c\,t}{2}`}
        reads={p("model.time")}
        symbols={[symbol("d", "d", "m"), symbol("c", "c", "m/s"), symbol("t", "t", "s")]}
      />
      <p>{p("model.time_numbers")}</p>
      <PhotonEquations />
      <Equation
        tex={String.raw`\sigma = \sqrt{\frac{\sigma_S^2 + \sigma_A^2}{N}}`}
        reads={p("model.error")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "mm"),
          symbol(String.raw`\sigma_S`, "sigmaS", "mm"),
          symbol(String.raw`\sigma_A`, "sigmaA", "mm"),
          symbol("N", "N"),
        ]}
      />
      <p>{p("model.error_numbers")}</p>
      <p>{p("model.more")}</p>
      <Linked text={p("model.link_catseye")} exhibit="catseye" />
      <Linked text={p("model.link_moonbrake")} exhibit="moonbrake" />
    </>
  );
}

export function MoonmirrorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} N_0 &= \frac{E\,\lambda}{h\,c} \\ N_3 &= \eta\,N_2 \\ N &= N_3\,k \end{aligned}`}
        reads={p("computed.equation")}
        symbols={[
          symbol("N_0", "N0"),
          symbol("E", "E", "J"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("h", "h", "J·s"),
          symbol("c", "c", "m/s"),
          symbol("N_2", "N2"),
          symbol("N_3", "N3"),
          symbol(String.raw`\eta`, "eta"),
          symbol("N", "N"),
          symbol("k", "k"),
        ]}
      />
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MoonmirrorTrick({ link }: { link: Link | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {link && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ErrorChart link={link} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}

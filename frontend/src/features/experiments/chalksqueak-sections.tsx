/**
 * The text below the play of the squeaking chalk: `ChalksqueakModel`, `ChalksqueakComputed`, `ChalksqueakTrick`.
 *
 * Apart from `chalksqueak-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `chalksqueak-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SwayView } from "./chalksqueak-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.chalksqueak.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.chalksqueak.${key}`), symbol };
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

export function ChalksqueakModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v < v_c = \frac{(\mu_s - \mu_k)\,N}{\sqrt{4\pi\,\zeta\,k\,m}}`}
        reads={p("model.limit")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("v_c", "vc", "m/s"),
          symbol(String.raw`\mu_s`, "mus"),
          symbol(String.raw`\mu_k`, "muk"),
          symbol("N", "N", "N"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol("k", "k", "N/m"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("model.short")}</p>
      <Equation
        tex={String.raw`N = \frac{N_0}{1 \mp \mu_k \tan\alpha}`}
        reads={p("model.angle")}
        symbols={[
          symbol("N", "N", "N"),
          symbol("N_0", "N0", "N"),
          symbol(String.raw`\mu_k`, "muk"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{p("model.dots")}</p>
      <Linked text={p("model.bow")} exhibit="bowedstring" />
    </>
  );
}

export function ChalksqueakComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`f_0 = \frac{1.875^2}{2\pi L^2}\,\frac{d}{4}\sqrt{\frac{E}{\varrho}}`}
        reads={p("computed.own")}
        symbols={[
          symbol("f_0", "f0", "Hz"),
          symbol("L", "L", "m"),
          symbol("d", "d", "m"),
          symbol("E", "E", "Pa"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} f = \frac{1}{t_1 + t_2}, \quad t_1 = \frac{2\,\Delta F}{k\,v} \\[4pt] t_2 = \frac{2}{\omega}\left(\pi - \arctan\frac{\Delta F\,\omega}{k\,v}\right) \end{gathered}`}
        reads={p("computed.pitch")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("t_1", "t1", "s"),
          symbol("t_2", "t2", "s"),
          symbol(String.raw`\Delta F`, "dF", "N"),
          symbol("k", "k", "N/m"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\omega`, "omega", "1/s"),
        ]}
      />
      <Equation
        tex={String.raw`\tan\alpha_w = \frac{1}{\mu_s}`}
        reads={p("computed.wedge")}
        symbols={[symbol(String.raw`\alpha_w`, "alphaw", "°"), symbol(String.raw`\mu_s`, "mus")]}
      />
      <p>{p("computed.dots")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ChalksqueakTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.springs")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SwayView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.break")}</p>
      <p>{p("sweet.lewin")}</p>
    </>
  );
}

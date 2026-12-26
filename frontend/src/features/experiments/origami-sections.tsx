/**
 * The text below the folded map's play: `OrigamiModel`, `OrigamiComputed`, `OrigamiTrick`.
 *
 * Apart from `origami-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `origami-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry } from "./exhibits";
import { WaysChart } from "./origami-views";
import { figures, type Fold } from "./simulate/origami";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.origami.symbols.${key}`),
    unit,
  });
  const shared = {
    alpha: symbol(String.raw`\alpha`, "alpha", "°"),
    theta: symbol(String.raw`\theta`, "theta", "°"),
    beta: symbol(String.raw`\beta`, "beta", "°"),
    b: symbol("b", "b", "mm"),
    xi: symbol(String.raw`\xi`, "xi"),
    zeta: symbol(String.raw`\zeta`, "zeta"),
  };
  return { p: (key: string) => t(`experiments.origami.${key}`), symbol, shared };
}

/** What a per cent of length brings in width at the reader's setting; none for a closed sheet and at right angles. */
function Widening({ fold }: { fold: Fold }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { widening } = figures(fold);
  if (widening === null) return <p>{t("experiments.origami.model.widening_none")}</p>;
  const digits = widening >= 9.995 ? 0 : widening >= 0.0995 ? 2 : 4;
  return <p>{t("experiments.origami.model.widening_now", { share: formatNumber(widening, digits, locale) })}</p>;
}

export function OrigamiModel({ fold }: { fold: Fold | null }) {
  const { p, symbol, shared } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tan\frac{\beta}{2} = \cos\alpha\,\tan\frac{\theta}{2}`}
        reads={p("model.link")}
        symbols={[shared.beta, shared.alpha, shared.theta]}
      />
      <p>{p("model.right")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \xi = \sin\alpha\,\sin\frac{\theta}{2} \\ \zeta = \frac{\cos\alpha}{\sqrt{1 - \xi^2}} \end{gathered}`}
        reads={p("model.shares")}
        symbols={[shared.xi, shared.zeta, shared.alpha, shared.theta]}
      />
      <Equation
        tex={String.raw`q = \frac{1}{\xi^2} - 1`}
        reads={p("model.widening")}
        symbols={[symbol("q", "q"), shared.xi]}
      />
      {fold && <Widening fold={fold} />}
      <Equation
        tex={String.raw`l = L\cos\alpha + b`}
        reads={p("model.packet")}
        symbols={[symbol("l", "l", "mm"), symbol("L", "L", "mm"), shared.alpha, shared.b]}
      />
      <p>{p("model.cost")}</p>
    </>
  );
}

export function OrigamiComputed() {
  const { p, shared } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sin\frac{\theta - \beta}{2} \\ {} = \frac{1 - \cos\alpha}{1 + \cos\alpha}\,\sin\frac{\theta + \beta}{2} \end{gathered}`}
        reads={p("computed.pull")}
        symbols={[shared.theta, shared.beta, shared.alpha]}
      />
      <p>{p("computed.rigid")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function OrigamiTrick({ fold }: { fold: Fold | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {fold && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaysChart fold={fold} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.cost")}</p>
      <p>{p("sweet.history")}</p>
      <p>
        {p("sweet.lightsail")}{" "}
        <TextLink href={exhibitEntry("lightsail").path}>{t("experiments.exhibits.lightsail.title")}</TextLink>
      </p>
    </>
  );
}

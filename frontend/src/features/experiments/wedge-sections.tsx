/**
 * The text below the play of the wedge that splits: `WedgeModel`, `WedgeComputed`, `WedgeTrick`.
 *
 * Apart from `wedge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `wedge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/wedge";
import { WorkView } from "./wedge-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.wedge.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.wedge.${key}`), symbol };
}

export function WedgeModel() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.faces")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Q = \frac{P}{2\tan(\alpha/2 + \varphi)} \\ \tan\varphi = \mu \end{gathered}`}
        reads={p("model.sideways")}
        symbols={[
          symbol("Q", "Q", "N"),
          symbol("P", "P", "N"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\mu`, "mu"),
        ]}
      />
      <p>{p("model.cap")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \alpha < 2\varphi \\ Z = 2Q\tan(\varphi - \alpha/2) \end{gathered}`}
        reads={p("model.sticks")}
        symbols={[
          symbol("Z", "Z", "N"),
          symbol("Q", "Q", "N"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\varphi`, "phi", "°"),
        ]}
      />
      <p>{p("model.dry")}</p>
      <p>
        {p("model.link_hammernail")}{" "}
        <TextLink href={exhibitEntry("hammernail").path}>{t("experiments.exhibits.hammernail.title")}</TextLink>
      </p>
      <p>
        {p("model.link_screwthread")}{" "}
        <TextLink href={exhibitEntry("screwthread").path}>{t("experiments.exhibits.screwthread.title")}</TextLink>
      </p>
    </>
  );
}

export function WedgeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P = 2N\left(\sin\tfrac{\alpha}{2} + \mu\cos\tfrac{\alpha}{2}\right) \\ Q = N\left(\cos\tfrac{\alpha}{2} - \mu\sin\tfrac{\alpha}{2}\right) \end{gathered}`}
        reads={p("computed.balance")}
        symbols={[
          symbol("P", "P", "N"),
          symbol("Q", "Q", "N"),
          symbol("N", "N", "N"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\mu`, "mu"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WedgeTrick({ start }: { start: Setup | undefined }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <WorkView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("work.caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\begin{gathered} w = 2z\tan\tfrac{\alpha}{2} \\ \eta = \frac{\tan(\alpha/2)}{\tan(\alpha/2 + \varphi)} \end{gathered}`}
        reads={p("sweet.share")}
        symbols={[
          symbol("w", "w", "mm"),
          symbol("z", "z", "mm"),
          symbol(String.raw`\eta`, "eta"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\varphi`, "phi", "°"),
        ]}
      />
      <p>{p("sweet.measured")}</p>
    </>
  );
}

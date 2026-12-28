/**
 * The text below the play of the page of the bent paper clip: `PaperclipModel`, `PaperclipComputed`, `PaperclipTrick`.
 *
 * Apart from `paperclip-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `paperclip-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { PaperclipRequest } from "@/shared/types/experiments";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./paperclip-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.paperclip.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.paperclip.${key}`), symbol };
}

export function PaperclipModel() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.tired")}</p>
      <p>
        {p("model.link_raft")}{" "}
        <TextLink href={exhibitEntry("bubbleraft").path}>{t("experiments.exhibits.bubbleraft.title")}</TextLink>
      </p>
      <p>{p("model.outside")}</p>
      <Equation
        tex={String.raw`\varepsilon = \frac{1}{2}\cdot\frac{d}{2}\cdot\frac{\Delta\varphi}{L}`}
        reads={p("model.strain")}
        symbols={[
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("d", "d", "mm"),
          symbol(String.raw`\Delta\varphi`, "dphi", "rad"),
          symbol("L", "L", "mm"),
        ]}
      />
      <p>{p("model.bars")}</p>
      <Equation
        tex={String.raw`\varepsilon = \varepsilon_e\,n^{\,b} + \varepsilon_f\,n^{\,c}`}
        reads={p("model.life")}
        symbols={[
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("n", "n"),
          symbol(String.raw`\varepsilon_e`, "epsE"),
          symbol("b", "b"),
          symbol(String.raw`\varepsilon_f`, "epsF"),
          symbol("c", "c"),
        ]}
      />
      <p>{p("model.adding")}</p>
      <Equation
        tex={String.raw`D = \frac{1}{n_1} + \frac{1}{n_2} + \frac{1}{n_3} + \dots`}
        reads={p("model.sum")}
        symbols={[symbol("D", "D"), symbol(String.raw`n_1,\,n_2,\,\dots`, "ni")]}
      />
      <p>{p("model.debate")}</p>
    </>
  );
}

export function PaperclipComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.data")}</p>
      <p>{p("computed.bisect")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.scatter")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PaperclipTrick({ start }: { start: PaperclipRequest | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <TrickView setup={start} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.small")}</p>
      <p>{p("sweet.axles")}</p>
      <p>{p("sweet.comet")}</p>
    </>
  );
}

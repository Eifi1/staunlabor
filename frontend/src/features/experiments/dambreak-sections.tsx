/**
 * The text below the play of the page of the wall that is suddenly gone: `DambreakModel`, `DambreakComputed`, `DambreakTrick`.
 *
 * Apart from `dambreak-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `dambreak-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { DambreakRequest } from "@/shared/types/experiments";
import { TrickView } from "./dambreak-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.dambreak.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.dambreak.${key}`), symbol };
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

export function DambreakModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} u + 2\sqrt{g\,h} &= 2\,c \\ c &= \sqrt{g\,h_0} \end{aligned}`}
        reads={p("model.sum")}
        symbols={[
          symbol("u", "u", "m/s"),
          symbol("h", "h", "m"),
          symbol("g", "g", "m/s²"),
          symbol("c", "c", "m/s"),
          symbol("h_0", "h0", "m"),
        ]}
      />
      <p>{p("model.front")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h &= \frac{h_0}{9}\left(2 - \frac{x}{c\,t}\right)^2 \\ u &= \frac{2}{3}\left(c + \frac{x}{t}\right) \end{aligned}`}
        reads={p("model.ritter")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("u", "u", "m/s"),
          symbol("h_0", "h0", "m"),
          symbol("c", "c", "m/s"),
          symbol("x", "x", "m"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`q = \frac{4}{9}\,h_0 \cdot \frac{2}{3}\,c = \frac{8}{27}\,h_0\,c`}
        reads={p("model.flow")}
        symbols={[symbol("q", "q", "m²/s"), symbol("h_0", "h0", "m"), symbol("c", "c", "m/s")]}
      />
      <p>{p("model.friction")}</p>
      <p>{p("model.measured")}</p>
      <Linked text={p("model.link_dam")} exhibit="dam" />
    </>
  );
}

export function DambreakComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.shallow")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\partial h}{\partial t} + \frac{\partial (h\,u)}{\partial x} = 0 \\ \frac{\partial u}{\partial t} + u\,\frac{\partial u}{\partial x} + g\,\frac{\partial h}{\partial x} = -c_D\,\frac{u^2}{h} \end{gathered}`}
        reads={p("computed.equations")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("u", "u", "m/s"),
          symbol("x", "x", "m"),
          symbol("t", "t", "s"),
          symbol("g", "g", "m/s²"),
          symbol("c_D", "cD"),
        ]}
      />
      <p>{p("computed.chanson")}</p>
      <Equation
        tex={String.raw`h = \sqrt{\frac{2\,c_D\,u_s^2\,(x_s - x)}{g}}`}
        reads={p("computed.tip")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("c_D", "cD"),
          symbol("u_s", "us", "m/s"),
          symbol("x_s", "xs", "m"),
          symbol("x", "x", "m"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} (2 - v)^3 &= 24\,c_D\,v^2\,t\,\sqrt{\frac{g}{h_0}} \\ x_s &= \left(\frac{1}{2} + \frac{3}{4}\,v\right) c\,t \end{aligned}`}
        reads={p("computed.speed")}
        symbols={[
          symbol("v", "v"),
          symbol("c_D", "cD"),
          symbol("t", "t", "s"),
          symbol("g", "g", "m/s²"),
          symbol("h_0", "h0", "m"),
          symbol("x_s", "xs", "m"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.link_jump")} exhibit="jump" />
      <Linked text={p("computed.link_tsunami")} exhibit="tsunami" />
    </>
  );
}

export function DambreakTrick({ start }: { start: DambreakRequest | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <TrickView depth_m={start.depth_m} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.critical")}</p>
      <p>{p("sweet.johnstown")}</p>
    </>
  );
}

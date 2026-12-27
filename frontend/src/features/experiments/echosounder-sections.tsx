/**
 * The text below the echo sounder's play: `EchosounderModel`, `EchosounderComputed`, `EchosounderTrick`.
 *
 * Apart from `echosounder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `echosounder-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./echosounder-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Sounding } from "./simulate/echosounder";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.echosounder.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.echosounder.${key}`), symbol };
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

/** From the time to a distance: how fast sound runs in the sea. */
function TimeEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`e = \frac{\bar c\,t}{2}`}
        reads={p("model.half")}
        symbols={[symbol("e", "e", "m"), symbol(String.raw`\bar c`, "cbar", "m/s"), symbol("t", "t", "s")]}
      />
      <p>{p("model.half_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} c &= a_1 + a_2 T + a_3 T^2 + a_4 T^3 \\ &\quad + a_5 (S - 35) + a_6 z + a_7 z^2 \\ &\quad + a_8 T (S - 35) + a_9 T z^3 \end{aligned}`}
        reads={p("model.speed")}
        symbols={[
          symbol("c", "c", "m/s"),
          symbol("T", "T", "°C"),
          symbol("S", "S", "‰"),
          symbol("z", "z", "m"),
          symbol(String.raw`a_1 \ldots a_9`, "a"),
        ]}
      />
      <p>{p("model.speed_numbers")}</p>
    </>
  );
}

/** From the distance to a depth: whose echo it is. */
function GroundEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`d = 2\,h\,\tan\frac{\beta}{2}`}
        reads={p("model.spot")}
        symbols={[symbol("d", "d", "m"), symbol("h", "h", "m"), symbol(String.raw`\beta`, "beta", "°")]}
      />
      <p>{p("model.spot_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} e &= h\,\cos\theta \\ \tan\theta' &= \sin\theta \end{aligned}`}
        reads={p("model.slope")}
        symbols={[
          symbol("e", "e", "m"),
          symbol("h", "h", "m"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol(String.raw`\theta'`, "theta_shown", "°"),
        ]}
      />
      <p>{p("model.slope_numbers")}</p>
    </>
  );
}

export function EchosounderModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <TimeEquations />
      <GroundEquations />
      <p>{p("model.trough")}</p>
      <p>{p("model.more")}</p>
      <Linked text={p("model.link_whalesong")} exhibit="whalesong" />
      <Linked text={p("model.link_soundbeam")} exhibit="soundbeam" />
      <Linked text={p("model.link_bat")} exhibit="bat" />
    </>
  );
}

export function EchosounderComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} e &= \min_{|\varphi| \le \beta/2} r(\varphi) \\ r\cos\varphi &= h(x + r\sin\varphi) \\ \frac{1}{\bar c} &= \frac{1}{z}\int_0^z \frac{\mathrm{d}z'}{c(z')} \end{aligned}`}
        reads={p("computed.equation")}
        symbols={[
          symbol("e", "e", "m"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\beta`, "beta", "°"),
          symbol("r", "r", "m"),
          symbol("h", "h_at", "m"),
          symbol("x", "x", "m"),
          symbol(String.raw`\bar c`, "cbar", "m/s"),
          symbol("c", "c", "m/s"),
          symbol("z", "z_hit", "m"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function EchosounderTrick({ sounding }: { sounding: Sounding | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {sounding && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView sounding={sounding} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}

/**
 * The text below the play of the string nobody plucks: `PianoanswersModel`, `PianoanswersComputed`, `PianoanswersTrick`.
 *
 * Apart from `pianoanswers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `pianoanswers-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TuningChart } from "./pianoanswers-views";
import type { Song } from "./simulate/pianoanswers";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.pianoanswers.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.pianoanswers.${key}`), symbol };
}

export function PianoanswersModel() {
  const { p, symbol } = useWords();
  const [delta, alpha, sung] = [
    symbol(String.raw`\delta`, "delta", "rad/s"),
    symbol(String.raw`\alpha`, "alpha", "1/s"),
    symbol("S", "S", "s"),
  ];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`f_{k,n} = n\,f_k\,\sqrt{\frac{1 + B\,n^2}{1 + B}}`}
        reads={p("model.partials")}
        symbols={[
          symbol("f_{k,n}", "fkn", "Hz"),
          symbol("n", "n"),
          symbol("f_k", "fk", "Hz"),
          symbol("k", "k"),
          symbol("B", "B"),
        ]}
      />
      <p>{p("model.pushes")}</p>
      <Equation
        tex={String.raw`\begin{aligned} G(\delta) &= \frac{\left|1 - e^{-(\alpha + i\delta)S}\right|}{\sqrt{\alpha^2 + \delta^2}} \\ \delta &= 2\pi\,(f_{k,n} - m f) \end{aligned}`}
        reads={p("model.gathered")}
        symbols={[
          symbol("G", "G", "s"),
          delta,
          alpha,
          sung,
          symbol("i", "i"),
          symbol("m", "m"),
          symbol("f", "f", "Hz"),
        ]}
      />
      <Equation
        tex={String.raw`\alpha = \frac{\ln 10}{T}`}
        reads={p("model.fading")}
        symbols={[alpha, symbol("T", "T", "s")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L_k &= 20\,\lg\frac{f_k\,A_k}{f\,G(0)} \\ A_k &= \sqrt{\textstyle\sum_{m,n} a_m^2\,G^2} \end{aligned}`}
        reads={p("model.level")}
        symbols={[symbol("L_k", "Lk", "dB"), symbol("A_k", "Ak", "s"), symbol("a_m", "am")]}
      />
      <p>{p("model.voice")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function PianoanswersComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} u &= 2v \left|\sum_{j=0}^{S f_k - 1} \left(e^{-(\alpha + i\delta)/f_k}\right)^{j}\right| \\ &\approx 2 f_k\,v\,G(\delta) \end{aligned}`}
        reads={p("computed.trips")}
        symbols={[
          symbol("u", "u", "m/s"),
          symbol("v", "v", "m/s"),
          symbol("j", "j"),
          symbol("f_k", "fk", "Hz"),
          symbol("S", "S", "s"),
        ]}
      />
      <p>{p("computed.solved")}</p>
    </>
  );
}

/** The trick's three curves: the page's own ringing time, the shortest and the longest, each after ten seconds of a pure tone. */
const RINGS: readonly Song[] = [3.4, 0.3, 10].map((ring_s) => ({
  voice: "whistle",
  key: 37,
  cents: 0,
  sing_s: 10,
  ring_s,
  free: "pedal",
  held: 37,
}));

export function PianoanswersTrick() {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "resonance" | "pianostretch" | "vowels") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.vowels")}</p>
      <p>{p("sweet.patience")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TuningChart songs={RINGS} />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\frac{\Delta f}{f} = \frac{3\,\ln 10}{4\pi\,N} \approx \frac{0.55}{N}`}
        reads={p("sweet.sharp")}
        symbols={[symbol(String.raw`\Delta f`, "Df", "Hz"), symbol("f", "f", "Hz"), symbol("N", "N")]}
      />
      <p>{p("sweet.third")}</p>
      <p>
        {p("sweet.links")} {link("resonance")}, {link("pianostretch")}, {link("vowels")}
      </p>
    </>
  );
}

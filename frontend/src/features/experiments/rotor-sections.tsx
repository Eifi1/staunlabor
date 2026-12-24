/**
 * The text below the play of the turning field: `RotorModel`, `RotorComputed`, `RotorTrick`.
 *
 * Apart from `rotor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `rotor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { KindsView } from "./rotor-views";
import type { Setup } from "./simulate/rotor";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rotor.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.rotor.${key}`), symbol };
}

/** Three coils' fields added up, and one coil's taken apart. */
function FieldEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.sum_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \vec B(t) = \sum_{k=0}^{2} \hat B \cos\!\left(2\pi f t - \tfrac{2\pi k}{3}\right) \vec e_k, \\[0.4em] |\vec B| = \tfrac{3}{2}\,\hat B \end{gathered}`}
        reads={p("model.sum")}
        symbols={[
          symbol(String.raw`\vec B`, "B", "T"),
          symbol(String.raw`\hat B`, "Bhat", "T"),
          symbol("f", "f", "Hz"),
          symbol("t", "t", "s"),
          symbol("k", "k"),
          symbol(String.raw`\vec e_k`, "ek"),
        ]}
      />
      <p>{p("model.sum_numbers")}</p>
      <p>{p("model.halves_intro")}</p>
      <Equation
        tex={String.raw`\hat B \cos\varphi\;\vec e(0) = \tfrac{1}{2}\hat B\,\vec e(\varphi) + \tfrac{1}{2}\hat B\,\vec e(-\varphi)`}
        reads={p("model.halves")}
        symbols={[
          symbol(String.raw`\hat B`, "Bhat", "T"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\vec e(\varphi)`, "ephi"),
        ]}
      />
    </>
  );
}

export function RotorModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <FieldEquations />
      <p>{p("model.slip_intro")}</p>
      <Equation
        tex={String.raw`s = \frac{n_0 - n}{n_0}, \qquad n_0 = \frac{60\,f}{p}`}
        reads={p("model.slip")}
        symbols={[
          symbol("s", "s"),
          symbol("n_0", "n0", "1/min"),
          symbol("n", "n", "1/min"),
          symbol("f", "f", "Hz"),
          symbol("p", "p"),
        ]}
      />
      <p>{p("model.slip_numbers")}</p>
      <Equation
        tex={String.raw`M = \frac{2\,M_k}{\dfrac{s}{s_k} + \dfrac{s_k}{s}}`}
        reads={p("model.kloss")}
        symbols={[symbol("M", "M", "Nm"), symbol("M_k", "Mk", "Nm"), symbol("s", "s"), symbol("s_k", "sk")]}
      />
      <p>{p("model.kloss_numbers")}</p>
      <p>{p("model.real")}</p>
      <p>
        {p("model.homopolar")}{" "}
        <TextLink href={exhibitEntry("homopolar").path}>{t("experiments.exhibits.homopolar.title")}</TextLink>
      </p>
      <p>
        {p("model.coins")}{" "}
        <TextLink href={exhibitEntry("coins").path}>{t("experiments.exhibits.coins.title")}</TextLink>
      </p>
    </>
  );
}

export function RotorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`J\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = M - M_L`}
        reads={p("computed.motion")}
        symbols={[
          symbol("J", "J", "kg·m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("t", "t", "s"),
          symbol("M", "M", "Nm"),
          symbol("M_L", "ML", "Nm"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RotorTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.wires")}</p>
      <p>{p("sweet.one")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <KindsView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.kinds_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.history")}</p>
    </>
  );
}

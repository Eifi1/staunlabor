/**
 * The text below the play of the superheavy elements: `SuperheavyModel`, `SuperheavyComputed`, `SuperheavyTrick`.
 *
 * Apart from `superheavy-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `superheavy-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { IslandView } from "./superheavy-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.superheavy.${part}.${key}`);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["periodic", "magicnuclei", "decay", "decaychain"] as const;

export function SuperheavyModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} R = j\,n\,\sigma\,\varepsilon \\ \tau = \frac{1}{R} \end{gathered}`}
        reads={m("rate")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "1/s" },
          { tex: "j", meaning: s("j"), unit: "1/s" },
          { tex: "n", meaning: s("n"), unit: "1/cm²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "cm²" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("barn")}</p>
      <Equation
        tex={String.raw`P_0 = e^{-t/\tau}`}
        reads={m("none")}
        symbols={[
          { tex: "P_0", meaning: s("P0") },
          { tex: "e", meaning: s("e") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("decay")}</p>
      <p>{m("errors")}</p>
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {m(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SuperheavyComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`n = \frac{d\,N_A}{M}`}
        reads={c("target")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "1/cm²" },
          { tex: "d", meaning: s("d"), unit: "g/cm²" },
          { tex: "N_A", meaning: s("NA"), unit: "1/mol" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \Delta t = -\tau \ln(1 - u) \\ \ell = -\frac{T}{\ln 2}\,\ln(1 - u) \end{gathered}`}
        reads={c("draws")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("gap"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "u", meaning: s("u") },
          { tex: String.raw`\ell`, meaning: s("life"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SuperheavyTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("rare")}</p>
      <p>{w("neutrons")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <IslandView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.superheavy.island.caption")}
        </figcaption>
      </figure>
      <p>{w("island")}</p>
    </>
  );
}

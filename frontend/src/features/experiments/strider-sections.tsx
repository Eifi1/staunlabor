/**
 * The text below the walking crank's play: `StriderModel`, `StriderComputed`, `StriderTrick`.
 *
 * Apart from `strider-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `strider-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Walker } from "./simulate/strider";
import { PathView } from "./strider-views";

/** The sentences and symbols of the page's own catalogue part. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.strider.model.${key}`),
    s: (key: string) => t(`experiments.strider.symbols.${key}`),
  };
}

/** Where two rods meet, and the order in which the joints follow. */
function JointEquation() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`p = \frac{r^2 - s^2 + D^2}{2D}, \qquad q = \pm\sqrt{r^2 - p^2}`}
        reads={m("meet")}
        symbols={[
          { tex: "r, s", meaning: s("rs"), unit: "cm" },
          { tex: "D", meaning: s("D"), unit: "cm" },
          { tex: "p", meaning: s("p"), unit: "cm" },
          { tex: "q", meaning: s("q"), unit: "cm" },
        ]}
      />
      <p>{m("chain")}</p>
      <p>{m("sticks")}</p>
    </>
  );
}

export function StriderModel() {
  const { m, s } = useWords();
  return (
    <>
      <JointEquation />
      <p>{m("foot")}</p>
      <Equation
        tex={String.raw`H(\varphi) = -\min_n\, y_n(\varphi)`}
        reads={m("hip")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "cm" },
          { tex: "y_n", meaning: s("yn"), unit: "cm" },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("hip_numbers")}</p>
      <Equation
        tex={String.raw`W = \sum_{\varphi = 0}^{360^\circ} \Delta x_{n^*}(\varphi), \qquad n^* = \underset{n}{\arg\min}\; y_n(\varphi)`}
        reads={m("way")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "cm" },
          { tex: String.raw`\Delta x_{n^*}`, meaning: s("dx"), unit: "cm" },
          { tex: "n^*", meaning: s("nstar") },
          { tex: "y_n", meaning: s("yn"), unit: "cm" },
        ]}
      />
      <p>{m("way_numbers")}</p>
    </>
  );
}

export function StriderComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.strider.computed.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`F = 3\,(N - 1) - 2\,G = 3 \cdot 7 - 2 \cdot 10 = 1`}
        reads={c("freedom")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: "N", meaning: s("N") },
          { tex: "G", meaning: s("G") },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("lengths")}</p>
      <p>{c("left_out")}</p>
      <p>
        {c("linkage")}{" "}
        <TextLink href={exhibitEntry("linkage").path}>{t("experiments.exhibits.linkage.title")}</TextLink>
      </p>
    </>
  );
}

export function StriderTrick({ walker }: { walker: Walker | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.strider.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {walker && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PathView walker={walker} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.strider.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("handover")}</p>
      <p>{w("wheel")}</p>
    </>
  );
}

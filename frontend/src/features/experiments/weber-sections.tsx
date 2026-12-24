/**
 * The text below the play of "A gram more or less": `WeberModel`, `WeberComputed`, `WeberTrick`.
 *
 * Apart from `weber-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `weber-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Hand } from "./simulate/weber";
import { ShareView } from "./weber-views";

/** Weber's law, the scatter behind it, and how often the larger of two is told. */
function ChanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.weber.model.${key}`);
  const s = (key: string) => t(`experiments.weber.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Delta I = k\,I`}
        reads={m("weber")}
        symbols={[
          { tex: String.raw`\Delta I`, meaning: s("dI"), unit: "g" },
          { tex: "k", meaning: s("k") },
          { tex: "I", meaning: s("I"), unit: "g" },
        ]}
      />
      <Equation
        tex={String.raw`\sigma(I) = \sqrt{(w\,I)^2 + s^2}`}
        reads={m("scatter")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "g" },
          { tex: "w", meaning: s("w") },
          { tex: "s", meaning: s("s"), unit: "g" },
        ]}
      />
      <Equation
        tex={String.raw`p = \Phi\!\left(\frac{\Delta I}{\sqrt{\sigma(I)^2 + \sigma(I + \Delta I)^2}}\right)`}
        reads={m("chance")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\Phi`, meaning: s("Phi") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\Delta I \approx 0.674 \cdot \sqrt{2}\;\sigma(I), \qquad k \approx 0.954\,w`}
        reads={m("need")}
        symbols={[
          { tex: String.raw`\Delta I`, meaning: s("dI"), unit: "g" },
          { tex: "k", meaning: s("k") },
        ]}
      />
    </>
  );
}

/** From the just noticeable step to a scale of what is felt: Fechner's and Stevens'. */
function FeelingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.weber.model.${key}`);
  const s = (key: string) => t(`experiments.weber.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`n = \frac{\ln(I/I_0)}{\ln(1 + k)}`}
        reads={m("fechner")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "I_0", meaning: s("I0"), unit: "g" },
        ]}
      />
      <p>{m("steps")}</p>
      <Equation
        tex={String.raw`\psi = c\,I^{\,a}`}
        reads={m("stevens")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi") },
          { tex: "c", meaning: s("c") },
          { tex: "a", meaning: s("a") },
        ]}
      />
    </>
  );
}

export function WeberModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.weber.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <ChanceEquations />
      <FeelingEquations />
      <p>{m("assumed")}</p>
      <p>
        {m("light")}{" "}
        <TextLink href={exhibitEntry("photometer").path}>{t("experiments.exhibits.photometer.title")}</TextLink>
      </p>
    </>
  );
}

export function WeberComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.weber.computed.${key}`);
  const s = (key: string) => t(`experiments.weber.symbols.${key}`);
  return (
    <>
      <p>{c("stairs")}</p>
      <Equation
        tex={String.raw`p^2 = \tfrac{1}{2} \quad\Rightarrow\quad p = 0.707`}
        reads={c("hovers")}
        symbols={[{ tex: "p", meaning: s("p") }]}
      />
      <p>{c("fit")}</p>
      <p>{c("few")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WeberTrick({ hand }: { hand: Hand }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.weber.sweet.trick")}</p>
      <p>{t("experiments.weber.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShareView hand={hand} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.weber.sweet.caption")}</figcaption>
      </figure>
    </>
  );
}

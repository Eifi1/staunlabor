/**
 * The text below the play of the scales for atoms: `MassspecModel`,
 * `MassspecComputed`, `MassspecTrick`.
 *
 * Apart from `massspec-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `massspec-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BalanceView } from "./massspec-views";

/** The circle's radius, the mass read off the plate, and how close two masses may be. */
function ModelEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.massspec.model.${key}`);
  const s = (key: string) => t(`experiments.massspec.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`q\,U = \tfrac{1}{2}\,m v^2, \quad q\,v\,B = \frac{m v^2}{r} \ \Rightarrow\ r = \frac{1}{B}\sqrt{\frac{2\,m\,U}{q}}`}
        reads={m("circle")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("circle_numbers")}</p>
      <Equation
        tex={String.raw`m = \frac{q\,B^2 d^2}{8\,U}, \qquad d = 2r`}
        reads={m("weigh")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("weigh_numbers")}</p>
      <Equation
        tex={String.raw`\frac{m}{\Delta m} = \frac{d}{2\,s} = \frac{r}{s}`}
        reads={m("slit")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\Delta m`, meaning: s("dm"), unit: "kg" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("slit_numbers")}</p>
    </>
  );
}

export function MassspecModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.massspec.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <ModelEquations />
      <p>{m("history")}</p>
      <p>
        {m("beam")} <TextLink href={exhibitEntry("beam").path}>{t("experiments.exhibits.beam.title")}</TextLink>
      </p>
    </>
  );
}

export function MassspecComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.massspec.computed.${key}`);
  const s = (key: string) => t(`experiments.massspec.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\bar m = \sum_i a_i\,m_i`}
        reads={c("mean")}
        symbols={[
          { tex: String.raw`\bar m`, meaning: s("mean"), unit: "u" },
          { tex: "a_i", meaning: s("a") },
          { tex: "m_i", meaning: s("mi"), unit: "u" },
        ]}
      />
      <p>{c("tube_intro")}</p>
      <Equation
        tex={String.raw`t = \frac{L}{v} = L\,\sqrt{\frac{m}{2\,q\,U}}`}
        reads={c("tube")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "U", meaning: s("U"), unit: "V" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function MassspecTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.massspec.sweet.trick")}</p>
      <p>{t("experiments.massspec.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BalanceView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.massspec.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}

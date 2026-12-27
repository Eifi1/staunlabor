/**
 * The text below the play of throwing to get about in space: `SpacethrowModel`, `SpacethrowComputed`, `SpacethrowTrick`.
 *
 * Apart from `spacethrow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `spacethrow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.spacethrow.${part}.${key}`);
}

export function SpacethrowModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\Delta v = u\,\frac{m}{M}`}
        reads={m("one")}
        symbols={[
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <p>{m("lighter")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v = \frac{u\,m}{M} + \frac{u\,m}{M - m} \\ {} + \frac{u\,m}{M - 2m} + \dots - v_0 \end{gathered}`}
        reads={m("sum")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M_first"), unit: "kg" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{d}{v}`}
        reads={m("time")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("together")}</p>
      <p>{m("real")}</p>
      <p>
        {m("docking_link")}{" "}
        <TextLink href={exhibitEntry("docking").path}>{t("experiments.exhibits.docking.title")}</TextLink>
      </p>
      <p>
        {m("boatwalk_link")}{" "}
        <TextLink href={exhibitEntry("boatwalk").path}>{t("experiments.exhibits.boatwalk.title")}</TextLink>
      </p>
    </>
  );
}

export function SpacethrowComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`v_\infty = u\,\ln\frac{M}{M_1}`}
        reads={c("limit")}
        symbols={[
          { tex: String.raw`v_\infty`, meaning: s("vinf"), unit: "m/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "M", meaning: s("M_first"), unit: "kg" },
          { tex: "M_1", meaning: s("M1"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`W = \frac{1}{2}\,\frac{m\,(M - m)}{M}\,u^2`}
        reads={c("work")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "m", meaning: s("m_thrown"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SpacethrowTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("parts")}</p>
      <p>
        {w("jet")} <TextLink href={exhibitEntry("staging").path}>{t("experiments.exhibits.staging.title")}</TextLink>
      </p>
    </>
  );
}

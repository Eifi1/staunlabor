/**
 * The text below the play of the lamp that takes all colours: `SodiumModel`,
 * `SodiumComputed`, `SodiumTrick`.
 *
 * Apart from `sodium-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `sodium-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Look } from "./simulate/sodium";
import { TwinView } from "./sodium-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sodium.${part}.${key}`);
}

function ToExhibit({ exhibit }: { exhibit: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>;
}

export function SodiumModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`X = \sum_\lambda S(\lambda)\,R(\lambda)\,\bar x(\lambda)`}
        reads={m("sum")}
        symbols={[
          { tex: "X", meaning: s("X") },
          { tex: "S", meaning: s("S") },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\bar x`, meaning: s("xbar") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
        ]}
      />
      <p>
        {m("sodium")} {m("balmer")} <ToExhibit exhibit="balmer" />
      </p>
      <Equation
        tex={String.raw`\frac{X}{X_n} = \frac{Y}{Y_n} = \frac{Z}{Z_n} = R(\lambda_0)`}
        reads={m("single")}
        symbols={[
          { tex: "X, Y, Z", meaning: s("XYZ") },
          { tex: "X_n, Y_n, Z_n", meaning: s("XYZn") },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\lambda_0`, meaning: s("lambda0"), unit: "nm" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>
        {m("metamer")} <ToExhibit exhibit="shadows" />
      </p>
      <p>{m("cri")}</p>
    </>
  );
}

export function SodiumComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("data")}</p>
      <Equation
        tex={String.raw`\begin{gathered} L^* = 116\,f\!\left(\tfrac{Y}{Y_n}\right) - 16 \\ a^* = 500\left[f\!\left(\tfrac{X}{X_n}\right) - f\!\left(\tfrac{Y}{Y_n}\right)\right] \\ b^* = 200\left[f\!\left(\tfrac{Y}{Y_n}\right) - f\!\left(\tfrac{Z}{Z_n}\right)\right] \end{gathered}`}
        reads={c("lab")}
        symbols={[
          { tex: "L^*", meaning: s("L") },
          { tex: "a^*", meaning: s("a") },
          { tex: "b^*", meaning: s("b") },
          { tex: "f", meaning: s("f") },
          { tex: "X, Y, Z", meaning: s("XYZ") },
          { tex: "X_n, Y_n, Z_n", meaning: s("XYZn") },
        ]}
      />
      <Equation
        tex={String.raw`C^* = \sqrt{a^{*2} + b^{*2}}`}
        reads={c("chroma")}
        symbols={[
          { tex: "C^*", meaning: s("C") },
          { tex: "a^*", meaning: s("a") },
          { tex: "b^*", meaning: s("b") },
        ]}
      />
      <Equation
        tex={String.raw`x = \frac{\bar x_g + q\,\bar x_r}{s_g + q\,s_r}`}
        reads={c("twin")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: String.raw`\bar x_g, \bar x_r`, meaning: s("xgr") },
          { tex: "s_g, s_r", meaning: s("sgr") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function SodiumTrick({ start }: { start: Look | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("twin")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TwinView start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("any")}</p>
    </>
  );
}

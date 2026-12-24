/**
 * The text below the play on shorter without loss: `ZipModel`, `ZipComputed`, `ZipTrick`.
 *
 * Apart from `zip-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `zip-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Packed } from "./simulate/zip";
import { CourseView } from "./zip-views";

/** What a pointer costs, what the whole file does, and how few files can be shortened. */
export function ZipModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.zip.model.${key}`);
  const s = (key: string) => t(`experiments.zip.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`b = c_L + e_L + c_D + e_D`}
        reads={m("pointer")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "bit" },
          { tex: "c_L", meaning: s("cL"), unit: "bit" },
          { tex: "e_L", meaning: s("eL"), unit: "bit" },
          { tex: "c_D", meaning: s("cD"), unit: "bit" },
          { tex: "e_D", meaning: s("eD"), unit: "bit" },
        ]}
      />
      <p>{m("pointer_numbers")}</p>
      <p>{m("words")}</p>
      <Equation
        tex={String.raw`B = 3 + T + \sum_{i=1}^{m} b_i + E`}
        reads={m("file")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "bit" },
          { tex: "T", meaning: s("T"), unit: "bit" },
          { tex: "b_i", meaning: s("bi"), unit: "bit" },
          { tex: "m", meaning: s("m") },
          { tex: "E", meaning: s("E"), unit: "bit" },
        ]}
      />
      <p>{m("file_numbers")}</p>
      <Equation
        tex={String.raw`\frac{1 + 256 + \cdots + 256^{\,n-k}}{256^{\,n}} < \frac{1}{255 \cdot 256^{\,k-1}}`}
        reads={m("counting")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: s("byte") },
          { tex: "k", meaning: s("k"), unit: s("byte") },
        ]}
      />
      <p>{m("counting_numbers")}</p>
    </>
  );
}

export function ZipComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.zip.computed.${key}`);
  const s = (key: string) => t(`experiments.zip.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} L = \max_{1 \le D \le F}\ \max\,\{\ell \le 258 : \\[4pt] x_{i+j} = x_{i+j-D},\ 0 \le j < \ell\} \end{gathered}`}
        reads={c("longest")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: s("byte") },
          { tex: "D", meaning: s("D"), unit: s("byte") },
          { tex: "F", meaning: s("F"), unit: s("byte") },
          { tex: "x_i", meaning: s("x") },
          { tex: String.raw`\ell`, meaning: s("l"), unit: s("byte") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{c("text")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick, for the text in the play: how its file grows as the text is read. */
export function ZipTrick({ file, raw }: { file: Packed | null; raw: number }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.zip.sweet.trick")}</p>
      <p>{t("experiments.zip.sweet.again")}</p>
      {file && raw > 0 && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CourseView file={file} raw={raw} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.zip.course.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}

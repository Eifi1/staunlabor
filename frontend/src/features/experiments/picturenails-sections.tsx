/**
 * The text below the play of "Two nails, and one is not enough": `PicturenailsModel`, `PicturenailsComputed`,
 * `PicturenailsTrick`.
 *
 * `picturenails-page.tsx` holds the state and the play, `picturenails-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { table } from "./simulate/picturenails";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.picturenails.${part}.${key}`);
}

/** The symbols more than one formula uses. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    x1: { tex: "x_1", meaning: s("x1") },
    x2: { tex: "x_2", meaning: s("x2") },
    back1: { tex: "x_1^{-1}", meaning: s("back1") },
    back2: { tex: "x_2^{-1}", meaning: s("back2") },
    n: { tex: "n", meaning: s("n") },
  };
}

export function PicturenailsModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const { s, x1, x2, back1, back2 } = useSymbols();
  return (
    <>
      <p>{m("word")}</p>
      <p>{m("cancel")}</p>
      <Equation tex={String.raw`x_1\, x_2\, x_1^{-1} x_2^{-1}`} reads={m("trick")} symbols={[x1, x2, back1, back2]} />
      <Equation
        tex={String.raw`x_2\, x_2^{-1} = 1`}
        reads={m("without")}
        symbols={[x2, back2, { tex: "1", meaning: s("one") }]}
      />
      <p>{m("order")}</p>
      <p>{m("rings")}</p>
      <p>{m("real")}</p>
      <p>
        {m("knots")} <TextLink href={exhibitEntry("knots").path}>{t("experiments.exhibits.knots.title")}</TextLink>
      </p>
    </>
  );
}

export function PicturenailsComputed() {
  const c = useWords("computed");
  const { s, n } = useSymbols();
  return (
    <>
      <p>{c("search")}</p>
      <Equation
        tex={String.raw`[P, Q] = P\, Q\, P^{-1} Q^{-1}`}
        reads={c("more")}
        symbols={[
          { tex: "P, Q", meaning: s("PQ") },
          { tex: "P^{-1}, Q^{-1}", meaning: s("backPQ") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L_1 &= 2^n + 2^{n-1} - 2 \\ L_2 &= n^2 \end{aligned}`}
        reads={c("long")}
        symbols={[{ tex: "L_1", meaning: s("L1") }, { tex: "L_2", meaning: s("L2") }, n]}
      />
      <TurnsTable />
      <p>{c("picture")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** How many turns the two hangings have that fall from any one nail, for two to eight nails. */
function TurnsTable() {
  const c = useWords("table");
  return (
    <figure className="space-y-1">
      <table className="mx-auto text-right font-mono text-sm">
        <thead>
          <tr>
            {["nails", "one_by_one", "by_halves"].map((key) => (
              <th key={key} scope="col" className="px-2 align-bottom font-normal">
                {c(key)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table().map((row) => (
            <tr key={row.nails}>
              <td className="px-2">{row.nails}</td>
              <td className="px-2">{row.nail_by_nail}</td>
              <td className="px-2">{row.by_halves}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
    </figure>
  );
}

export function PicturenailsTrick() {
  const s = useWords("sweet");
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("how")}</p>
      <p>{s("try")}</p>
      <p>{s("two")}</p>
    </>
  );
}

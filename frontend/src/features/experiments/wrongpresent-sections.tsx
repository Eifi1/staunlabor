/**
 * The text below the play of the names out of a hat: `WrongpresentModel`, `WrongpresentComputed`, `WrongpresentTrick`.
 *
 * Apart from `wrongpresent-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `wrongpresent-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GuestsChart } from "./wrongpresent-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.wrongpresent.${part}.${key}`);
}

/** The exhibits this one stands beside: the same number, the same drawing by lot, the same law. */
const NEIGHBOURS = ["secretary", "hundredprisoners", "poissonrain"] as const;

export function WrongpresentModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const nobody = { tex: "p_0", meaning: s("p0") };
  const euler = { tex: "e", meaning: s("e") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p_0 &= 1 - 1 + \frac{1}{2} - \frac{1}{6} + \dots \\ &= \sum_{i=0}^{n} \frac{(-1)^i}{i!} \end{aligned}`}
        reads={m("sum")}
        symbols={[nobody, { tex: "n", meaning: s("n") }, { tex: "i", meaning: s("i") }]}
      />
      <Equation tex={String.raw`p_0 \to \frac{1}{e} \approx 0.368`} reads={m("limit")} symbols={[nobody, euler]} />
      <Equation
        tex={String.raw`p_k \approx \frac{1}{e \cdot k!}`}
        reads={m("law")}
        symbols={[{ tex: "p_k", meaning: s("pk") }, { tex: "k", meaning: s("k") }, euler]}
      />
      <Equation
        tex={String.raw`W = \frac{1}{p_0} \approx e \approx 2.72`}
        reads={m("until")}
        symbols={[{ tex: "W", meaning: s("W") }, nobody, euler]}
      />
      <p>{m("circle")}</p>
      <p>{m("history")}</p>
      <p>{m("more")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {NEIGHBOURS.map((exhibit) => (
          <li key={exhibit}>
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}

export function WrongpresentComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("draw")}</p>
      <Equation
        tex={String.raw`p_k = \frac{1}{k!} \sum_{i=0}^{n-k} \frac{(-1)^i}{i!}`}
        reads={c("exact")}
        symbols={[
          { tex: "p_k", meaning: s("pk") },
          { tex: "k", meaning: s("k") },
          { tex: "n", meaning: s("n") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function WrongpresentTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("balance")}</p>
      <Equation
        tex={String.raw`A = n \cdot \frac{1}{n} = 1`}
        reads={w("average")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{w("spread")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <GuestsChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.wrongpresent.guests.caption")}
        </figcaption>
      </figure>
      <p>{w("answer")}</p>
    </>
  );
}

/**
 * The text below the play on proving without telling: `ZeroknowledgeModel`, `ZeroknowledgeComputed`, `ZeroknowledgeTrick`.
 *
 * Apart from `zeroknowledge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `zeroknowledge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { inventedTape, realTape, type Setup } from "./simulate/zeroknowledge";
import { TapesView } from "./zeroknowledge-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.zeroknowledge.${part}.${key}`);
}

export function ZeroknowledgeModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const rounds = { tex: "n", meaning: s("n") };
  const many = { tex: "m", meaning: s("m") };
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("honest")}</p>
      <Equation
        tex={String.raw`p_1 = 1 - \frac{1}{m}`}
        reads={m("one")}
        symbols={[{ tex: "p_1", meaning: s("p1") }, many]}
      />
      <Equation
        tex={String.raw`p_n = \left(1 - \frac{1}{m}\right)^{n}`}
        reads={m("many")}
        symbols={[{ tex: "p_n", meaning: s("pn") }, many, rounds]}
      />
      <Equation
        tex={String.raw`N \ge \frac{\ln 100}{-\ln\left(1 - \frac{1}{m}\right)}`}
        reads={m("enough")}
        symbols={[{ tex: "N", meaning: s("N") }, { tex: String.raw`\ln`, meaning: s("ln") }, many]}
      />
      <p>{m("meaning")}</p>
      <p>{m("cave")}</p>
      <Equation
        tex={String.raw`h_n = \left(\frac{1}{2}\right)^{n}`}
        reads={m("half")}
        symbols={[{ tex: "h_n", meaning: s("hn") }, rounds]}
      />
      <p>{m("caps")}</p>
      <p>{m("history")}</p>
      <p>{m("use")}</p>
      <p>
        {m("more")}{" "}
        <TextLink href={exhibitEntry("fourcolours").path}>{t("experiments.exhibits.fourcolours.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("secretshare").path}>{t("experiments.exhibits.secretshare.title")}</TextLink>
      </p>
    </>
  );
}

export function ZeroknowledgeComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("maps")}</p>
      <p>{c("rounds")}</p>
      <p>{c("cheat")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The two films: eight rounds of the page's proof, and eight made up. */
const FILMED: Setup = { map: "middle", prover: "knows", shuffle: true, seed: 1, rounds: 0 };
const FILM_ROUNDS = 8;
const FILMS = { a: realTape(FILMED, FILM_ROUNDS), b: inventedTape(FILMED, FILM_ROUNDS) };

export function ZeroknowledgeTrick() {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("films")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TapesView
          tapes={[
            { name: w("film_a"), rounds: FILMS.a },
            { name: w("film_b"), rounds: FILMS.b },
          ]}
        />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("which")}</p>
      <Equation
        tex={String.raw`w = \frac{1}{3} \cdot \frac{1}{2} = \frac{1}{6}`}
        reads={w("pairs")}
        symbols={[{ tex: "w", meaning: s("w") }]}
      />
      <p>{w("live")}</p>
      <p>{w("answer")}</p>
    </>
  );
}

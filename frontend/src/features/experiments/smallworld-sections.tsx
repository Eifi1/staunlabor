/**
 * The text below the play of "Six handshakes round the world?": `SmallworldModel`, `SmallworldComputed`, `SmallworldTrick`.
 *
 * Apart from `smallworld-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `smallworld-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { Figures } from "@/shared/ui/widget";
import { exhibitEntry } from "./exhibits";
import { WORLD, WORLD_FRIENDS, randomRule, ringRule } from "./simulate/smallworld";
import { LettersView } from "./smallworld-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.smallworld.${part}.${key}`);
}

export function SmallworldModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const steps = { tex: "L", meaning: s("L") };
  const people = { tex: "n", meaning: s("n") };
  const friends = { tex: "k", meaning: s("k") };
  const start = { tex: "C_0", meaning: s("C0") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation tex={String.raw`L \approx \frac{n}{2k}`} reads={m("ring")} symbols={[steps, people, friends]} />
      <Equation
        tex={String.raw`L \approx \frac{\ln n}{\ln k}`}
        reads={m("random")}
        symbols={[steps, people, friends, { tex: String.raw`\ln`, meaning: s("ln") }]}
      />
      <p>{m("size")}</p>
      <Equation tex={String.raw`C_0 = \frac{3\,(k-2)}{4\,(k-1)}`} reads={m("circle")} symbols={[start, friends]} />
      <Equation
        tex={String.raw`C \approx C_0\,(1-p)^3`}
        reads={m("cubed")}
        symbols={[{ tex: "C", meaning: s("C") }, start, { tex: "p", meaning: s("p") }]}
      />
      <p>{m("why")}</p>
      <p>{m("real")}</p>
      <p>
        {m("epidemic_link")}{" "}
        <TextLink href={exhibitEntry("epidemic").path}>{t("experiments.exhibits.epidemic.title")}</TextLink>
      </p>
      <p>
        {m("pagerank_link")}{" "}
        <TextLink href={exhibitEntry("pagerank").path}>{t("experiments.exhibits.pagerank.title")}</TextLink>
      </p>
    </>
  );
}

export function SmallworldComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("moves")}</p>
      <p>{c("ways")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SmallworldTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("one")}</p>
      <p>{w("few")}</p>
      <p>{w("letters")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <LettersView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("facebook")}</p>
      <p>{w("world")}</p>
      <Figures
        title={w("world_title")}
        tiles={[
          { key: "ring", label: w("world_ring"), value: ringRule(WORLD, WORLD_FRIENDS), digits: 0 },
          { key: "random", label: w("world_random"), value: randomRule(WORLD, WORLD_FRIENDS), digits: 1 },
        ]}
      />
    </>
  );
}

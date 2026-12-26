/**
 * The text below the play of "Your friends have more friends than you": `FriendsfriendsModel`, `FriendsfriendsComputed`,
 * `FriendsfriendsTrick`.
 *
 * Apart from `friendsfriends-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `friendsfriends-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { StaticLegend, TextLink, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useChartHue } from "@/shared/state/palette-store";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MarketvilleView } from "./friendsfriends-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.friendsfriends.${part}.${key}`);
}

/** A sentence that leads to another exhibit. */
function Onward({ words, to }: { words: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function FriendsfriendsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const mean = { tex: String.raw`\mu`, meaning: s("mu") };
  const own = { tex: "x_i", meaning: s("x") };
  const people = { tex: "n", meaning: s("n") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation tex={String.raw`\mu = \frac{1}{n} \sum_i x_i`} reads={m("mean")} symbols={[mean, people, own]} />
      <Equation
        tex={String.raw`F = \frac{\sum_i x_i^2}{\sum_i x_i} = \mu + \frac{\sigma^2}{\mu}`}
        reads={m("listed")}
        symbols={[{ tex: "F", meaning: s("F") }, own, mean, { tex: String.raw`\sigma`, meaning: s("sigma") }]}
      />
      <p>{m("eight")}</p>
      <Equation
        tex={String.raw`\begin{gathered} G = \frac{1}{n} \sum_{(a,b)} \left( \frac{a}{b} + \frac{b}{a} \right) \ge \mu \\ \frac{a}{b} + \frac{b}{a} \ge 2 \end{gathered}`}
        reads={m("each")}
        symbols={[{ tex: "G", meaning: s("G") }, { tex: String.raw`a,\ b`, meaning: s("ab") }, people, mean]}
      />
      <p>{m("most")}</p>
      <p>{m("exception")}</p>
      <Onward words={m("buswait_link")} to="buswait" />
      <Onward words={m("smallworld_link")} to="smallworld" />
    </>
  );
}

export function FriendsfriendsComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("count")}</p>
      <p>{c("town")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FriendsfriendsTrick() {
  const w = useWords("sweet");
  const hue = useChartHue();
  // The hues of `MarketvilleView`'s bars.
  const bars = [
    { key: "people", label: w("bars_people"), color: hue(0) },
    { key: "names", label: w("bars_names"), color: hue(1) },
  ];
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("you")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <MarketvilleView />
        <StaticLegend entries={seriesLegendEntries(bars)} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("marketville")}</p>
      <p>{w("facebook")}</p>
      <p>{w("use")}</p>
      <p>{w("flu")}</p>
      <Onward words={w("epidemic_link")} to="epidemic" />
    </>
  );
}

/**
 * The text below the play on the Brazil nut in the shaken jar: `BrazilnutModel`, `BrazilnutComputed`, `BrazilnutTrick`. The page holds
 * the state and the play, `brazilnut-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { HeldView, SizeChart } from "./brazilnut-views";
import { exhibitEntry } from "./exhibits";
import {
  BOX,
  EQUAL_SHAKES,
  EQUAL_TO_TOP,
  GRAINS,
  held,
  LIFTS,
  mean,
  OTHER_MODEL_SIZE,
  REACH,
  SCAN_CYCLES,
  SHAKES_TO_TOP,
  sieveSize,
  SIZE,
  SIZES,
} from "./simulate/brazilnut";

function useWords(part: string) {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    w: (key: string, values?: Record<string, string>) => t(`experiments.brazilnut.${part}.${key}`, values),
    s: (key: string) => t(`experiments.brazilnut.symbols.${key}`),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** A try's new place, and when it counts. */
function TryEquations() {
  const { w, s } = useWords("model");
  const place = { tex: "x,\\ y", meaning: s("place") };
  const wanted = { tex: "x',\\ y'", meaning: s("wanted") };
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} x' &= x + (2a - 1)\,\delta \\ y' &= y - b\,\delta \end{aligned}`}
        reads={w("try")}
        symbols={[
          place,
          wanted,
          { tex: "a,\\ b", meaning: s("lots") },
          { tex: String.raw`\delta`, meaning: s("delta") },
        ]}
      />
      <Equation
        tex={String.raw`\sqrt{(x'-x_j)^2 + (y'-y_j)^2} \ge \frac{s_i + s_j}{2}`}
        reads={w("free")}
        symbols={[
          wanted,
          { tex: "x_j,\\ y_j", meaning: s("other") },
          { tex: "s_i", meaning: s("si") },
          { tex: "s_j", meaning: s("sj") },
        ]}
      />
    </>
  );
}

export function BrazilnutModel() {
  const { t } = useTranslation();
  const { w, s, n } = useWords("model");
  const link = (key: "sandpile" | "shakerfeed") => (
    <p>
      {w(`${key}_link`)} <TextLink href={exhibitEntry(key).path}>{t(`experiments.exhibits.${key}.title`)}</TextLink>
    </p>
  );
  return (
    <>
      <p>{w("intro")}</p>
      <TryEquations />
      <p>{w("wedge")}</p>
      <figure className="mx-auto w-full max-w-md space-y-2">
        <HeldView />
        <figcaption className="text-center text-caption text-muted">{w("held_caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`h = \frac{1}{2} + \sqrt{\frac{(s+1)^2}{4} - c^2} - \frac{s}{2}`}
        reads={w("held", { equal: n(held(1, 1), 0), two: n(held(2, 1), 2), three: n(held(3, 1), 2) })}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: "s", meaning: s("s") },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <p>{w("not_sieve")}</p>
      <Equation
        tex={String.raw`s^* = \frac{\sqrt{3}}{2 - \sqrt{3}}`}
        reads={w("sieve", { sieve: n(sieveSize(), 2), most: n(SIZE[1], 0) })}
        symbols={[{ tex: "s^*", meaning: s("sieve") }]}
      />
      {link("sandpile")}
      {link("shakerfeed")}
    </>
  );
}

export function BrazilnutComputed() {
  const { w, n } = useWords("computed");
  return (
    <>
      <p>{w("rounds", { grains: n(GRAINS, 0), box: n(BOX, 0), reach: n(REACH, 1) })}</p>
      <p>{w("top")}</p>
      <p>{w("own")}</p>
      <p>{w("other", { other: n(OTHER_MODEL_SIZE, 1) })}</p>
      <p>{w("left_out")}</p>
    </>
  );
}

export function BrazilnutTrick() {
  const { w, n } = useWords("sweet");
  const strong = SHAKES_TO_TOP[LIFTS.indexOf(1)];
  const shakes = (size: (typeof SIZES)[number]) => n(mean(strong[SIZES.indexOf(size)]), 0);
  const [one, three] = SCAN_CYCLES;
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("tries")}</p>
      <p>{w("sizes", { small: shakes(1.5), double: shakes(2), triple: shakes(3) })}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <SizeChart />
        <figcaption className="text-center text-caption text-muted">{w("sizes_caption")}</figcaption>
      </figure>
      <p>
        {w("equal", {
          up: n(EQUAL_TO_TOP.filter((shake) => shake !== null).length, 0),
          shakes: n(EQUAL_SHAKES, 0),
        })}
      </p>
      <p>{w("rolls")}</p>
      <p>{w("scan", { one: n(one, 0), three: n(three, 0) })}</p>
      <p>{w("weight")}</p>
    </>
  );
}

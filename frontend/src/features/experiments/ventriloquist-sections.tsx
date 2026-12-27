/**
 * The text below the ventriloquist's play: `VentriloquistModel`, `VentriloquistComputed`, `VentriloquistTrick`. The page holds
 * the state and the play, `ventriloquist-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShareChart } from "./ventriloquist-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ventriloquist.${part}.${key}`);
}

/** The eye's weight, the place heard, and what is left of the scatter. */
function MeanEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const spreads = [
    { tex: String.raw`\sigma_V`, meaning: s("sV"), unit: "°" },
    { tex: String.raw`\sigma_A`, meaning: s("sA"), unit: "°" },
  ];
  return (
    <>
      <Equation
        tex={String.raw`w_V = \frac{1/\sigma_V^2}{1/\sigma_V^2 + 1/\sigma_A^2}`}
        reads={m("weight")}
        symbols={[{ tex: "w_V", meaning: s("wV") }, ...spreads]}
      />
      <Equation
        tex={String.raw`\bar s = w_V\, d`}
        reads={m("place")}
        symbols={[
          { tex: String.raw`\bar s`, meaning: s("heard"), unit: "°" },
          { tex: "w_V", meaning: s("wV") },
          { tex: "d", meaning: s("d"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\sigma_{AV} = \frac{\sigma_A\,\sigma_V}{\sqrt{\sigma_A^2 + \sigma_V^2}}`}
        reads={m("spread")}
        symbols={[{ tex: String.raw`\sigma_{AV}`, meaning: s("sAV"), unit: "°" }, ...spreads]}
      />
    </>
  );
}

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["locate", "to_locate"],
    ["soundflash", "to_soundflash"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function VentriloquistModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <MeanEquations />
      <p>{m("measured")}</p>
      <p>{m("untrained")}</p>
      <p>{m("one_source")}</p>
      <Neighbours />
    </>
  );
}

export function VentriloquistComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x_A &= \sigma_A\, z_1 \\ x_V &= d + \sigma_V\, z_2 \\ s &= (1 - w_V)\, x_A + w_V\, x_V \end{aligned}`}
        reads={c("word")}
        symbols={[
          { tex: "x_A", meaning: s("xA"), unit: "°" },
          { tex: "x_V", meaning: s("xV"), unit: "°" },
          { tex: "s", meaning: s("s"), unit: "°" },
          { tex: "z_1, z_2", meaning: s("z") },
          { tex: String.raw`\sigma_A,\ \sigma_V`, meaning: s("both_spreads"), unit: "°" },
          { tex: "d", meaning: s("d"), unit: "°" },
          { tex: "w_V", meaning: s("wV") },
        ]}
      />
      <p>{c("draws")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VentriloquistTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("blur")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShareChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("gain")}</p>
    </>
  );
}

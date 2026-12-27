/**
 * The text below the size-weight play: `SizeweightModel`, `SizeweightComputed`, `SizeweightTrick`. The page holds the state
 * and the play, `sizeweight-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PullChart } from "./sizeweight-views";

/** What is felt: the weights, and the densities times how much they count. */
function FeltEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sizeweight.model.${key}`);
  const s = (key: string) => t(`experiments.sizeweight.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`d_1 = \frac{w_1}{V_1}, \qquad d_2 = \frac{w_2}{V_2}`}
        reads={m("density")}
        symbols={[
          { tex: String.raw`d_1,\ d_2`, meaning: s("d"), unit: "g/cm³" },
          { tex: String.raw`w_1,\ w_2`, meaning: s("w"), unit: "g" },
          { tex: String.raw`V_1,\ V_2`, meaning: s("V"), unit: "cm³" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Delta\hat w = {} & 1.10\,(w_2 - w_1) \\ & {} + k\,(d_2 - d_1) \end{aligned}`}
        reads={m("felt")}
        symbols={[
          { tex: String.raw`\Delta\hat w`, meaning: s("felt"), unit: "g" },
          { tex: "k", meaning: s("k"), unit: "g/(g/cm³)" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} k = {} & 126.43 \\ & {} + \frac{45\,733}{\sigma\sqrt{2\pi}}\; e^{-(w_2 - w_1)^2/(2\sigma^2)} \end{aligned}`}
        reads={m("pull")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "g/(g/cm³)" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "g" },
        ]}
      />
    </>
  );
}

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["weber", "to_weber"],
    ["samegrey", "to_samegrey"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.sizeweight.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SizeweightModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sizeweight.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <FeltEquations />
      <p>{m("measured")}</p>
      <p>{m("forces")}</p>
      <p>{m("open")}</p>
      <Neighbours />
    </>
  );
}

export function SizeweightComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.sizeweight.computed.${key}`);
  const s = (key: string) => t(`experiments.sizeweight.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`1.10\,(w^* - w_1) = k \left(\frac{w_1}{V_1} - \frac{w^*}{V_2}\right)`}
        reads={c("balance")}
        symbols={[
          { tex: "w^*", meaning: s("balance"), unit: "g" },
          { tex: "w_1", meaning: s("w1"), unit: "g" },
          { tex: String.raw`V_1,\ V_2`, meaning: s("V"), unit: "cm³" },
          { tex: "k", meaning: s("k"), unit: "g/(g/cm³)" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SizeweightTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.sizeweight.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("hill")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PullChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("why")}</p>
    </>
  );
}

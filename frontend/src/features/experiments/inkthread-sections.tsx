/**
 * The text below the play on the ink in the pipe: `InkthreadModel`, `InkthreadComputed`, `InkthreadTrick`. The page holds the state and
 * the play, `inkthread-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { EdgeChart } from "./inkthread-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.inkthread.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    reynolds: { tex: String.raw`\mathrm{Re}`, meaning: s("Re") },
    density: { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
    speed: { tex: "v", meaning: s("v"), unit: "m/s" },
    width: { tex: "D", meaning: s("D"), unit: "m" },
    viscosity: { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
    friction: { tex: "f", meaning: s("f") },
    loss: { tex: String.raw`\frac{\Delta p}{L}`, meaning: s("dp"), unit: "Pa/m" },
  };
}

/** The number that decides, and the speed at which it reaches the border. */
function NumberEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{Re} = \frac{\rho\,v\,D}{\eta}`}
        reads={m("reynolds")}
        symbols={[by.reynolds, by.density, by.speed, by.width, by.viscosity]}
      />
      <Equation
        tex={String.raw`v_\mathrm{k} = \frac{2300\,\eta}{\rho\,D}`}
        reads={m("edge")}
        symbols={[{ tex: String.raw`v_\mathrm{k}`, meaning: s("vk"), unit: "m/s" }, by.viscosity, by.density, by.width]}
      />
    </>
  );
}

/** The pressure a metre of pipe costs, and its friction factor on both sides of the border. */
function LossEquations() {
  const m = useWords("model");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\Delta p}{L} = f\,\frac{\rho\,v^2}{2\,D}`}
        reads={m("loss")}
        symbols={[by.loss, by.friction, by.density, by.speed, by.width]}
      />
      <Equation
        tex={String.raw`\begin{aligned} f_\text{I} &= \frac{64}{\mathrm{Re}} \\[4pt] f_\text{II} &= \frac{0.3164}{\mathrm{Re}^{1/4}} \end{aligned}`}
        reads={m("friction")}
        symbols={[
          { tex: String.raw`f_\text{I}`, meaning: m("f_straight") },
          { tex: String.raw`f_\text{II}`, meaning: m("f_torn") },
          by.reynolds,
        ]}
      />
    </>
  );
}

export function InkthreadModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <NumberEquations />
      <p>{m("borders")}</p>
      <p>{m("measured")}</p>
      <LossEquations />
      <p>{m("numbers")}</p>
      <p>{m("energy")}</p>
    </>
  );
}

export function InkthreadComputed() {
  const c = useWords("computed");
  const by = useSymbols();
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \left(\frac{\Delta p}{L}\right)_\text{I} &= \frac{32\,\eta\,v}{D^2} \\[6pt] \left(\frac{\Delta p}{L}\right)_\text{II} &= 0.1582\,\frac{\rho^{3/4}\,\eta^{1/4}\,v^{7/4}}{D^{5/4}} \end{aligned}`}
        reads={c("explicit")}
        symbols={[by.loss, by.viscosity, by.speed, by.width, by.density]}
      />
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function InkthreadTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <EdgeChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("push")}</p>
      <p>
        {w("vessels")}{" "}
        <TextLink href={exhibitEntry("vessels").path}>{t("experiments.exhibits.vessels.title")}</TextLink>
      </p>
      <p>
        {w("unstir")} <TextLink href={exhibitEntry("unstir").path}>{t("experiments.exhibits.unstir.title")}</TextLink>
      </p>
    </>
  );
}

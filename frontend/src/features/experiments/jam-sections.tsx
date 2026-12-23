/**
 * The text below the play of the jam out of nothing: `JamModel`, `JamComputed`,
 * `JamTrick`.
 *
 * Apart from `jam-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `jam-views.tsx` the
 * drawings.
 */

import { useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./jam-views";
import { longRun, type Road } from "./simulate/jam";

/** The four rules, how many cars fit where nobody dawdles, and how many get through. */
function Rules() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.jam.model.${key}`);
  const s = (key: string) => t(`experiments.jam.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} v \leftarrow \min(v + 1,\; v_{\max},\; d) \\[4pt] v \leftarrow \max(v - 1,\; 0) \quad (p) \\[4pt] x \leftarrow x + v \end{gathered}`}
        reads={m("rules")}
        symbols={[
          { tex: "v", meaning: s("v") },
          { tex: String.raw`v_{\max}`, meaning: s("vmax") },
          { tex: "d", meaning: s("d") },
          { tex: "p", meaning: s("p") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <p>{m("scale")}</p>
      <Equation
        tex={String.raw`\varrho_c = \frac{1}{v_{\max} + 1}`}
        reads={m("edge")}
        symbols={[
          { tex: String.raw`\varrho_c`, meaning: s("rhoc") },
          { tex: String.raw`v_{\max}`, meaning: s("vmax") },
        ]}
      />
      <Equation
        tex={String.raw`J = \min(\varrho\, v_{\max},\; 1 - \varrho)`}
        reads={m("flow")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "1/s" },
          { tex: String.raw`\varrho`, meaning: s("rho") },
          { tex: String.raw`v_{\max}`, meaning: s("vmax") },
        ]}
      />
      <p>{m("stop")}</p>
    </>
  );
}

/** What is known with dawdling: the flow at one cell a second, and the jam's way back. */
function Dawdling() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.jam.model.${key}`);
  const s = (key: string) => t(`experiments.jam.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`w = (1 - p)\,\frac{\ell}{\tau}`}
        reads={m("back")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("measured")}</p>
      <Equation
        tex={String.raw`J = \frac{1 - \sqrt{1 - 4\,(1 - p)\,\varrho\,(1 - \varrho)}}{2}`}
        reads={m("exact")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "1/s" },
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\varrho`, meaning: s("rho") },
        ]}
      />
    </>
  );
}

export function JamModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.jam.model.intro")}</p>
      <Rules />
      <Dawdling />
    </>
  );
}

export function JamComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.jam.computed.${key}`);
  const s = (key: string) => t(`experiments.jam.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \bar v = \frac{1}{N\,T}\sum_{t=1}^{T}\sum_{k=1}^{N} v_k(t) \\[4pt] J = \frac{\varrho\,\bar v}{\tau} \end{gathered}`}
        reads={c("means")}
        symbols={[
          { tex: String.raw`\bar v`, meaning: s("vbar") },
          { tex: "N", meaning: s("N") },
          { tex: "T", meaning: s("T") },
          { tex: "v_k(t)", meaning: s("vk") },
          { tex: "J", meaning: s("J"), unit: "1/s" },
          { tex: String.raw`\varrho`, meaning: s("rho") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("chance")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function JamTrick({ road }: { road: Road }) {
  const { t } = useTranslation();
  // The curve is nineteen runs long: a slider under the hand does not wait for it.
  const { cars, dawdle, top } = useDeferredValue(road);
  const perHour = useMemo(() => longRun({ cars, dawdle, top }).per_hour, [cars, dawdle, top]);
  return (
    <>
      <p>{t("experiments.jam.sweet.hand_on")}</p>
      <p>{t("experiments.jam.sweet.room")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView cars={cars} dawdle={dawdle} top={top} perHour={perHour} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.jam.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.jam.sweet.tips")}</p>
      <p>{t("experiments.jam.sweet.help")}</p>
    </>
  );
}

/**
 * The text below the whip's play: `WhipcrackModel`, `WhipcrackComputed`, `WhipcrackTrick`. The page holds the state and
 * the play, `whipcrack-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { GainChart } from "./whipcrack-views";

/** Where to read on: the bang an aeroplane trails, and another cord whose moving part grows ever shorter. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["boom", "to_boom"],
    ["scale", "to_scale"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.whipcrack.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function WhipcrackModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.whipcrack.model.${key}`);
  const s = (key: string) => t(`experiments.whipcrack.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\tfrac{1}{2}\,m\,w^2 = \tfrac{1}{2}\,M\,w_0^2`}
        reads={m("energy")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "w_0", meaning: s("w0"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{m}{M} = \frac{r^3 - \tau^3}{1 - \tau^3}, \qquad r = \tau + (1 - \tau)\,\frac{x}{L}`}
        reads={m("cone")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`m\,w = M\,w_0\,\sqrt{\frac{m}{M}}`}
        reads={m("momentum")}
        symbols={[{ tex: String.raw`m\,w`, meaning: s("mw"), unit: "kg·m/s" }]}
      />
      <p>{m("pull")}</p>
      <Equation
        tex={String.raw`\begin{aligned} w_0 &= v_0 + u \\ v_{\text{tip}} &= w - u \\ v_{\text{loop}} &= \tfrac{1}{2}\,w - u \end{aligned}`}
        reads={m("room")}
        symbols={[
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: String.raw`v_{\text{tip}},\ v_{\text{loop}}`, meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("end")}</p>
      <p>{m("compared")}</p>
      <Neighbours />
    </>
  );
}

export function WhipcrackComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.whipcrack.computed.${key}`);
  const s = (key: string) => t(`experiments.whipcrack.symbols.${key}`);
  return (
    <>
      <p>{c("order")}</p>
      <Equation
        tex={String.raw`\frac{ds}{dt} = \tfrac{1}{2}\,w(s)`}
        reads={c("way")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`t = \int_0^{s} \frac{2\,ds'}{w(s')}`}
        reads={c("clock")}
        symbols={[{ tex: "s'", meaning: s("sp"), unit: "m" }]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function WhipcrackTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.whipcrack.sweet.${key}`);
  return (
    <>
      <p>{w("mass")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GainChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("loop")}</p>
      <p>{w("hand")}</p>
    </>
  );
}

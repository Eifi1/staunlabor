/**
 * The text below the play of the match and its strip: `MatchstickModel`, `MatchstickComputed`, `MatchstickTrick`.
 *
 * Apart from `matchstick-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `matchstick-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./matchstick-views";

export function MatchstickModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.matchstick.model.${key}`);
  const s = (key: string) => t(`experiments.matchstick.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`r = \sqrt{\frac{F}{\pi\,n\,H}}`}
        reads={m("spots")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "n", meaning: s("n") },
          { tex: "H", meaning: s("H"), unit: "Pa" },
        ]}
      />
      <Equation
        tex={String.raw`q = \mu\,H\,v`}
        reads={m("heat")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "W/m²" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "H", meaning: s("H"), unit: "Pa" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta T = \frac{q\,r}{\kappa}\,\frac{1}{\sqrt{1 + \dfrac{\pi\,r\,v}{8\,D}}}`}
        reads={m("flash")}
        symbols={[
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: "q", meaning: s("q"), unit: "W/m²" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "W/(m·K)" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "D", meaning: s("D"), unit: "m²/s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("chemistry")}</p>
      <p>{m("history")}</p>
      <p>
        {m("flame")}{" "}
        <TextLink href={exhibitEntry("fireflame").path}>{t("experiments.exhibits.fireflame.title")}</TextLink>
      </p>
    </>
  );
}

export function MatchstickComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.matchstick.computed.${key}`);
  const s = (key: string) => t(`experiments.matchstick.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v_z = \frac{h + \sqrt{h^2 + (a\,\Delta T)^2}}{a^2} \\[4pt] a = \frac{\mu\,H\,r}{\kappa}, \quad h = \frac{\pi\,r\,\Delta T^2}{16\,D} \end{gathered}`}
        reads={c("speed")}
        symbols={[
          { tex: "v_z", meaning: s("vz"), unit: "m/s" },
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: "a", meaning: s("a"), unit: "K·s/m" },
          { tex: "h", meaning: s("h"), unit: "K²·s/m" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "H", meaning: s("H"), unit: "Pa" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "W/(m·K)" },
          { tex: "D", meaning: s("D"), unit: "m²/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta T_h = \frac{\mu\,F\,s}{m\,c}`}
        reads={c("balance")}
        symbols={[
          { tex: String.raw`\Delta T_h`, meaning: s("dTh"), unit: "K" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("open")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MatchstickTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.matchstick.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("speck")}</p>
      <p>{s("without")}</p>
    </>
  );
}

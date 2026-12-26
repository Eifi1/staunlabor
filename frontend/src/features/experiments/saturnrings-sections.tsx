/**
 * The text below the play of Saturn's rings: `SaturnringsModel`, `SaturnringsComputed`, `SaturnringsTrick`.
 *
 * Apart from `saturnrings-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `saturnrings-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { KnockChart } from "./saturnrings-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.saturnrings.${part}.${key}`);
}

export function SaturnringsModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const gm = { tex: "GM", meaning: s("gm"), unit: "m³/s²" };
  const r = { tex: "r", meaning: s("r"), unit: "m" };
  const thick = { tex: "H", meaning: s("thick"), unit: "m" };
  return (
    <>
      <p>{m("orbit")}</p>
      <Equation
        tex={String.raw`v = \sqrt{\frac{GM}{r}} \qquad T = \frac{2\pi r}{v}`}
        reads={m("speed")}
        symbols={[{ tex: "v", meaning: s("v"), unit: "m/s" }, gm, r, { tex: "T", meaning: s("round"), unit: "s" }]}
      />
      <p>{m("whole")}</p>
      <Equation
        tex={String.raw`v_\mathrm{S} = \sqrt{\frac{GM}{r_\mathrm{m}}}\;\frac{r}{r_\mathrm{m}}`}
        reads={m("disc")}
        symbols={[
          { tex: String.raw`v_\mathrm{S}`, meaning: s("disc"), unit: "m/s" },
          gm,
          { tex: String.raw`r_\mathrm{m}`, meaning: s("middle"), unit: "m" },
          r,
        ]}
      />
      <p>{m("keeler")}</p>
      <p>{m("made")}</p>
      <p>{m("thin")}</p>
      <Equation
        tex={String.raw`d = H\,\frac{W}{2\,r_\mathrm{a}}`}
        reads={m("scale")}
        symbols={[
          { tex: "d", meaning: s("model"), unit: "m" },
          thick,
          { tex: "W", meaning: s("wide"), unit: "m" },
          { tex: String.raw`r_\mathrm{a}`, meaning: s("out"), unit: "m" },
        ]}
      />
      <p>{m("edge")}</p>
      <p>
        {m("to_roche")} <TextLink href={exhibitEntry("roche").path}>{t("experiments.exhibits.roche.title")}</TextLink>
      </p>
      <p>
        {m("to_kirkwood")}{" "}
        <TextLink href={exhibitEntry("kirkwood").path}>{t("experiments.exhibits.kirkwood.title")}</TextLink>
      </p>
    </>
  );
}

export function SaturnringsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("clock")}</p>
      <Equation
        tex={String.raw`v_\mathrm{B} = v\,\cos B`}
        reads={c("sight")}
        symbols={[
          { tex: String.raw`v_\mathrm{B}`, meaning: s("sight"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "B", meaning: s("look"), unit: "°" },
        ]}
      />
      <p>{c("start")}</p>
      <Equation
        tex={String.raw`h_k = \varepsilon^k\, r\,\sin i`}
        reads={c("knocks")}
        symbols={[
          { tex: "h_k", meaning: s("height"), unit: "m" },
          { tex: String.raw`\varepsilon`, meaning: s("bounce") },
          { tex: "k", meaning: s("count") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "i", meaning: s("tilt"), unit: "°" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function SaturnringsTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("slow")}</p>
      <Equation
        tex={String.raw`w = v\,\frac{H/2}{r}`}
        reads={w("bob")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "H", meaning: s("thick"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{w("knock")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <KnockChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("stirred")}</p>
      <p>
        {w("to_disc")} <TextLink href={exhibitEntry("disc").path}>{t("experiments.exhibits.disc.title")}</TextLink>
      </p>
    </>
  );
}

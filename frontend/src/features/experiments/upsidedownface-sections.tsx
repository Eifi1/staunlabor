/**
 * The text below the play of the page on the turned-over eyes and mouth: `UpsidedownfaceModel`, `UpsidedownfaceComputed`,
 * `UpsidedownfaceTrick`. The page holds the state and the play, `upsidedownface-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PairsChart } from "./upsidedownface-views";

export function UpsidedownfaceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.upsidedownface.model.${key}`);
  const s = (key: string) => t(`experiments.upsidedownface.symbols.${key}`);
  return (
    <>
      <p>{m("measured")}</p>
      <p>{m("doubt")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \varphi_1 &= \varphi_0 - \tfrac{1}{2} h \\ \varphi_2 &= \varphi_0 + \tfrac{1}{2} h \end{aligned}`}
        reads={m("ways")}
        symbols={[
          { tex: String.raw`\varphi_1`, meaning: s("phi1"), unit: "°" },
          { tex: String.raw`\varphi_2`, meaning: s("phi2"), unit: "°" },
          { tex: String.raw`\varphi_0`, meaning: s("phi0"), unit: "°" },
          { tex: "h", meaning: s("h"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`H = h + 2\,v\,\tau`}
        reads={m("late")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "°" },
          { tex: "h", meaning: s("h"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "°/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("why")}</p>
      <p>{m("open")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {(["mask", "mentalrotation"] as const).map((id) => (
          <li key={id}>
            {m(`to_${id}`)} <TextLink href={exhibitEntry(id).path}>{t(`experiments.exhibits.${id}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}

export function UpsidedownfaceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.upsidedownface.computed.${key}`);
  const s = (key: string) => t(`experiments.upsidedownface.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} D &= \bar\varphi_2 - \bar\varphi_1 \\ s_D &= \sqrt{\frac{s_1^2}{n_1} + \frac{s_2^2}{n_2}} \end{aligned}`}
        reads={c("error")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "°" },
          { tex: String.raw`\bar\varphi_1,\ \bar\varphi_2`, meaning: s("means"), unit: "°" },
          { tex: "s_D", meaning: s("sD"), unit: "°" },
          { tex: "s_1,\\ s_2", meaning: s("s12"), unit: "°" },
          { tex: "n_1,\\ n_2", meaning: s("n12") },
        ]}
      />
      <Equation
        tex={String.raw`p = 1 - \frac{1 - r}{g}`}
        reads={c("guessing")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "r", meaning: s("r") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function UpsidedownfaceTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.upsidedownface.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("pairs")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PairsChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("answer")}</p>
    </>
  );
}

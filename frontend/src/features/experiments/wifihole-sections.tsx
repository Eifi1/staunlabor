/**
 * The text below the play of the dead spot in the room: `WifiholeModel`, `WifiholeComputed`, `WifiholeTrick`.
 *
 * Apart from `wifihole-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `wifihole-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/wifihole";
import { ArrowsView } from "./wifihole-views";

/** The strongest place on the line the phone lies on at the start. */
const STRONG_CM = 12.5;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.wifihole.${part}.${key}`);
}

/** Another exhibit, by its title, after the sentence that says why. */
function See({ exhibit, says }: { exhibit: Exhibit; says: string }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function WifiholeModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{c}{f}`}
        reads={m("wavelength")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("half")}</p>
      <Equation
        tex={String.raw`\rho = \frac{\cos\theta - \sqrt{\varepsilon - \sin^2\theta}}{\cos\theta + \sqrt{\varepsilon - \sin^2\theta}}`}
        reads={m("wall")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon") },
        ]}
      />
      <p>{m("material")}</p>
      <Equation
        tex={String.raw`\begin{gathered} S = \Bigl|\sum_k a_k\,e^{2\pi i\,r_k/\lambda}\Bigr| \\ a_k = \rho_k\,\frac{r_0}{r_k} \end{gathered}`}
        reads={m("sum")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "a_k", meaning: s("ak") },
          { tex: "r_k", meaning: s("rk"), unit: "m" },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
          { tex: String.raw`\rho_k`, meaning: s("rhok") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("antennas")}</p>
      <See exhibit="slits" says={m("slits_link")} />
      <See exhibit="microwave" says={m("microwave_link")} />
    </>
  );
}

export function WifiholeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("images")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P = P_0 &- 20\,\lg\frac{4\pi\,r_0}{\lambda} \\ &- D + 20\,\lg S \end{aligned}`}
        reads={c("level")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "dBm" },
          { tex: "P_0", meaning: s("P0"), unit: "dBm" },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "dB" },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{c("limit")}</p>
      <p>{c("loss")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WifiholeTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-3xl space-y-1">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <ArrowsView setup={start} label={t("experiments.wifihole.view_dead")} />
            <ArrowsView setup={{ ...start, x_cm: STRONG_CM }} label={t("experiments.wifihole.view_strong")} />
          </div>
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.wifihole.arrows.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("strong")}</p>
      <p>{w("move")}</p>
    </>
  );
}

/**
 * The text below the clock-keeping satellite's play: `SunsyncModel`, `SunsyncComputed`, `SunsyncTrick`.
 *
 * Apart from `sunsync-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `sunsync-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TiltChart } from "./sunsync-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sunsync.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** How fast the plane turns, and the tilt at which it keeps up with the Sun. */
function PlaneEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\dot\Omega = -\frac{3}{2}\,J_2 \left(\frac{R}{a}\right)^{2} n\,\cos i`}
        reads={m("turns")}
        symbols={[
          { tex: String.raw`\dot\Omega`, meaning: s("node"), unit: "rad/s" },
          { tex: "J_2", meaning: s("J2") },
          { tex: "R", meaning: s("R"), unit: "km" },
          { tex: "a", meaning: s("a"), unit: "km" },
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: "i", meaning: s("i"), unit: "°" },
        ]}
      />
      <p>{m("sides")}</p>
      <Equation
        tex={String.raw`\cos i_\odot = -\left(\frac{a}{12\,352\ \text{km}}\right)^{7/2}`}
        reads={m("sync")}
        symbols={[
          { tex: String.raw`i_\odot`, meaning: s("i_sun"), unit: "°" },
          { tex: "a", meaning: s("a"), unit: "km" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** The time from day to day, and along a lap. */
function TimeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`t = t_0 + \frac{\dot\Omega - \omega_\odot}{15^\circ/\text{h}}\,d`}
        reads={m("slip")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: "t_0", meaning: s("t0"), unit: "h" },
          { tex: String.raw`\dot\Omega`, meaning: s("node"), unit: "°/d" },
          { tex: String.raw`\omega_\odot`, meaning: s("sun"), unit: "°/d" },
          { tex: "d", meaning: s("d"), unit: "d" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\Delta = -\frac{\tan\varphi}{\tan i}`}
        reads={m("along")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "i", meaning: s("i"), unit: "°" },
        ]}
      />
      <p>{m("places")}</p>
    </>
  );
}

export function SunsyncModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PlaneEquations />
      <TimeEquations />
      <p>{m("real")}</p>
      <Linked text={m("gyroscope")} exhibit="gyroscope" />
      <Linked text={m("analemma")} exhibit="analemma" />
      <Linked text={m("geostation")} exhibit="geostation" />
    </>
  );
}

export function SunsyncComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`n = \sqrt{\frac{\mu}{a^3}}, \qquad a = R + h`}
        reads={c("lap")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "km³/s²" },
          { tex: "a", meaning: s("a"), unit: "km" },
          { tex: "R", meaning: s("R"), unit: "km" },
          { tex: "h", meaning: s("h"), unit: "km" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function SunsyncTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("why")}</p>
      <p>{w("tilt")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TiltChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.sunsync.chart.tilt_caption")}
        </figcaption>
      </figure>
      <p>{w("light")}</p>
      <Linked text={w("earthbulge")} exhibit="earthbulge" />
    </>
  );
}

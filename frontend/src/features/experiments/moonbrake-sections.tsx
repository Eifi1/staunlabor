/**
 * The text below the play of the Moon that brakes the day: `MoonbrakeModel`,
 * `MoonbrakeComputed`, `MoonbrakeTrick`.
 *
 * Apart from `moonbrake-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `moonbrake-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { MeetingsChart } from "./moonbrake-views";

/** The one store of angular momentum, and the Moon's rate by Kepler's law. */
function StoreEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.moonbrake.model.${key}`);
  const s = (key: string) => t(`experiments.moonbrake.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`L = C\,\omega + \mu\sqrt{G(M + m)\,a} = \text{const.}, \qquad C = 0.3307\,M R^2`}
        reads={m("store")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "C", meaning: s("C"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M, m", meaning: s("masses"), unit: "kg" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("store_numbers")}</p>
      <Equation
        tex={String.raw`n = \sqrt{\frac{G(M + m)}{a^3}}`}
        reads={m("kepler")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M, m", meaning: s("masses"), unit: "kg" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The torque, what it does to the day, and its heat. */
function TorqueEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.moonbrake.model.${key}`);
  const s = (key: string) => t(`experiments.moonbrake.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`N = \frac{L_M}{2}\,\frac{\dot a}{a}, \qquad \dot P = P\,\frac{N}{C\,\omega}`}
        reads={m("torque")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "N·m" },
          { tex: "L_M", meaning: s("LM"), unit: "kg·m²/s" },
          { tex: String.raw`\dot a`, meaning: s("adot"), unit: "m/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: String.raw`\dot P`, meaning: s("Pdot"), unit: "s/s" },
          { tex: "C", meaning: s("C"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
        ]}
      />
      <p>{m("torque_numbers")}</p>
      <Equation
        tex={String.raw`W = N\,(\omega - n)`}
        reads={m("heat")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "W" },
          { tex: "N", meaning: s("N"), unit: "N·m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "n", meaning: s("n"), unit: "rad/s" },
        ]}
      />
      <p>{m("heat_numbers")}</p>
    </>
  );
}

export function MoonbrakeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.moonbrake.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <StoreEquations />
      <TorqueEquations />
      <p>{m("rocks")}</p>
      <p>{m("end")}</p>
      <p>
        {m("tides")} <TextLink href={exhibitEntry("tides").path}>{t("experiments.exhibits.tides.title")}</TextLink>
      </p>
    </>
  );
}

export function MoonbrakeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.moonbrake.computed.${key}`);
  const s = (key: string) => t(`experiments.moonbrake.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\dot a = k\,\dot a_0\left(\frac{a_0}{a}\right)^{11/2} \ \Rightarrow\ a = a_0\left(1 + \frac{13}{2}\,\frac{k\,\dot a_0}{a_0}\,t\right)^{2/13}`}
        reads={c("rate")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "a_0", meaning: s("a0"), unit: "m" },
          { tex: String.raw`\dot a_0`, meaning: s("a0dot"), unit: "m/s" },
          { tex: "k", meaning: s("k") },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("back")}</p>
      <Equation
        tex={String.raw`\omega(a) = \frac{L - \mu\sqrt{G(M + m)\,a}}{C} = n(a)`}
        reads={c("meetings")}
        symbols={[
          { tex: String.raw`\omega(a)`, meaning: s("omega"), unit: "rad/s" },
          { tex: "n(a)", meaning: s("n"), unit: "rad/s" },
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "C", meaning: s("C"), unit: "kg·m²" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M, m", meaning: s("masses"), unit: "kg" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function MoonbrakeTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.moonbrake.sweet.trick")}</p>
      <p>{t("experiments.moonbrake.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeetingsChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.moonbrake.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}

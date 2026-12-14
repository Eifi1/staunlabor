/**
 * The text below Galileo's bells' play: `RampBuild`, `RampModel`, `RampComputed`, `RampTrick`.
 *
 * Apart from `ramp-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `ramp-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { OddView } from "./ramp-views";
import {
  HEAVIEST_KG,
  LIGHTEST_KG,
  LONGEST_M,
  RING_S,
  SHORTEST_M,
  WIDEST_GROOVE,
  figures,
  type Ramp,
} from "./simulate/ramp";

/** "Change the exhibit": the track's length, the groove's width, the ball's
 *  mass; what the ball speeds up with, its run, and its momentum at the foot. */
export function RampBuild({ ramp, onChange }: { ramp: Ramp; onChange: (next: Ramp) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ramp.change.${key}`);
  // The run's figures need a bell; one at the foot changes none of them.
  const f = figures(ramp, [ramp.length_m]);
  const widest = WIDEST_GROOVE * ramp.ball_m * 1000;
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("length")}
          unit="m"
          value={ramp.length_m}
          min={SHORTEST_M}
          max={LONGEST_M}
          step={0.1}
          digits={1}
          marks={[2]}
          hint={c("length_hint")}
          onChange={(v) => onChange({ ...ramp, length_m: Math.min(LONGEST_M, Math.max(SHORTEST_M, v)) })}
        />
        <SliderField
          label={c("groove")}
          unit="mm"
          value={ramp.groove_m * 1000}
          min={0}
          max={widest}
          step={1}
          digits={0}
          marks={[0, (ramp.ball_m * 1000) / 2]}
          hint={c("groove_hint")}
          onChange={(v) => onChange({ ...ramp, groove_m: Math.min(widest, Math.max(0, v)) / 1000 })}
        />
        <SliderField
          label={c("mass")}
          unit="kg"
          value={ramp.mass_kg}
          min={LIGHTEST_KG}
          max={HEAVIEST_KG}
          step={0.01}
          digits={2}
          log
          marks={[0.26]}
          hint={c("mass_hint")}
          onChange={(v) => onChange({ ...ramp, mass_kg: Math.min(HEAVIEST_KG, Math.max(LIGHTEST_KG, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "share", label: c("share"), value: f.share, digits: 3 },
          { key: "a", label: c("acceleration"), value: f.acceleration_m_s2, digits: 4, unit: "m/s²" },
          { key: "run", label: c("run"), value: f.run_s, digits: 2, unit: "s" },
          { key: "foot", label: c("foot"), value: f.foot_speed_m_s, digits: 2, unit: "m/s" },
          { key: "force", label: c("force"), value: f.force_n, digits: 3, unit: "N" },
          { key: "momentum", label: c("momentum"), value: f.foot_momentum, digits: 3, unit: "kg·m/s" },
        ]}
      />
    </WidgetCard>
  );
}

/** The motion and the bells: what happens, step by step. */
export function RampModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ramp.model.${key}`);
  const s = (key: string) => t(`experiments.ramp.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`s = \tfrac{1}{2}\,a\,t^2, \qquad v = a\,t`}
        reads={m("motion")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("odd")}</p>
      <Equation
        tex={String.raw`s(k\,\Delta t) - s\big((k - 1)\,\Delta t\big) = (2k - 1)\cdot s(\Delta t)`}
        reads={m("odd_reads")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("bells")}</p>
      <Equation
        tex={String.raw`t_k = \sqrt{\frac{2 s_k}{a}}, \qquad s_k = L\left(\frac{k}{N}\right)^2 \;\Rightarrow\; t_k = k\,\frac{T}{N}, \qquad T = \sqrt{\frac{2L}{a}}`}
        reads={m("beat")}
        symbols={[
          { tex: "t_k", meaning: s("tk"), unit: "s" },
          { tex: "s_k", meaning: s("sk"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "N", meaning: s("N") },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("rolling")}</p>
      <Equation
        tex={String.raw`a = \frac{g\,\sin\alpha}{1 + I/(m\,r_c^2)}, \qquad I = \tfrac{2}{5}\,m\,r^2; \qquad r_c = r:\; a = \tfrac{5}{7}\,g\,\sin\alpha`}
        reads={m("rolling_reads")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "r_c", meaning: s("rc"), unit: "m" },
        ]}
      />
      <p>{m("groove")}</p>
      <Equation
        tex={String.raw`r_c = \sqrt{r^2 - \left(\frac{w}{2}\right)^2}`}
        reads={m("groove_reads")}
        symbols={[{ tex: "w", meaning: s("w"), unit: "m" }]}
      />
      <p>{m("push")}</p>
      <Equation
        tex={String.raw`v_0 = a\,T = \sqrt{2\,a\,L}, \qquad s(t) = \tfrac{1}{2}\,a\,(t - T)^2`}
        reads={m("push_reads")}
        symbols={[{ tex: "v_0", meaning: s("v0"), unit: "m/s" }]}
      />
      <p>{m("momentum")}</p>
      <Equation
        tex={String.raw`\Delta p = F\,\Delta t = m\,a\,\Delta t`}
        reads={m("momentum_reads")}
        symbols={[
          { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "kg·m/s" },
          { tex: "F", meaning: s("F"), unit: "N" },
        ]}
      />
    </>
  );
}

/** How it is computed: closed forms, the rings worked out ahead, the sound. */
export function RampComputed() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.ramp.computed.${key}`);
  const s = (key: string) => t(`experiments.ramp.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`A_k(t) = e^{-(t - t_k)/\tau}, \qquad f_k = 440\ \text{Hz}\cdot 2^{(n_k - 69)/12}`}
        reads={t("experiments.ramp.computed.sound", { tau: formatNumber(RING_S, 1, locale) })}
        symbols={[
          { tex: "A_k", meaning: s("Ak") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "f_k", meaning: s("fk"), unit: "Hz" },
          { tex: "n_k", meaning: s("nk") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: the speed grows by equal steps, so the way does by odd numbers. */
export function RampTrick({ beats }: { beats: number }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.ramp.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <OddView beats={beats} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.ramp.odd.caption")}</figcaption>
      </figure>
      <p>{t("experiments.ramp.sweet.momentum")}</p>
      <p>{t("experiments.ramp.sweet.galileo")}</p>
    </>
  );
}

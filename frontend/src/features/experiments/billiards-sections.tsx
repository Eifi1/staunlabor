/**
 * The text below the billiards exhibit's play: `BilliardsBuildCard`,
 * `BilliardsModel`, `BilliardsTrick`, `BilliardsComputed`.
 *
 * Apart from `billiards-page.tsx` from the first line, as every exhibit is
 * since the size limits (Marcel, 2026-12-11): the page holds the state and the
 * play, `billiards-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { TrickView } from "./billiards-views";
import { CLOTH_FRICTION, figures, hit, makeShot, spinRatio, type Shot } from "./simulate/billiards";

/** The sliders: the cue ball's speed at the hit, m/s, and the cloth's friction. */
const SPEED = { min: 0.5, max: 4 } as const;
const FRICTION = { min: 0.1, max: 0.4 } as const;

const clamp = (v: number, range: { min: number; max: number }) => Math.min(range.max, Math.max(range.min, v));

/** How far a ball struck at its centre slides before it rolls, at this speed on this cloth: the object
 *  ball after a full hit, which leaves without spin at the cue ball's speed. */
const stunRollM = (shot: Shot) => figures(makeShot(0, 0, shot.speed_m_s, shot.friction)).target_roll_m;

export function BilliardsBuildCard({ shot, onBuild }: { shot: Shot; onBuild: (next: Shot) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(shot), [shot]);
  const f = (key: string) => t(`experiments.billiards.figures.${key}`);
  const tiles: Tile[] = [
    { key: "slide", label: f("slide"), value: shown.cue_slide_s, digits: 2, unit: "s" },
    { key: "roll", label: f("roll"), value: shown.cue_roll_m * 100, digits: 1, unit: "cm" },
    { key: "speed", label: f("speed"), value: shown.cue_speed_m_s, digits: 2, unit: "m/s" },
    { key: "target_roll", label: f("target_roll"), value: shown.target_roll_m * 100, digits: 1, unit: "cm" },
    { key: "stun_roll", label: f("stun_roll"), value: stunRollM(shot) * 100, digits: 1, unit: "cm" },
  ];
  return (
    <WidgetCard title={t("experiments.billiards.change.title")} hint={t("experiments.billiards.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.billiards.change.speed")}
          unit="m/s"
          value={shot.speed_m_s}
          min={SPEED.min}
          max={SPEED.max}
          step={0.1}
          digits={1}
          hint={t("experiments.billiards.change.speed_hint")}
          onChange={(v) => onBuild({ ...shot, speed_m_s: clamp(v, SPEED) })}
        />
        <SliderField
          label={t("experiments.billiards.change.friction")}
          unit=""
          value={shot.friction}
          min={FRICTION.min}
          max={FRICTION.max}
          step={0.01}
          digits={2}
          hint={t("experiments.billiards.change.friction_hint", { typical: formatNumber(CLOTH_FRICTION, 1, locale) })}
          onChange={(v) => onBuild({ ...shot, friction: clamp(v, FRICTION) })}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

export function BilliardsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.billiards.model.${key}`);
  const s = (key: string) => t(`experiments.billiards.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v_O = v\cos\varphi, \qquad v_C = v\sin\varphi`}
        reads={m("hit")}
        symbols={[
          { tex: "v_O", meaning: s("vO"), unit: "m/s" },
          { tex: "v_C", meaning: s("vC"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{R\,\omega}{v} = \frac52\cdot\frac{h}{R}`}
        reads={m("tip")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\vec u = \vec v - \vec w, \qquad \dot{\vec v} = -\mu g\,\hat u, \qquad \dot{\vec u} = -\tfrac72\,\mu g\,\hat u`}
        reads={m("slip")}
        symbols={[
          { tex: String.raw`\vec u`, meaning: s("u"), unit: "m/s" },
          { tex: String.raw`\vec w`, meaning: s("w"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta t = \frac{2\,u_0}{7\,\mu g}`}
        reads={m("parabola")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "u_0", meaning: s("u0"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\vec v_f = \tfrac57\,\vec v_0 + \tfrac27\,\vec w_0`}
        reads={m("final")}
        symbols={[
          { tex: String.raw`\vec v_f`, meaning: s("vf"), unit: "m/s" },
          { tex: String.raw`\vec v_0`, meaning: s("v0"), unit: "m/s" },
          { tex: String.raw`\vec w_0`, meaning: s("w0"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\tan\theta = \frac{\sin\varphi\,\cos\varphi}{\sin^2\varphi + \frac25}`}
        reads={m("rolling")}
        symbols={[{ tex: String.raw`\theta`, meaning: s("theta"), unit: "°" }]}
      />
      <Equation
        tex={String.raw`d = \frac{12}{49}\cdot\frac{v^2}{\mu g}`}
        reads={m("stun")}
        symbols={[{ tex: "d", meaning: s("d"), unit: "m" }]}
      />
    </>
  );
}

export function BilliardsTrick({ shot }: { shot: Shot }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const h = useMemo(() => hit(shot), [shot]);
  const shown = useMemo(() => figures(shot), [shot]);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <>
      <p>{t("experiments.billiards.sweet.intro")}</p>
      <TrickView shot={shot} hit={h} />
      <p className="text-sm text-secondary">{t("experiments.billiards.sweet.view_hint")}</p>
      <p>
        {t("experiments.billiards.sweet.now", {
          v0: n(Math.hypot(h.cue.vx_m_s, h.cue.vy_m_s), 2),
          w0: n(spinRatio(shot.tip) * shot.speed_m_s, 2),
          vf: n(shown.cue_speed_m_s, 2),
          cue: n(shown.cue_deg, 1),
        })}
      </p>
      <p>{t("experiments.billiards.sweet.stun")}</p>
      <p>
        {t("experiments.billiards.sweet.speed", {
          slide: n(shown.cue_slide_s, 2),
          roll: n(shown.cue_roll_m * 100, 0),
          speed: n(shot.speed_m_s, 1),
          stun: n(stunRollM(shot) * 100, 0),
        })}
      </p>
      <p>{t("experiments.billiards.sweet.approach")}</p>
    </>
  );
}

export function BilliardsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.billiards.computed.${key}`);
  const s = (key: string) => t(`experiments.billiards.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\vec p(t) = \vec p_0 + \vec v_0\,t - \tfrac12\,\mu g\,\hat u_0\,t^2 \quad (t \le \Delta t)`}
        reads={c("position")}
        symbols={[
          { tex: String.raw`\vec p`, meaning: s("p"), unit: "m" },
          { tex: String.raw`\vec p_0`, meaning: s("p0"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\hat u_0`, meaning: s("u0hat") },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

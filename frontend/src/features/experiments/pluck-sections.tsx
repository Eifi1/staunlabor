/**
 * The text below the pluck exhibit's play: `PluckBuild`, `PluckModel`, `PluckComputed`, `PluckTrick`.
 *
 * Apart from `pluck-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `pluck-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ModesView } from "./pluck-views";
import { figures, type Pluck, type PluckedString } from "./simulate/pluck";
import { Equation } from "@eifi1/ui-kit/math";

export function PluckBuild({
  string,
  pluck,
  onChange,
}: {
  string: PluckedString;
  pluck: Pluck;
  onChange: (next: PluckedString) => void;
}) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pluck.change.${key}`);
  // The open string: the fret's pluck fits it too, its slope only gentler.
  const open = figures(string, { ...pluck, stop: 1 });
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("tension")}
          unit="N"
          value={string.tension_n}
          min={30}
          max={490}
          step={0.5}
          digits={1}
          log
          marks={[121 / 4, 121, 484]}
          hint={c("tension_hint")}
          onChange={(v) => onChange({ ...string, tension_n: Math.min(490, Math.max(30, v)) })}
        />
        <SliderField
          label={c("density")}
          unit="g/m"
          value={string.density_kg_m * 1000}
          min={0.6}
          max={10}
          step={0.01}
          digits={2}
          log
          marks={[0.625, 2.5, 10]}
          hint={c("density_hint")}
          onChange={(v) => onChange({ ...string, density_kg_m: Math.min(10, Math.max(0.6, v)) / 1000 })}
        />
      </div>
      <Figures
        tiles={[
          { key: "speed", label: c("speed"), value: open.wave_speed_m_s, digits: 1, unit: "m/s" },
          { key: "open", label: c("open"), value: open.fundamental_hz, digits: 1, unit: "Hz" },
          { key: "period", label: c("period"), value: 1000 / open.fundamental_hz, digits: 2, unit: "ms" },
        ]}
      />
    </WidgetCard>
  );
}

export function PluckModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.pluck.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.pluck.model.intro")}</p>
      <Equation
        tex={String.raw`f_1 = \frac{1}{2L}\sqrt{\frac{T}{\mu}}, \qquad f_n = n\,f_1`}
        reads={t("experiments.pluck.model.tone")}
        symbols={[
          { tex: "f_1", meaning: s("f1"), unit: "Hz" },
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg/m" },
        ]}
      />
      <p>{t("experiments.pluck.model.fret")}</p>
      <Equation
        tex={String.raw`L = s\,L_0, \qquad \frac{f_1}{f_{1,0}} = \frac{1}{s}, \qquad \Delta = 1200\,\log_2\frac{1}{s}`}
        reads={t("experiments.pluck.model.interval")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "L_0", meaning: s("L0"), unit: "m" },
          { tex: "f_{1,0}", meaning: s("f10"), unit: "Hz" },
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "Cent" },
        ]}
      />
      <p>{t("experiments.pluck.model.pluck")}</p>
      <Equation
        tex={String.raw`y(x, t) = \sum_{n=1}^{\infty} a_n \sin\frac{n\pi x}{L}\,\cos(2\pi f_n t), \qquad a_n = \frac{2h}{n^2\pi^2\,\beta(1 - \beta)}\,\sin(n\pi\beta)`}
        reads={t("experiments.pluck.model.series")}
        symbols={[
          { tex: "y(x, t)", meaning: s("y"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "a_n", meaning: s("an"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\beta = p/L`, meaning: s("beta") },
        ]}
      />
      <p>{t("experiments.pluck.model.young")}</p>
      <p>{t("experiments.pluck.model.motion")}</p>
      <Equation
        tex={String.raw`y(x, t) = \tfrac{1}{2}\big[y_0^*(x - vt) + y_0^*(x + vt)\big], \qquad v = \sqrt{T/\mu}`}
        reads={t("experiments.pluck.model.dalembert")}
        symbols={[
          { tex: String.raw`y_0^*`, meaning: s("y0s"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`y\!\left(x, \frac{1}{2f_1}\right) = -\,y_0(L - x)`}
        reads={t("experiments.pluck.model.mirrored")}
        symbols={[{ tex: "y_0(x)", meaning: s("y0"), unit: "m" }]}
      />
    </>
  );
}

export function PluckComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pluck.computed.${key}`);
  const s = (key: string) => t(`experiments.pluck.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`F_n = T\,\frac{n\pi}{L}\,a_n`}
        reads={c("pull")}
        symbols={[
          { tex: "F_n", meaning: s("Fn"), unit: "N" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "a_n", meaning: s("an"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`A_n(t) = \frac{|F_n|}{\max_k |F_k|}\cdot\frac{|h|}{h_{\max}}\cdot e^{-n t/\tau}, \qquad \tau = 2\ \text{s}`}
        reads={c("decay")}
        symbols={[
          { tex: "A_n", meaning: s("An") },
          { tex: String.raw`h_{\max}`, meaning: s("hmax"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PluckTrick({ at }: { at: number }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pluck.sweet.trick")}</p>
      <p>{t("experiments.pluck.sweet.numbers")}</p>
      <p>{t("experiments.pluck.sweet.sources")}</p>
      <figure className="space-y-1">
        <ModesView at={at} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.pluck.trick.caption")}</figcaption>
      </figure>
    </>
  );
}

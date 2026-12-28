/**
 * The text below the cannon exhibit's play: `CannonBuild`, `CannonModel`, `CannonComputed`, `CannonTrick`.
 *
 * Apart from `cannon-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDownUp } from "lucide-react";
import { Button, LoadingState, StaticLegend, ToggleGroup, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { BallStackRequest, CannonContact, CannonFigures, CannonImpact } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BALL_HUES } from "./cannon-view";
import type { BallStack } from "./simulate/cannon";
import { G } from "./simulate/constants";
import { Equation } from "@eifi1/ui-kit/math";

/** A ball added to the stack takes its place's size: the exhibit's three,
 *  10, 7 and 5 cm, then each about 0.7 times the one below — a third of its
 *  weight, as in the exhibit. */
const BALL_SIZES_M = [0.1, 0.07, 0.05, 0.035, 0.025];

/** Each contact's first closing in a drop: the impact's, floor first. */
export function firstContacts(contacts: readonly CannonContact[]): CannonContact[] {
  const first = new Map<number, CannonContact>();
  for (const contact of contacts) if (!first.has(contact.contact)) first.set(contact.contact, contact);
  return [...first.values()].sort((a, b) => a.contact - b.contact);
}

/** What each contact is called: the floor and the balls by their sizes. */
function useContactNames(stack: Pick<BallStack, "balls">): string[] {
  const { t } = useTranslation();
  const locale = useLocale();
  const cm = (i: number) => `${formatNumber(stack.balls[i].diameter_m * 100, 0, locale)} cm`;
  return stack.balls.map((_, c) =>
    c === 0
      ? t("experiments.cannon.forces.floor_contact", { ball: cm(0) })
      : t("experiments.cannon.forces.ball_contact", { lower: cm(c - 1), upper: cm(c) }),
  );
}

/** Each contact of the impact: how hard, how deep, how long, how much momentum. */
export function ContactTable({ stack, contacts }: { stack: Pick<BallStack, "balls">; contacts: CannonContact[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const names = useContactNames(stack);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-caption text-muted">
          <tr>
            <th className="py-1 pr-3 font-normal">{t("experiments.cannon.forces.contact")}</th>
            <th className="py-1 pr-3 font-normal">{t("experiments.cannon.forces.peak")}</th>
            <th className="py-1 pr-3 font-normal">{t("experiments.cannon.forces.squash")}</th>
            <th className="py-1 pr-3 font-normal">{t("experiments.cannon.forces.duration")}</th>
            <th className="py-1 font-normal">{t("experiments.cannon.forces.impulse")}</th>
          </tr>
        </thead>
        <tbody>
          {contacts.map((c) => (
            <tr key={c.contact} className="border-t border-subtle">
              <td className="py-1 pr-3">{names[c.contact]}</td>
              <td className="py-1 pr-3">{n(c.peak_force_n, 0)} N</td>
              <td className="py-1 pr-3">{n(c.peak_overlap_m * 1000, 1)} mm</td>
              <td className="py-1 pr-3">{c.end_s === null ? "—" : `${n((c.end_s - c.start_s) * 1000, 1)} ms`}</td>
              <td className="py-1">{n(c.impulse_n_s, 2)} N·s</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The forces over the impact, one curve per contact. */
export function ForceChart({ stack, impact }: { stack: Pick<BallStack, "balls">; impact: CannonImpact }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const names = useContactNames(stack);
  const rows = useMemo(
    () =>
      impact.t_ms.map((ms, j) => {
        const row: Record<string, number> = { ms };
        impact.force_n.forEach((column, c) => (row[`f${c}`] = column[j]));
        return row;
      }),
    [impact],
  );
  const series = names.map((label, c) => ({ key: `f${c}`, label, color: hue(BALL_HUES[c]) }));
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.cannon.forces.force")} (N)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "ms",
          title: `${t("experiments.cannon.forces.time")} (ms)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function CannonBuild({
  stack,
  onChange,
}: {
  stack: BallStackRequest;
  onChange: (next: BallStackRequest) => void;
}) {
  const { t } = useTranslation();
  const count = stack.balls.length;
  const setCount = (k: number) => {
    const balls = Array.from(
      { length: k },
      (_, i) => stack.balls[i] ?? { diameter_m: BALL_SIZES_M[i], density_kg_m3: 1100 },
    );
    onChange({ ...stack, balls });
  };
  /** Bottom, top, and the middle of three by name; the fourth and fifth's
   *  middles counted from the bottom. */
  const label = (i: number) => {
    if (i === 0) return t("experiments.cannon.change.ball_bottom");
    if (i === count - 1) return t("experiments.cannon.change.ball_top");
    if (count === 3) return t("experiments.cannon.change.ball_middle");
    return t("experiments.cannon.change.ball_n", { n: i + 1 });
  };
  const setDiameter = (i: number, cm: number) =>
    onChange({ ...stack, balls: stack.balls.map((ball, j) => (j === i ? { ...ball, diameter_m: cm / 100 } : ball)) });
  return (
    <WidgetCard title={t("experiments.cannon.change.title")} hint={t("experiments.cannon.change.hint")}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Five options are wider than a phone: they wrap there, whole. */}
          <ToggleGroup
            className="w-full sm:w-auto"
            overflow="wrap"
            value={String(count)}
            onChange={(v) => setCount(Number(v))}
            aria-label={t("experiments.cannon.change.count")}
            options={BALL_SIZES_M.map((_, i) => i + 1).map((k) => ({
              value: String(k),
              label: t("experiments.cannon.change.balls", { count: k }),
            }))}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={count < 2}
            onClick={() => onChange({ ...stack, balls: [...stack.balls].reverse() })}
          >
            <ArrowDownUp className="size-4" aria-hidden />
            {t("experiments.cannon.change.flip")}
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {stack.balls.map((ball, i) => (
            <SliderField
              key={i}
              label={label(i)}
              unit="cm"
              value={ball.diameter_m * 100}
              min={2}
              max={20}
              step={0.5}
              digits={1}
              onChange={(v) => setDiameter(i, v)}
            />
          ))}
          <SliderField
            label={t("experiments.cannon.change.gap")}
            unit="mm"
            value={stack.gap_m * 1000}
            min={0}
            max={50}
            step={1}
            digits={0}
            hint={t("experiments.cannon.change.gap_hint")}
            onChange={(v) => onChange({ ...stack, gap_m: v / 1000 })}
          />
          <SliderField
            label={t("experiments.cannon.change.youngs")}
            unit="MPa"
            value={stack.youngs_mpa}
            min={0.5}
            max={200}
            step={0.5}
            digits={1}
            log
            hint={t("experiments.cannon.change.youngs_hint")}
            onChange={(v) => onChange({ ...stack, youngs_mpa: v })}
          />
          <SliderField
            label={t("experiments.cannon.change.floor_e")}
            unit=""
            value={stack.floor_restitution}
            min={0.3}
            max={1}
            step={0.01}
            digits={2}
            hint={t("experiments.cannon.change.e_hint")}
            onChange={(v) => onChange({ ...stack, floor_restitution: v })}
          />
          <SliderField
            label={t("experiments.cannon.change.ball_e")}
            unit=""
            value={stack.ball_restitution}
            min={0.3}
            max={1}
            step={0.01}
            digits={2}
            onChange={(v) => onChange({ ...stack, ball_restitution: v })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

export function CannonModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.cannon.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.cannon.model.intro")}</p>
      <Equation
        tex={String.raw`m_i\,\ddot y_i = -m_i\,g - \tfrac{1}{2}\,\rho\,C_d\,A_i\,\dot y_i\,|\dot y_i| + F_i - F_{i+1}`}
        reads={t("experiments.cannon.model.motion")}
        symbols={[
          { tex: "y_i", meaning: s("y"), unit: "m" },
          { tex: "m_i", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "C_d", meaning: s("cd") },
          { tex: "A_i", meaning: s("a"), unit: "m²" },
          { tex: "F_i", meaning: s("f"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`F = K\,\delta^{3/2}\left(1 + \frac{8\,(1 - e)}{5\,e}\,\frac{\dot\delta}{\dot\delta_0}\right)`}
        reads={t("experiments.cannon.model.hertz")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: String.raw`\dot\delta,\ \dot\delta_0`, meaning: s("ddelta"), unit: "m/s" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <Equation
        tex={String.raw`K = \tfrac{4}{3}\,E^*\sqrt{R^*}, \qquad R^* = \frac{R_1 R_2}{R_1 + R_2}, \qquad E^* = \begin{cases} \dfrac{E}{1 - \nu^2} & R_2 = \infty \\[1.2ex] \dfrac{E}{2\,(1 - \nu^2)} & R_2 < \infty \end{cases}`}
        reads={t("experiments.cannon.model.stiffness")}
        symbols={[
          { tex: "K", meaning: s("k"), unit: "N/m^{3/2}" },
          { tex: "E", meaning: s("young"), unit: "Pa" },
          { tex: String.raw`\nu`, meaning: s("nu") },
          { tex: String.raw`R_1,\ R_2`, meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`u_{k} = \frac{2\,m_{k-1}\,u_{k-1} + (m_{k-1} - m_k)\,v}{m_{k-1} + m_k} \;\to\; (2^n - 1)\,v, \qquad H \to (2^n - 1)^2\,h`}
        reads={t("experiments.cannon.model.textbook")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "u_k", meaning: s("uk"), unit: "m/s" },
          { tex: "n", meaning: s("n") },
          { tex: "H,\\ h", meaning: s("hh"), unit: "m" },
        ]}
      />
      <p>{t("experiments.cannon.model.real")}</p>
    </>
  );
}

/** How the engine computes the drop: the system of equations, stepped. */
export function CannonComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.cannon.symbols.${key}`);
  return (
    <Equation
      tex={String.raw`\frac{d}{dt}\begin{pmatrix} y_i \\ u_i \end{pmatrix} = \begin{pmatrix} u_i \\ \bigl(F_i - F_{i+1}\bigr)/m_i - g - k_i\,u_i\,|u_i| \end{pmatrix}, \qquad \Delta t \in \{0.5\ \text{ms},\ 10\ \mu\text{s}\}`}
      reads={t("experiments.cannon.computed.system")}
      symbols={[
        { tex: "u_i", meaning: s("u"), unit: "m/s" },
        { tex: "k_i", meaning: s("kdrag"), unit: "1/m" },
        { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
      ]}
    />
  );
}

export function CannonTrick({ figures, stack }: { figures: CannonFigures | null; stack: BallStackRequest | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const tiles = useMemo(
    () =>
      (figures?.launches ?? []).map((launch) => ({
        key: `l${launch.balls}`,
        label: t("experiments.cannon.sweet.level", { count: launch.balls }),
        value: launch.times_drop,
        digits: 1,
        unit: "×",
      })),
    [figures, t],
  );
  if (!figures || !stack) return <LoadingState className="py-6" label={t("common.loading")} />;
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const top = figures.launches[figures.launches.length - 1];
  const masses = figures.masses_kg.map((m) => n(m * 1000, 0)).join(" : ");
  const contacts = firstContacts(figures.contacts);
  const floor = contacts[0];
  return (
    <>
      <p>
        {t("experiments.cannon.sweet.climb", {
          count: top.balls,
          times: n(top.times_drop, 1),
          apex: n(top.apex_m, 1),
          height: n(stack.drop_m, 2),
        })}
      </p>
      <Figures tiles={tiles} />
      <p>
        {t("experiments.cannon.sweet.speeds", {
          impact: n(figures.impact_m_s, 1),
          launch: n(top.launch_m_s, 1),
          sequential: n(top.sequential_launch_m_s, 1),
          ideal: n(top.ideal_launch_m_s, 1),
          textbook: n(top.textbook_launch_m_s, 1),
        })}
      </p>
      <p>{t("experiments.cannon.sweet.overlap")}</p>
      {floor && (
        <p>
          {t("experiments.cannon.sweet.forces", {
            force: n(floor.peak_force_n / 1000, 1),
            weight: n(floor.peak_force_n / (figures.masses_kg[0] * G), 0),
            squash: n(floor.peak_overlap_m * 1000, 0),
            duration: n(((floor.end_s ?? floor.start_s) - floor.start_s) * 1000, 0),
          })}
        </p>
      )}
      <ContactTable stack={stack} contacts={contacts} />
      <ForceChart stack={stack} impact={figures.impact} />
      <p>{t("experiments.cannon.sweet.gap")}</p>
      {figures.masses_kg.length > 1 && (
        <p>{t("experiments.cannon.sweet.masses", { masses, factor: 2 ** figures.masses_kg.length - 1 })}</p>
      )}
      <p>{t("experiments.cannon.sweet.five")}</p>
      <p>{t("experiments.cannon.sweet.energy", { share: n(figures.energy_share * 100, 0) })}</p>
      <p>{t("experiments.cannon.sweet.flip")}</p>
      <p>{t("experiments.cannon.sweet.name")}</p>
      <p className="text-caption text-muted">{t("experiments.cannon.sweet.assumed")}</p>
    </>
  );
}

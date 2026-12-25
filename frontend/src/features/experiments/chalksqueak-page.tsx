import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { ChalksqueakRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { ChalksqueakComputed, ChalksqueakModel, ChalksqueakTrick } from "./chalksqueak-sections";
import { BoardView, LimitChart } from "./chalksqueak-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chalksqueak";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLES_DEG,
  FREES_MM,
  GIVE_UP_N,
  PRESSES_N,
  SPEEDS_M_S,
  figures,
  write,
  type Chalk,
  type ChalkFigures,
  type Way,
} from "./simulate/chalksqueak";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawn line is written in so many seconds, whatever the hand's speed, and most of it stands as the page opens. */
const WRITE_S = 5;
const WRITTEN_S = 4;
/** How many rounds of the squeaking tip are drawn a second: slow enough to follow, far from flashing. */
const ROUNDS_HZ = 0.7;
/** The squeak's overtones, twice and three times the pitch, and their share: the page's choice, and quiet. */
const PARTIALS = [0.3, 0.1, 0.05] as const;
/** The highest partial played, Hz. */
const HIGHEST_HZ = 16_000;

/** What the buttons change of the chalk the page starts with. */
const HOLDS: Record<string, Partial<Chalk>> = {
  pushed: {},
  dragged: { way: "dragged" },
  steep: { angle_deg: 55 },
  broken: { free_mm: 22.5 },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The chalk a check case asks for, over the reader's. */
function chalkFrom(current: Chalk, setting: CheckSetting): Chalk {
  const n = (key: "angle_deg" | "press_n" | "speed_m_s" | "free_mm") => settingNumber(setting, key, current[key]);
  return {
    way: setting.way === "dragged" ? "dragged" : "pushed",
    angle_deg: n("angle_deg"),
    press_n: n("press_n"),
    speed_m_s: n("speed_m_s"),
    free_mm: n("free_mm"),
  };
}

/**
 * The squeaking chalk (`experiments.chalksqueak`): whether a chalk squeaks, writes in dots or sticks fast, and its line, from
 * the browser port (`simulate/chalksqueak.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. Nothing sounds until the visitor asks.
 */
export function ChalksqueakPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.chalksqueak as ChalksqueakRequest | undefined) ?? null;
  const [chosen, setChalk] = useState<Chalk | null>(null);
  const chalk = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="chalksqueak"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chalksqueak.at.chalk")}</p>
          <p>{t("experiments.chalksqueak.at.page")}</p>
        </>
      }
      whatHappens={<ChalksqueakModel />}
      computed={<ChalksqueakComputed />}
      sweetSpot={<ChalksqueakTrick />}
    >
      {defaults.isPending || !chalk || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChalksqueakPlay chalk={chalk} start={start} onChalk={setChalk} />
      )}
    </ExhibitFrame>
  );
}

/** A steep chalk that writes its dots, for the overview. */
export function ChalksqueakPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chalksqueak as ChalksqueakRequest | undefined;
  const steep = useMemo(() => (start ? { ...start, ...HOLDS.steep } : null), [start]);
  return steep ? <ChalksqueakPlay chalk={steep} start={steep} preview paused={paused} /> : <PreviewPending />;
}

/** From this angle on a pushed chalk hops at some pressure and speed (the engine's test holds it), so that the squeak's
 *  limit alone no longer says what comes next. */
const HOPS_FROM_DEG = 50;

/** What the reader is told: what the chalk does, and what would change it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  chalk: Chalk,
  shown: ChalkFigures,
  locale: string,
): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.chalksqueak.play.status.${key}`, values);
  const n = (value: number | null, digits: number) => formatNumber(value ?? 0, digits, locale);
  const near = chalk.way === "pushed" && chalk.angle_deg >= HOPS_FROM_DEG;
  if (near && shown.state === "squeak") return s("near_squeak", { hz: n(shown.hz, 0) });
  if (near && shown.state === "quiet") return s("near_quiet");
  if (shown.state === "squeak") return s("squeak", { hz: n(shown.hz, 0), v: n(shown.limit_m_s, 2) });
  if (shown.state === "dots") return s("dots", { mm: n(shown.pitch_mm, 1), n: n(shown.dots_hz, 0) });
  if (shown.state === "quiet") return s("quiet", { v: n(shown.limit_m_s, 2) });
  return shown.arm_n === null ? s("wedged") : s("weak", { force: n(shown.arm_n, 0), hand: n(GIVE_UP_N, 0) });
}

/** The angle first, which makes the dots; then what makes the squeak. */
function ChalkSliders({ chalk, onChalk }: { chalk: Chalk; onChalk: (next: Chalk) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chalksqueak.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={chalk.angle_deg}
        min={ANGLES_DEG[0]}
        max={ANGLES_DEG[1]}
        step={1}
        digits={0}
        marks={[45, 55]}
        hint={p("angle_hint")}
        onChange={(v) => onChalk({ ...chalk, angle_deg: clamp(v, ANGLES_DEG) })}
      />
      <SliderField
        label={p("press")}
        unit="N"
        value={chalk.press_n}
        min={PRESSES_N[0]}
        max={PRESSES_N[1]}
        step={0.1}
        digits={1}
        hint={p("press_hint")}
        onChange={(v) => onChalk({ ...chalk, press_n: clamp(v, PRESSES_N) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={chalk.speed_m_s}
        min={SPEEDS_M_S[0]}
        max={SPEEDS_M_S[1]}
        step={0.01}
        digits={2}
        hint={p("speed_hint")}
        onChange={(v) => onChalk({ ...chalk, speed_m_s: clamp(v, SPEEDS_M_S) })}
      />
      <SliderField
        label={p("free")}
        unit="mm"
        value={chalk.free_mm}
        min={FREES_MM[0]}
        max={FREES_MM[1]}
        step={0.5}
        digits={1}
        hint={p("free_hint")}
        onChange={(v) => onChalk({ ...chalk, free_mm: clamp(v, FREES_MM) })}
      />
    </>
  );
}

/** The figures of what the chalk does; the others are left away. */
function ChalkTiles({ shown }: { shown: ChalkFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chalksqueak.play.${key}`);
  const tile = (key: string, value: number | null, digits: number, unit: string) =>
    value === null ? [] : [{ key, label: p(key), value, digits, unit }];
  return (
    <Figures
      tiles={[
        ...tile("pitch", shown.hz, 0, "Hz"),
        ...tile("sway", shown.swing_m === null ? null : shown.swing_m * 1e6, 1, "µm"),
        ...tile("spacing", shown.pitch_mm, 1, "mm"),
        ...tile("gap", shown.gap_mm, 1, "mm"),
        ...tile("rate", shown.dots_hz, 1, "1/s"),
        ...tile("board", shown.board_n, 1, "N"),
        ...tile("limit", shown.limit_m_s, 2, "m/s"),
        ...tile("arm", shown.arm_n, 1, "N"),
        ...tile("own", shown.own_hz, 0, "Hz"),
        ...tile("wedge", shown.wedge_deg, 0, "°"),
      ]}
    />
  );
}

/** Four ways to hold it, each from the page's start, and which end leads. */
function HoldChoice({ chalk, start, onChalk }: { chalk: Chalk; start: Chalk; onChalk: (next: Chalk) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chalksqueak.play.${key}`);
  const held = Object.keys(HOLDS).find((key) =>
    Object.entries({ ...start, ...HOLDS[key] }).every(([name, value]) => chalk[name as keyof Chalk] === value),
  );
  return (
    <>
      <ToggleGroup
        label={p("holds")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={held ?? ""}
        onChange={(v: string) => onChalk({ ...start, ...HOLDS[v] })}
        options={Object.keys(HOLDS).map((key) => ({ value: key, label: p(`hold_${key}`) }))}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={chalk.way}
        onChange={(v: string) => onChalk({ ...chalk, way: v as Way })}
        options={(["pushed", "dragged"] as const).map((way) => ({ value: way, label: p(`way_${way}`) }))}
      />
    </>
  );
}

/** The squeak aloud, for as long as the switch is on and the chalk squeaks. */
function useSqueak(on: boolean, hz: number | null): boolean {
  const pitch = hz ?? 0;
  const tones = PARTIALS.map((_, i) => Math.min(HIGHEST_HZ, Math.round(pitch) * (i + 1)));
  const levels = PARTIALS.map((share, i) => (pitch > 0 && pitch * (i + 1) <= HIGHEST_HZ ? share : 0));
  return useTones(on && hz !== null, tones, levels).available;
}

function ChalksqueakPlay({
  chalk,
  start,
  onChalk,
  preview = false,
  paused = false,
}: { chalk: Chalk; start: Chalk; onChalk?: (next: Chalk) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [sound, setSound] = useState(false);
  const shown = useMemo(() => figures(chalk), [chalk]);
  const line = useMemo(() => (shown.state === "stuck" ? null : write(chalk)), [chalk, shown.state]);
  const available = useSqueak(sound && !preview, shown.hz);

  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": its chalk and its stroke.
  useCheckSetting("chalksqueak", (setting) => {
    if (preview || !onChalk) return false;
    onChalk(chalkFrom(chalk, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.chalksqueak.play.${key}`);
  const share = ((clock + WRITTEN_S) / WRITE_S) % 1;
  const scene = <BoardView chalk={chalk} line={line} shown={shown} share={share} turn={ROUNDS_HZ * clock} />;
  if (preview || !onChalk) return scene;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <HoldChoice chalk={chalk} start={start} onChalk={onChalk} />
          <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LimitChart chalk={chalk} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chalksqueak.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ChalkSliders chalk={chalk} onChalk={onChalk} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, chalk, shown, locale)}
          </p>
          <ChalkTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

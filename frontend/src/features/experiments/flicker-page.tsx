import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlickerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flicker";
import { ExhibitFrame } from "./exhibit-frame";
import { FlickerComputed, FlickerModel, FlickerTrick } from "./flicker-sections";
import { FusionChart, GazeView, TraceView } from "./flicker-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  GAZE_DEG_S,
  LUMINANCE,
  RATE_HZ,
  spacingDeg,
  SWING,
  type FlickerFigures,
  type Lamp,
} from "./simulate/flicker";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the gaze jumps at the start, °/s: a wide jump's peak, as measured (448.95 °/s). */
const JUMP_DEG_S = 450;
/**
 * The lamps worth a button: a film's frames, each shown twice, on a cinema's screen, which is far dimmer than a monitor
 * (20 cd/m² on average, the page's choice); and a lamp on the mains, which has two swings a wave.
 */
const LAMPS: readonly (readonly [string, Partial<Lamp>])[] = [
  ["film", { rate_hz: 24, luminance: 20 }],
  ["twice", { rate_hz: 48, luminance: 20 }],
  ["mains", { rate_hz: 100 }],
];
/** A ripple this near the just visible one is on the edge. */
const EDGE = 0.02;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A rate in hertz, finer where a hertz is much. */
const hertz = (rate: number, locale: string) => formatNumber(rate, rate < 100 && rate % 1 !== 0 ? 1 : 0, locale);
/** A ripple over the just visible one, in two or three figures. */
const times = (ripple: number, locale: string) => {
  if (ripple >= 10) return formatNumber(ripple, 0, locale);
  if (ripple >= 3) return formatNumber(ripple, 1, locale);
  if (ripple >= 0.1) return formatNumber(ripple, 2, locale);
  return ripple < 0.001 ? `< ${formatNumber(0.001, 3, locale)}` : formatNumber(ripple, 3, locale);
};

/**
 * The light that holds still (`experiments.flicker`): a lamp's swing drawn as a curve, what an eye of slow stages leaves
 * of it, the rate from which nothing is left to see, and the trail it draws when the gaze jumps, from the browser port
 * (`simulate/flicker.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 * **Nothing on the page flickers**: a picture that blinks some dozen times a second can bring on a seizure.
 */
export function FlickerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flicker as FlickerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="flicker"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flicker.at.lamp")}</p>
          <p>{t("experiments.flicker.at.you")}</p>
        </>
      }
      whatHappens={<FlickerModel />}
      computed={<FlickerComputed />}
      sweetSpot={<FlickerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlickerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lamp's curve and what the eye leaves of it, for the overview. */
export function FlickerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flicker as FlickerRequest | undefined;
  return start ? <FlickerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds. */
function statusKind(now: FlickerFigures): string {
  if (now.limit_hz === null) return "never";
  if (Math.abs(now.ripple - 1) < EDGE) return "edge";
  return now.ripple > 1 ? "flickers" : "steady";
}

function Status({ lamp, now }: { lamp: Lamp; now: FlickerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.flicker.play.status.${statusKind(now)}`, {
        rate: hertz(lamp.rate_hz, locale),
        limit: formatNumber(now.limit_hz ?? 0, 0, locale),
        ripple: times(now.ripple, locale),
      })}
    </p>
  );
}

/** How the lamp swings, and lamps worth trying, the limit's own among them. */
function Choices({
  lamp,
  limit,
  onChange,
}: {
  lamp: Lamp;
  limit: number | null;
  onChange: (next: Partial<Lamp>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flicker.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        value={lamp.hard ? "hard" : "soft"}
        onChange={(v: "hard" | "soft") => onChange({ hard: v === "hard" })}
        options={[
          { value: "hard", label: p("hard") },
          { value: "soft", label: p("soft") },
        ]}
      />
      <div className="flex flex-wrap gap-2">
        {LAMPS.map(([key, next]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onChange(next)}>
            {p(key)}
          </Button>
        ))}
        <Button
          variant="secondary"
          size="sm"
          disabled={limit === null || limit < RATE_HZ[0]}
          onClick={() => limit !== null && onChange({ rate_hz: limit })}
        >
          {p("to_limit")}
        </Button>
      </div>
    </div>
  );
}

function Sliders({ lamp, onChange }: { lamp: Lamp; onChange: (next: Partial<Lamp>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flicker.play.${key}`);
  return (
    <>
      <SliderField
        label={p("rate")}
        unit="Hz"
        value={lamp.rate_hz}
        min={RATE_HZ[0]}
        max={RATE_HZ[1]}
        step={1}
        digits={lamp.rate_hz < 100 ? 1 : 0}
        log
        marks={[24, 48, 100]}
        hint={p("rate_hint")}
        onChange={(v) => onChange({ rate_hz: clamp(v, RATE_HZ) })}
      />
      <SliderField
        label={p("luminance")}
        unit="cd/m²"
        value={lamp.luminance}
        min={LUMINANCE[0]}
        max={LUMINANCE[1]}
        step={1}
        digits={lamp.luminance < 10 ? 1 : 0}
        log
        marks={[20, 200]}
        hint={p("luminance_hint")}
        onChange={(v) => onChange({ luminance: clamp(v, LUMINANCE) })}
      />
      <SliderField
        label={p("swing")}
        unit="%"
        value={100 * lamp.swing}
        min={100 * SWING[0]}
        max={100 * SWING[1]}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("swing_hint")}
        onChange={(v) => onChange({ swing: clamp(v / 100, SWING) })}
      />
    </>
  );
}

function Tiles({ now }: { now: FlickerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flicker.play.${key}`);
  const possible = now.needed <= 1;
  return (
    <Figures
      tiles={[
        {
          key: "limit",
          label: p("limit"),
          value: now.limit_hz,
          digits: 0,
          unit: "Hz",
          note: p(now.limit_hz === null ? "limit_never" : "limit_note"),
        },
        {
          key: "needed",
          label: p("needed"),
          value: possible ? 100 * now.needed : null,
          digits: now.needed < 0.1 ? 1 : 0,
          unit: "%",
          note: p(possible ? "needed_note" : "needed_over"),
        },
        { key: "retina", label: p("retina"), value: now.retina_td, digits: now.retina_td < 100 ? 1 : 0, unit: "Td" },
      ]}
    />
  );
}

/** The same lamp with the gaze jumping past it. */
function GazeCard({ lamp, gaze, onGaze }: { lamp: Lamp; gaze: number; onGaze: (gaze: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const g = (key: string, o?: Record<string, string>) => t(`experiments.flicker.gaze.${key}`, o);
  const spacing = spacingDeg(gaze, lamp.rate_hz);
  return (
    <WidgetCard title={g("title")} hint={g("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <GazeView lamp={lamp} gaze={gaze} />
            <figcaption className="text-center text-caption text-muted">{g("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={g("speed")}
            unit="°/s"
            value={gaze}
            min={GAZE_DEG_S[0]}
            max={GAZE_DEG_S[1]}
            step={10}
            digits={0}
            marks={[JUMP_DEG_S]}
            hint={g("speed_hint")}
            onChange={(v) => onGaze(clamp(v, GAZE_DEG_S))}
          />
          <Figures
            tiles={[
              {
                key: "spacing",
                label: g("spacing"),
                value: spacing,
                digits: spacing < 1 ? 2 : 1,
                unit: "°",
                note: g("spacing_note", { rate: hertz(lamp.rate_hz, locale) }),
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

function FlickerPlay({ start, preview = false, paused = false }: { start: Lamp } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [lamp, setLamp] = useState<Lamp>(start);
  const [gaze, setGaze] = useState(JUMP_DEG_S);
  const [clock, setClock] = useState(0);
  const now = useMemo(() => figures(lamp), [lamp]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));

  // A check case's "Set it up": its lamp, and its gaze.
  useCheckSetting("flicker", (setting) => {
    if (preview) return false;
    setLamp({
      rate_hz: settingNumber(setting, "rate_hz", lamp.rate_hz),
      luminance: settingNumber(setting, "luminance", lamp.luminance),
      swing: settingNumber(setting, "swing", lamp.swing),
      hard: setting.shape !== "soft",
    });
    setGaze(settingNumber(setting, "gaze_deg_s", gaze));
    return true;
  });

  const scene = <TraceView lamp={lamp} now={now} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.flicker.${key}`);
  const change = (next: Partial<Lamp>) => setLamp({ ...lamp, ...next });
  return (
    <>
      <WidgetCard
        title={p("play.title")}
        hint={p("play.hint")}
        actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
      >
        <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["3xl"]}`}>
          <div className={SIDE.top}>
            <Choices lamp={lamp} limit={now.limit_hz} onChange={change} />
          </div>
          <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
            <figure className="space-y-2">
              {scene}
              <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
            </figure>
            <figure className="mx-auto w-full max-w-xl space-y-1">
              <FusionChart lamp={lamp} />
              <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
            </figure>
          </div>
          <div className={SIDE.column}>
            <Status lamp={lamp} now={now} />
            <Sliders lamp={lamp} onChange={change} />
            <Tiles now={now} />
          </div>
        </div>
      </WidgetCard>
      <GazeCard lamp={lamp} gaze={gaze} onGaze={setGaze} />
    </>
  );
}

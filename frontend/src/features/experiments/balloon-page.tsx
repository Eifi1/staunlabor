import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Snowflake } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BalloonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BalloonComputed, BalloonModel, BalloonTrick } from "./balloon-sections";
import { LiftChart, SceneView } from "./balloon-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/balloon";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HOTTEST_C,
  OUTSIDE_C,
  PEOPLE,
  TOP_M,
  VOLUME_M3,
  type Balloon,
  type BalloonFigures,
} from "./simulate/balloon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.balloon.play.status",
  widest: {
    grounded: { lift: "000", missing: "000" },
    floats: { inside: "000.0", height: "0'000" },
  },
};

/** How fast the burner warms the bag on the page, kelvin a second, and how fast the drawn balloon nears its height:
 *  the time in which two thirds of the way are gone, seconds. Both are the drawing's, not the model's. */
const WARMING = 10;
const NEARING_S = 0.8;
/** The preview's bag starts this warm, and starts over after so many seconds. */
const PREVIEW = { from_c: 80, loop_s: 9 } as const;
/** Two kinds of weather beside the page's own, °C. */
const MORNING_C = 0;
const SUMMER_C = 30;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The hot-air balloon (`experiments.balloon`): a bag of air warmed by its burner, what the colder air outside then
 * carries, and the height at which it floats, from the browser port (`simulate/balloon.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BalloonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.balloon as BalloonRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="balloon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.balloon.at.bag")}</p>
          <p>{t("experiments.balloon.at.smoke")}</p>
          <p>{t("experiments.balloon.at.you")}</p>
        </>
      }
      whatHappens={<BalloonModel />}
      computed={<BalloonComputed />}
      sweetSpot={<BalloonTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BalloonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The balloon warmed and rising, again and again, for the overview. */
export function BalloonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.balloon as BalloonRequest | undefined;
  return start ? (
    <BalloonPlay start={{ ...start, inside_c: PREVIEW.from_c }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** Which of the status lines holds. */
function statusKind(balloon: Balloon, shown: BalloonFigures): string {
  if (shown.ceiling_m !== null) return shown.ceiling_m >= TOP_M ? "beyond" : "floats";
  if (balloon.inside_c <= balloon.outside_c) return "cold";
  return shown.needed_c === null ? "never" : "grounded";
}

function Status({ balloon, shown }: { balloon: Balloon; shown: BalloonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  return (
    <StatusLine room={ROOM}>
      {t(`experiments.balloon.play.status.${statusKind(balloon, shown)}`, {
        lift: n(shown.lift_kg),
        load: n(shown.load_kg),
        // Rounded up: a balloon that stays on the ground never lacks "0 kg".
        missing: n(Math.ceil(shown.load_kg - shown.lift_kg)),
        height: n(shown.ceiling_m ?? 0),
        inside: n(balloon.inside_c, 1),
      })}
    </StatusLine>
  );
}

function Sliders({ balloon, onChange }: { balloon: Balloon; onChange: (next: Partial<Balloon>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.balloon.play.${key}`);
  return (
    <>
      <SliderField
        label={p("inside")}
        unit="°C"
        value={balloon.inside_c}
        min={balloon.outside_c}
        max={HOTTEST_C}
        step={1}
        digits={1}
        hint={p("inside_hint")}
        onChange={(v) => onChange({ inside_c: clamp(v, [balloon.outside_c, HOTTEST_C]) })}
      />
      <SliderField
        label={p("outside")}
        unit="°C"
        value={balloon.outside_c}
        min={OUTSIDE_C[0]}
        max={OUTSIDE_C[1]}
        step={1}
        digits={0}
        marks={[MORNING_C, 20, SUMMER_C]}
        hint={p("outside_hint")}
        onChange={(v) => onChange({ outside_c: clamp(v, OUTSIDE_C) })}
      />
      <SliderField
        label={p("people")}
        unit=""
        value={balloon.people}
        min={PEOPLE[0]}
        max={PEOPLE[1]}
        step={1}
        digits={0}
        hint={p("people_hint")}
        onChange={(v) => onChange({ people: Math.round(clamp(v, PEOPLE)) })}
      />
      <SliderField
        label={p("volume")}
        unit="m³"
        value={balloon.volume_m3}
        min={VOLUME_M3[0]}
        max={VOLUME_M3[1]}
        step={10}
        digits={0}
        marks={[2832]}
        hint={p("volume_hint")}
        onChange={(v) => onChange({ volume_m3: clamp(v, VOLUME_M3) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: BalloonFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.balloon.play.${key}`);
  const kg = (key: string, value: number, note?: string) => ({
    key,
    label: p(key),
    value,
    digits: 0,
    unit: "kg",
    note,
  });
  return (
    <Figures
      tiles={[
        kg("lift", shown.lift_kg, p("lift_note")),
        kg("load", shown.load_kg, p("load_note")),
        kg("pushed", shown.outside_kg),
        kg("within", shown.inside_kg),
        {
          key: "needed",
          label: p("needed_tile"),
          value: shown.needed_c,
          digits: 1,
          unit: "°C",
          note: shown.needed_c === null ? p("needed_none") : undefined,
        },
        {
          key: "ceiling",
          label: p("ceiling"),
          value: shown.ceiling_m,
          digits: 0,
          unit: "m",
          note: shown.ceiling_m === null ? p("ceiling_none") : undefined,
        },
        kg("higher", shown.higher_kg),
        { key: "helium", label: p("helium"), value: shown.helium_m3, digits: 0, unit: "m³", note: p("helium_note") },
      ]}
    />
  );
}

function BalloonPlay({ start, preview = false, paused = false }: { start: Balloon } & PreviewMode) {
  const { t } = useTranslation();
  // The visitor lights the burner, so on the page the bag stays cold until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [still] = useState(() => !startsRunning());
  const [balloon, setBalloon] = useState<Balloon>(start);
  const [clock, setClock] = useState(0);
  const [drawn, setDrawn] = useState(0);
  const shown = figures(balloon);
  const target = shown.ceiling_m ?? 0;
  const burning = running && balloon.inside_c < HOTTEST_C;

  useFrameLoop(running || (!preview && !still && drawn !== target), (dt) => {
    if (preview) {
      const next = (clock + dt) % PREVIEW.loop_s;
      setClock(next);
      setBalloon({ ...balloon, inside_c: Math.min(HOTTEST_C, PREVIEW.from_c + WARMING * next) });
    } else if (running) {
      const inside_c = Math.min(HOTTEST_C, balloon.inside_c + WARMING * dt);
      setBalloon({ ...balloon, inside_c });
      if (inside_c >= HOTTEST_C) setRunning(false);
    }
    const left = (target - drawn) * Math.exp(-dt / NEARING_S);
    setDrawn(Math.abs(left) < 1 ? target : target - left);
  });

  /** Any change by hand: the bag never colder than the air outside. */
  const change = (next: Partial<Balloon>) => {
    const merged = { ...balloon, ...next };
    setBalloon({ ...merged, inside_c: Math.max(merged.inside_c, merged.outside_c) });
  };
  const set = (next: Partial<Balloon>) => {
    setRunning(false);
    change(next);
  };

  // A check case's "Set it up": its bag, both temperatures and its people.
  useCheckSetting("balloon", (setting) => {
    if (preview) return false;
    set({
      volume_m3: settingNumber(setting, "volume_m3", balloon.volume_m3),
      inside_c: settingNumber(setting, "inside_c", balloon.inside_c),
      outside_c: settingNumber(setting, "outside_c", balloon.outside_c),
      people: Math.round(settingNumber(setting, "people", balloon.people)),
    });
    return true;
  });

  const scene = <SceneView balloon={balloon} height={still ? target : drawn} burning={burning} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.balloon.${key}`);
  const { needed_c: needed } = shown;
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton
            running={burning}
            onRunningChange={(on) => setRunning(on && balloon.inside_c < HOTTEST_C)}
            started={balloon.inside_c > balloon.outside_c && balloon.inside_c !== start.inside_c}
          />
          <IconAction icon={Snowflake} label={p("play.cool")} onClick={() => set({ inside_c: balloon.outside_c })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button
            variant="secondary"
            size="sm"
            disabled={needed === null}
            // Up to the next tenth of a degree, so that the rounding never leaves it on the ground.
            onClick={() => needed !== null && set({ inside_c: Math.min(HOTTEST_C, Math.ceil(needed * 10) / 10) })}
          >
            {p("play.needed")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ outside_c: MORNING_C })}>
            {p("play.morning")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ outside_c: SUMMER_C })}>
            {p("play.summer")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LiftChart balloon={balloon} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status balloon={balloon} shown={shown} />
          <Sliders balloon={balloon} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

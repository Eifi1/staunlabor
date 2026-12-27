import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GroupwaveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/groupwave";
import { ExhibitFrame } from "./exhibit-frame";
import { GroupwaveComputed, GroupwaveModel, GroupwaveTrick } from "./groupwave-sections";
import { lengthOf, SpeedChart, timeOf, WaterView } from "./groupwave-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { crestM, figures, groupM, parts, WAVE_CM, WAVES, type GroupFigures, type Setup } from "./simulate/groupwave";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the group's way takes on the screen, s, whatever the waves' length: half a metre long they run as on a pond. */
const SCREEN_S = 17;
/** The moments shown at first: the marked crest on its way through the back half, on the page and in the preview. */
const FIRST = 0.42;
const PREVIEW_FIRST = 0.41;
/** Off the group's middle by this share of its length, a crest is in its flat part. */
const FLAT = 0.3;
/** Within this share the screen's pace is told as the water's own. */
const SAME_PACE = 0.05;

/** The waves worth a button, cm. */
const CHOICES = { ripples: 0.5, alike: 1.7, pond: 50 } as const;
type Choice = keyof typeof CHOICES;
const CHOICE_NAMES = Object.keys(CHOICES) as Choice[];

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * The waves overtake their group (`experiments.groupwave`): a group of waves on deep water with one crest marked, from the
 * browser port (`simulate/groupwave.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GroupwavePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.groupwave as GroupwaveRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="groupwave"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.groupwave.at.pond")}</p>
          <p>{t("experiments.groupwave.at.you")}</p>
        </>
      }
      whatHappens={<GroupwaveModel />}
      computed={<GroupwaveComputed />}
      sweetSpot={<GroupwaveTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GroupPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The group on its way, over and over, for the overview. */
export function GroupwavePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.groupwave as GroupwaveRequest | undefined;
  return start ? <Again start={start} preview paused={paused} /> : <PreviewPending />;
}

function Again({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [share, setShare] = useState(PREVIEW_FIRST);
  useFrameLoop(running, (dt) => setShare((was) => (was + dt / SCREEN_S) % 1));
  return <WaterView setup={start} share={share} ride={false} />;
}

/** Which of the status lines holds: what the marked crest does at `share` of the group's way. */
function statusKey(setup: Setup, f: GroupFigures, share: number): string {
  if (f.life_s === null) return "alike";
  const now = share * f.run_s;
  const ahead = (crestM(setup, parts(setup), now) - groupM(setup, now)) / f.group_m;
  const place = ahead > FLAT ? "front" : ahead < -FLAT ? "back" : "middle";
  return `${f.ratio > 1 ? "faster" : "slower"}_${place}`;
}

function Status({ setup, f, share }: { setup: Setup; f: GroupFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    crest: formatNumber(f.crest_cm_s, 1, locale),
    group: formatNumber(f.group_cm_s, 1, locale),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.groupwave.play.status.${statusKey(setup, f, share)}`, values)}
    </p>
  );
}

function Tiles({ setup, f }: { setup: Setup; f: GroupFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.groupwave.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "crest", label: p("crest_speed"), value: f.crest_cm_s, digits: 1, unit: "cm/s" },
        { key: "group", label: p("group_speed"), value: f.group_cm_s, digits: 1, unit: "cm/s" },
        { key: "ratio", label: p("ratio"), value: f.ratio, digits: 2 },
        {
          key: "life",
          label: p("life"),
          ...(f.life_s === null ? { value: null, digits: 0, note: p("no_life") } : timeOf(f.life_s)),
        },
        { key: "long", label: p("group_long"), ...lengthOf(setup.waves * setup.wave_cm) },
        { key: "passing", label: p("passing"), value: f.passing, digits: 1 },
      ]}
    />
  );
}

/** The caption's words: how the picture's pace compares with the water's. */
function useCaption(f: GroupFigures, ride: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const faster = f.run_s / SCREEN_S;
  const times = faster > 1 ? faster : 1 / faster;
  const pace = times < 1 + SAME_PACE ? "same" : faster > 1 ? "quicker" : "slower";
  const factor = formatNumber(times, times < 10 ? 1 : 0, locale);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.groupwave.play.${key}`, o);
  return [p(`pace.${pace}`, { factor }), p(ride ? "caption_boat" : "caption_shore"), p("caption")].join(" ");
}

/** The state of the play: the waves, how far the group is on its way, whether the picture keeps up with it. */
function useGroup(start: Setup) {
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [share, setShare] = useState(FIRST);
  const [ride, setRide] = useState(false);
  const f = useMemo(() => figures(setup), [setup]);
  const over = share >= 1;

  useFrameLoop(running && !over, (dt) => setShare((was) => Math.min(1, was + dt / SCREEN_S)));

  /** Stops at a share of the way. */
  const stopAt = (next: number) => {
    setRunning(false);
    setShare(clamp(next, 0, 1));
  };
  /** Run: on from here, or from the start where the group has come to its end. */
  const run = (on: boolean) => {
    if (on && over) setShare(0);
    setRunning(on);
  };
  const show = (next: Setup) =>
    setSetup({ wave_cm: clamp(next.wave_cm, ...WAVE_CM), waves: Math.round(clamp(next.waves, ...WAVES)) });

  // A check case's "Set it up": its waves at its moment.
  useCheckSetting("groupwave", (setting) => {
    show({
      wave_cm: settingNumber(setting, "wave_cm", setup.wave_cm),
      waves: settingNumber(setting, "waves", setup.waves),
    });
    stopAt(settingNumber(setting, "share", FIRST));
    return true;
  });

  return { setup, f, share, ride, setRide, running: running && !over, over, setRunning, setShare, stopAt, show, run };
}

type Group = ReturnType<typeof useGroup>;

function Controls({ group }: { group: Group }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.groupwave.play.${key}`);
  const { setup, share } = group;
  return (
    <>
      <Switch label={p("ride")} description={p("ride_hint")} checked={group.ride} onCheckedChange={group.setRide} />
      {/* A reader in the way's field holds the group, or the next frame would write over what is typed. */}
      <div onFocus={() => group.setRunning(false)}>
        <SliderField
          label={p("way")}
          unit="%"
          value={100 * share}
          min={0}
          max={100}
          step={0.5}
          digits={1}
          hint={p("way_hint")}
          onChange={(v) => group.stopAt(v / 100)}
        />
      </div>
      <SliderField
        label={p("wave_cm")}
        unit="cm"
        value={setup.wave_cm}
        min={WAVE_CM[0]}
        max={WAVE_CM[1]}
        step={0.1}
        digits={1}
        marks={Object.values(CHOICES)}
        log
        hint={p("wave_cm_hint")}
        onChange={(wave_cm) => group.show({ ...setup, wave_cm })}
      />
      <SliderField
        label={p("waves")}
        unit=""
        value={setup.waves}
        min={WAVES[0]}
        max={WAVES[1]}
        step={1}
        digits={0}
        hint={p("waves_hint")}
        onChange={(waves) => group.show({ ...setup, waves })}
      />
    </>
  );
}

function GroupPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const group = useGroup(start);
  const { setup, f, share, ride, running, over } = group;
  const caption = useCaption(f, ride);
  const p = (key: string) => t(`experiments.groupwave.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={group.run} started={share > 0 && !over} />
          <RestartButton onClick={() => group.setShare(0)} onRunningChange={group.setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("choice")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={CHOICE_NAMES.find((name) => CHOICES[name] === setup.wave_cm) ?? ""}
            onChange={(name: string) => {
              const chosen = CHOICE_NAMES.find((one) => one === name);
              if (chosen) group.show({ ...setup, wave_cm: CHOICES[chosen] });
            }}
            options={CHOICE_NAMES.map((name) => ({ value: name, label: p(`choices.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <WaterView setup={setup} share={share} ride={ride} />
            <figcaption className="text-center text-caption text-muted">{caption}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.groupwave.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} f={f} share={share} />
          <Controls group={group} />
          <Tiles setup={setup} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}

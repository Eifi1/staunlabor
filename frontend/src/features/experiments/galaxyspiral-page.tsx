import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GalaxyspiralRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/galaxyspiral";
import { ExhibitFrame } from "./exhibit-frame";
import { GalaxyspiralComputed, GalaxyspiralModel, GalaxyspiralTrick } from "./galaxyspiral-sections";
import { DiscLegend, DiscView, PitchChart } from "./galaxyspiral-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MODES, RANGES, stars, type Disc, type Mode, type SpiralFigures } from "./simulate/galaxyspiral";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Quantity = keyof typeof RANGES;

/** Millions of years a second on the screen. */
const MYR_PER_S = 40;
const LAST_MYR = RANGES.myr[1];
/** The preview: the wave, from soon after the start, over and over. */
const PREVIEW = { from: 20, to: 1000 } as const;

const SLIDERS: readonly { key: Exclude<Quantity, "myr">; unit: string; step: number; digits: number }[] = [
  { key: "radius_kpc", unit: "kpc", step: 0.1, digits: 1 },
  { key: "pattern_km_s_kpc", unit: "km/s/kpc", step: 0.1, digits: 1 },
  { key: "speed_km_s", unit: "km/s", step: 5, digits: 0 },
  { key: "pitch_deg", unit: "°", step: 1, digits: 0 },
  { key: "oval_percent", unit: "%", step: 0.5, digits: 1 },
];

/** A value inside its slider. */
const within = (key: Quantity, value: number) => Math.min(RANGES[key][1], Math.max(RANGES[key][0], value));

/** What a check case asks for, over the page's. */
function discFrom(current: Disc, setting: CheckSetting): Disc {
  const next = { ...current, mode: MODES.find((mode) => mode === setting.mode) ?? current.mode };
  for (const key of Object.keys(RANGES) as Quantity[])
    next[key] = within(key, settingNumber(setting, key, current[key]));
  return next;
}

/** An angle's digits by its size: 15.0, 0.12. */
const angleDigits = (deg: number) => (deg >= 0.995 ? 1 : 2);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.galaxyspiral.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The arm that stays while its stars go (`experiments.galaxyspiral`): a disc of stars with two spiral arms, made of always the same stars, of
 * ovals left to themselves, or held by a wave, from the browser port (`simulate/galaxyspiral.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GalaxyspiralPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.galaxyspiral as GalaxyspiralRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="galaxyspiral"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.galaxyspiral.at.galaxy")}</p>
          <p>{t("experiments.galaxyspiral.at.dots")}</p>
          <p>{t("experiments.galaxyspiral.at.you")}</p>
        </>
      }
      whatHappens={<GalaxyspiralModel />}
      computed={<GalaxyspiralComputed />}
      sweetSpot={<GalaxyspiralTrick disc={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GalaxyspiralPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wave: the arms stay, their first stars go, for the overview. */
export function GalaxyspiralPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.galaxyspiral as GalaxyspiralRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Disc } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [myr, setMyr] = useState<number>(PREVIEW.from);
  useFrameLoop(running, (dt) =>
    setMyr((was) => (was + dt * MYR_PER_S < PREVIEW.to ? was + dt * MYR_PER_S : PREVIEW.from)),
  );
  const disc: Disc = { ...start, mode: "wave", myr };
  return <DiscView disc={disc} drawn={stars(disc)} />;
}

/** What has become of the arm and of the stars that made it. */
function Verdict({ disc, shown }: { disc: Disc; shown: SpiralFigures }) {
  const { p, n } = useWords();
  const pitch = n(shown.pitch_deg, angleDigits(shown.pitch_deg));
  const values = { years: n(disc.myr, 0), pitch, share: n(shown.still_percent, 0) };
  const say = `status.${disc.mode}`;
  return (
    <StatusLine
      className="min-h-[3lh] text-sm font-medium text-primary"
      widest={[p(say, { years: n(LAST_MYR, 0), pitch: n(disc.pitch_deg, 1), share: n(100, 0) })]}
    >
      {disc.myr === 0 ? p("status.start", { pitch }) : p(say, values)}
    </StatusLine>
  );
}

function Tiles({ disc, shown }: { disc: Disc; shown: SpiralFigures }) {
  const { p } = useWords();
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits,
    unit,
    note: p(`tiles.${key}_note`),
  });
  const through = disc.mode !== "material";
  return (
    <Figures
      tiles={[
        tile("pitch", shown.pitch_deg, angleDigits(shown.pitch_deg), "°"),
        tile("gap", shown.gap_kpc, shown.gap_kpc >= 0.0995 ? 2 : 3, "kpc"),
        tile("still", shown.still_percent, 0, "%"),
        tile("lap", shown.lap_myr, 0, p("myr")),
        ...(through
          ? [
              tile("passing", shown.passing_myr, 0, p("myr")),
              tile("passed", shown.passed, 0, ""),
              tile("closest", shown.closest_percent, 0, "%"),
            ]
          : []),
        ...(disc.mode === "wave" ? [tile("level", shown.corotation_kpc, 2, "kpc")] : []),
      ]}
    />
  );
}

/** The moment, the reader's star and the disc. Reaching for the moment stops the clock, or it would run on under the reader's hand. */
function Sliders({ disc, onChange, onHold }: { disc: Disc; onChange: (next: Disc) => void; onHold: () => void }) {
  const { p } = useWords();
  const field = (key: Quantity) => ({
    label: p(`sliders.${key}`),
    hint: p(`sliders.${key}_hint`),
    value: disc[key],
    min: RANGES[key][0],
    max: RANGES[key][1],
    onChange: (v: number) => onChange({ ...disc, [key]: within(key, v) }),
  });
  return (
    <>
      <div onFocusCapture={onHold}>
        <SliderField
          {...field("myr")}
          unit={p("myr")}
          step={10}
          digits={0}
          readoutClassName="w-48"
          onChange={(v) => {
            onHold();
            onChange({ ...disc, myr: within("myr", v) });
          }}
        />
      </div>
      {SLIDERS.filter(({ key }) => key !== "pattern_km_s_kpc" || disc.mode === "wave").map(
        ({ key, unit, step, digits }) => (
          <SliderField key={key} {...field(key)} unit={unit} step={step} digits={digits} />
        ),
      )}
    </>
  );
}

function GalaxyspiralPlay({ start }: { start: Disc }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [disc, setDisc] = useState<Disc>(start);
  const drawn = useMemo(() => stars(disc), [disc]);
  const shown = useMemo(() => figures(disc, drawn), [disc, drawn]);

  useFrameLoop(running, (dt) => {
    const next = Math.min(LAST_MYR, disc.myr + dt * MYR_PER_S);
    setDisc({ ...disc, myr: next });
    if (next >= LAST_MYR) setRunning(false);
  });
  const run = (on: boolean) => {
    if (on && disc.myr >= LAST_MYR) setDisc({ ...disc, myr: 0 });
    setRunning(on);
  };

  // A check case's "Set it up": its disc at its moment, standing still.
  useCheckSetting("galaxyspiral", (setting) => {
    setRunning(false);
    setDisc(discFrom(disc, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={disc.myr > 0} />
          <RestartButton onClick={() => setDisc({ ...disc, myr: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          {/* Another arm begins afresh: the comparison is what becomes of the same two arms. */}
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={disc.mode}
            onChange={(mode: Mode) => setDisc({ ...disc, mode, myr: 0 })}
            options={MODES.map((mode) => ({ value: mode, label: p(`modes.${mode}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <DiscView disc={disc} drawn={drawn} />
            <DiscLegend disc={disc} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PitchChart disc={disc} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Verdict disc={disc} shown={shown} />
          <Sliders disc={disc} onChange={setDisc} onHold={() => setRunning(false)} />
          <Tiles disc={disc} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

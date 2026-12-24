import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Power } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FaradayRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/faraday";
import { ExhibitFrame } from "./exhibit-frame";
import { FaradayComputed, FaradayModel, FaradayTrick } from "./faraday-sections";
import { BenchView, SpectrumView } from "./faraday-views";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, LIGHTS, SAMPLES, type FaradayFigures, type Light, type Sample, type Setup } from "./simulate/faraday";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the setup with the current as set, and whether it is switched on. */
interface Play {
  setup: Setup;
  on: boolean;
}

/** The sliders' ends: the current in A, the analyser in °, the colour in nm, the sample in cm. */
const CURRENT_A = { lowest: -10, highest: 10 } as const;
const ANALYSER_DEG = { lowest: 0, highest: 180 } as const;
const COLOUR_NM = { lowest: 400, highest: 700 } as const;
const LENGTH_CM = { lowest: 1, highest: 30 } as const;
/** The preview's loop, s: off, on, off, reversed. */
const PREVIEW = { loop: 8, on: [1, 4], back: [5, 8] } as const;
/** How close the analyser must be to a setting to count as at it, °. */
const NEAR_DEG = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: FaradayRequest): Play {
  const { sample, length_m, current_a, analyser_deg, light, nm, passes } = start;
  return { setup: { sample, length_m, current_a, analyser_deg, light, nm, passes }, on: start.on };
}

/** The current that flows: the set one while switched on. */
const flowing = (play: Play): Setup => ({ ...play.setup, current_a: play.on ? play.setup.current_a : 0 });

/** The setup a check case asks for, over the reader's; its current switched on. */
function playFrom(current: Play, setting: CheckSetting): Play {
  const n = (key: keyof Setup) => settingNumber(setting, key, current.setup[key] as number);
  const sample = (SAMPLES as readonly unknown[]).includes(setting.sample) ? (setting.sample as Sample) : null;
  const light = (LIGHTS as readonly unknown[]).includes(setting.light) ? (setting.light as Light) : null;
  const setup: Setup = {
    sample: sample ?? current.setup.sample,
    length_m: n("length_m"),
    current_a: n("current_a"),
    analyser_deg: n("analyser_deg"),
    light: light ?? current.setup.light,
    nm: n("nm"),
    passes: n("passes") === 2 ? 2 : 1,
  };
  return { setup, on: setup.current_a !== 0 };
}

/**
 * The magnet that turns light (`experiments.faraday`): polarised light through
 * a sample in a coil between two filters, the coil's field turning its plane,
 * from the browser port (`simulate/faraday.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FaradayPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.faraday as FaradayRequest | undefined) ?? null;
  const [chosen, setPlay] = useState<Play | null>(null);
  const play = chosen ?? (start ? startOf(start) : null);
  const trick = start ? { ...startOf(start).setup, light: "white" as const, passes: 1 as const } : null;
  return (
    <ExhibitFrame
      exhibit="faraday"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.faraday.at.bench")}</p>
          <p>{t("experiments.faraday.at.current")}</p>
          <p>{t("experiments.faraday.at.faraday")}</p>
        </>
      }
      whatHappens={<FaradayModel />}
      computed={<FaradayComputed />}
      sweetSpot={<FaradayTrick setup={trick} />}
    >
      {defaults.isPending || !play ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FaradayPlay play={play} onPlay={setPlay} />
      )}
    </ExhibitFrame>
  );
}

/** The current switched on, off and reversed, again and again, for the overview. */
export function FaradayPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.faraday as FaradayRequest | undefined;
  return start ? <FaradayPlay play={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The preview's play at `clock` seconds into its loop. */
function previewAt(play: Play, clock: number): Play {
  const t = clock % PREVIEW.loop;
  const on = t >= PREVIEW.on[0] && t < PREVIEW.on[1];
  const back = t >= PREVIEW.back[0] && t < PREVIEW.back[1];
  const current = Math.abs(play.setup.current_a) * (back ? -1 : 1);
  return { setup: { ...play.setup, current_a: current }, on: on || back };
}

/** What the reader is told: dark, the turn and the light through, or dark again after following it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: FaradayFigures,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.faraday.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const pct = n(100 * shown.brightness, 1);
  if (setup.current_a === 0) {
    return Math.abs(setup.analyser_deg - 90) < NEAR_DEG ? s("dark") : s("off", { pct });
  }
  if (Math.abs(setup.analyser_deg - shown.dark_deg) < NEAR_DEG) {
    const deg = n(shown.dark_deg - 90, 1);
    return setup.light === "line"
      ? s("followed_line", { deg })
      : s("followed_white", { deg, rest: n(100 * shown.remnant, 2) });
  }
  return s("on", { beta: n(shown.rotation_deg, 1), nm: n(shown.shown_nm, 0), pct });
}

/** The sample, the light and the mirror, above the views. */
function FaradayChoices({ play, onPlay }: { play: Play; onPlay: (next: Play) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.faraday.play.${key}`);
  const set = (next: Partial<Setup>) => onPlay({ ...play, setup: { ...play.setup, ...next } });
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("sample")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={play.setup.sample}
        onChange={(v: Sample) => set({ sample: v })}
        options={SAMPLES.map((v) => ({ value: v, label: p(`sample_${v}`) }))}
      />
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        value={play.setup.light}
        onChange={(v: Light) => set({ light: v })}
        options={LIGHTS.map((v) => ({ value: v, label: p(`light_${v}`) }))}
      />
      <ToggleGroup
        label={p("passes")}
        labelPlacement="above"
        size="sm"
        value={String(play.setup.passes)}
        onChange={(v: string) => set({ passes: v === "2" ? 2 : 1 })}
        options={[
          { value: "1", label: p("passes_once") },
          { value: "2", label: p("passes_back") },
        ]}
      />
    </div>
  );
}

/** The current, the analyser, the colour and the sample's length, what is seen and the figures. */
function FaradayControls({ play, onPlay, shown }: { play: Play; onPlay: (next: Play) => void; shown: FaradayFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.faraday.play.${key}`, o);
  const { setup } = play;
  const set = (next: Partial<Setup>, on = play.on) => onPlay({ setup: { ...setup, ...next }, on });
  const white = setup.light === "white";
  return (
    <>
      <SliderField
        label={p("current")}
        unit="A"
        value={setup.current_a}
        min={CURRENT_A.lowest}
        max={CURRENT_A.highest}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("current_hint")}
        onChange={(v) => set({ current_a: clamp(v, CURRENT_A.lowest, CURRENT_A.highest) }, true)}
      />
      <SliderField
        label={p("analyser")}
        unit="°"
        value={setup.analyser_deg}
        min={ANALYSER_DEG.lowest}
        max={ANALYSER_DEG.highest}
        step={0.1}
        digits={1}
        marks={[90]}
        hint={p("analyser_hint")}
        onChange={(v) => set({ analyser_deg: clamp(v, ANALYSER_DEG.lowest, ANALYSER_DEG.highest) })}
      />
      {!white && (
        <SliderField
          label={p("colour")}
          unit="nm"
          value={setup.nm}
          min={COLOUR_NM.lowest}
          max={COLOUR_NM.highest}
          step={1}
          digits={0}
          marks={[450, 589, 650]}
          hint={p("colour_hint")}
          onChange={(v) => set({ nm: clamp(v, COLOUR_NM.lowest, COLOUR_NM.highest) })}
        />
      )}
      <SliderField
        label={p("length")}
        unit="cm"
        value={setup.length_m * 100}
        min={LENGTH_CM.lowest}
        max={LENGTH_CM.highest}
        step={0.5}
        digits={1}
        marks={[2, 30]}
        hint={p("length_hint")}
        onChange={(v) => set({ length_m: clamp(v, LENGTH_CM.lowest, LENGTH_CM.highest) / 100 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, flowing(play), shown, locale)}
      </p>
      <Figures
        tiles={[
          {
            key: "turn",
            label: p("turn_tile", { nm: formatNumber(shown.shown_nm, 0, locale) }),
            value: shown.rotation_deg,
            digits: 1,
            unit: "°",
          },
          { key: "blue", label: p("blue_tile"), value: shown.blue_deg, digits: 1, unit: "°" },
          { key: "red", label: p("red_tile"), value: shown.red_deg, digits: 1, unit: "°" },
          { key: "through", label: p("through_tile"), value: 100 * shown.brightness, digits: 1, unit: "%" },
          { key: "dark", label: p("dark_tile"), value: shown.dark_deg, digits: 1, unit: "°" },
          { key: "field", label: p("field_tile"), value: 1000 * shown.centre_t, digits: 0, unit: "mT" },
          { key: "verdet", label: p("verdet_tile"), value: shown.verdet, digits: 2, unit: "rad/(T·m)" },
          { key: "dn", label: p("dn_tile"), value: 1e8 * shown.index_difference, digits: 2, unit: "·10⁻⁸" },
          {
            key: "isolator",
            label: p("isolator_tile"),
            value: shown.isolator_m === null ? null : 100 * shown.isolator_m,
            digits: 1,
            unit: "cm",
            note: shown.isolator_m === null ? p("no_current") : undefined,
          },
        ]}
      />
    </>
  );
}

function FaradayPlay({
  play,
  onPlay,
  preview = false,
  paused = false,
}: { play: Play; onPlay?: (next: Play) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState<number>(PREVIEW.on[0]);
  const now = preview ? previewAt(play, clock) : play;
  const setup = flowing(now);
  const shown = figures(setup);

  useFrameLoop(preview && running, (dt) => setClock((c) => (c + dt) % PREVIEW.loop));

  // A check case's "Set it up": its sample, current, analyser, light and passes.
  useCheckSetting("faraday", (setting) => {
    if (preview || !onPlay) return false;
    onPlay(playFrom(play, setting));
    return true;
  });

  const bench = <BenchView setup={setup} shown={shown} />;
  if (preview || !onPlay) return bench;

  const p = (key: string) => t(`experiments.faraday.play.${key}`);
  const atDark = Math.abs(play.setup.analyser_deg - shown.dark_deg) < NEAR_DEG;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction
            icon={Power}
            label={play.on ? p("switch_off") : p("switch_on")}
            variant={play.on ? "secondary" : "default"}
            onClick={() => onPlay({ ...play, on: !play.on })}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onPlay({ ...play, setup: { ...play.setup, current_a: -play.setup.current_a } })}
          >
            {p("reverse")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={atDark}
            onClick={() =>
              onPlay({ ...play, setup: { ...play.setup, analyser_deg: Math.round(10 * shown.dark_deg) / 10 } })
            }
          >
            {p("follow")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <FaradayChoices play={play} onPlay={onPlay} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {bench}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpectrumView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.faraday.spectrum.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FaradayControls play={play} onPlay={onPlay} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

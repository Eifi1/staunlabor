import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { KettlewhistleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/kettlewhistle";
import { ExhibitFrame } from "./exhibit-frame";
import { KettlewhistleComputed, KettlewhistleModel, KettlewhistleTrick } from "./kettlewhistle-sections";
import { ToneChart, WhistleView } from "./kettlewhistle-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GAPS_MM,
  HOLES_MM,
  POWERS_W,
  SPOUTS_MM,
  WIDTHS_MM,
  figures,
  type Whistle,
  type WhistleFigures,
} from "./simulate/kettlewhistle";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One beat is drawn in so many seconds, however high the tone: slow enough to follow, far from flashing. */
const BEAT_S = 1.5;
/** The beats gone by as the page opens, so that the rings are there at once. */
const BEATS_BEFORE = 20.4;
/** How loud the tone is played: a pure tone of some thousand hertz is shrill. */
const LOUD = 0.25;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The whistle a check case asks for, over the reader's. */
function whistleFrom(current: Whistle, setting: CheckSetting): Whistle {
  const n = (key: keyof Whistle) => settingNumber(setting, key, current[key]);
  return {
    power_w: n("power_w"),
    hole_mm: n("hole_mm"),
    width_mm: n("width_mm"),
    gap_mm: n("gap_mm"),
    spout_mm: n("spout_mm"),
  };
}

/**
 * Why the kettle whistles (`experiments.kettlewhistle`): the whistle cut open, its tone at any heat and the spout's own
 * tone next to it, from the browser port (`simulate/kettlewhistle.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing sounds until the visitor asks.
 */
export function KettlewhistlePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.kettlewhistle as KettlewhistleRequest | undefined) ?? null;
  const [chosen, setWhistle] = useState<Whistle | null>(null);
  const whistle = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="kettlewhistle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.kettlewhistle.at.whistle")}</p>
          <p>{t("experiments.kettlewhistle.at.page")}</p>
        </>
      }
      whatHappens={<KettlewhistleModel />}
      computed={<KettlewhistleComputed />}
      sweetSpot={<KettlewhistleTrick />}
    >
      {defaults.isPending || !whistle ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KettlewhistlePlay whistle={whistle} onWhistle={setWhistle} />
      )}
    </ExhibitFrame>
  );
}

/** The whistle at work, for the overview. */
export function KettlewhistlePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.kettlewhistle as KettlewhistleRequest | undefined;
  return start ? <KettlewhistlePlay whistle={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what sets the tone, how high it is, and where the spout's own tone lies. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: WhistleFigures,
  locale: string,
): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.kettlewhistle.play.status.${key}`, values);
  const tone = s(shown.rings ? "rings" : "chamber", { hz: formatNumber(shown.hz, 0, locale) });
  return `${tone} ${shown.off === 0 ? s("on") : s("spout", { own: formatNumber(shown.spout_hz, 0, locale) })}`;
}

/** The heat and the hole, which make the rings' tone; the chamber's size and the spout, which have tones of their own. */
function WhistleSliders({ whistle, onWhistle }: { whistle: Whistle; onWhistle: (next: Whistle) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.kettlewhistle.play.${key}`);
  return (
    <>
      <SliderField
        label={p("power")}
        unit="W"
        value={whistle.power_w}
        min={POWERS_W[0]}
        max={POWERS_W[1]}
        step={10}
        digits={0}
        marks={[300, 600]}
        hint={p("power_hint")}
        onChange={(v) => onWhistle({ ...whistle, power_w: clamp(v, POWERS_W) })}
      />
      <SliderField
        label={p("hole")}
        unit="mm"
        value={whistle.hole_mm}
        min={HOLES_MM[0]}
        max={HOLES_MM[1]}
        step={0.1}
        digits={1}
        marks={[3, 4]}
        hint={p("hole_hint")}
        onChange={(v) => onWhistle({ ...whistle, hole_mm: clamp(v, HOLES_MM) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={whistle.gap_mm}
        min={GAPS_MM[0]}
        max={GAPS_MM[1]}
        step={0.5}
        digits={1}
        hint={p("gap_hint")}
        onChange={(v) => onWhistle({ ...whistle, gap_mm: clamp(v, GAPS_MM) })}
      />
      <SliderField
        label={p("width")}
        unit="mm"
        value={whistle.width_mm}
        min={WIDTHS_MM[0]}
        max={WIDTHS_MM[1]}
        step={1}
        digits={0}
        hint={p("width_hint")}
        onChange={(v) => onWhistle({ ...whistle, width_mm: clamp(v, WIDTHS_MM) })}
      />
      <SliderField
        label={p("spout")}
        unit="mm"
        value={whistle.spout_mm}
        min={SPOUTS_MM[0]}
        max={SPOUTS_MM[1]}
        step={5}
        digits={0}
        marks={[60, 120]}
        hint={p("spout_hint")}
        onChange={(v) => onWhistle({ ...whistle, spout_mm: clamp(v, SPOUTS_MM) })}
      />
    </>
  );
}

/** The steam's figures and the tones'; the way in a beat only where rings set it. */
function WhistleTiles({ shown }: { shown: WhistleFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.kettlewhistle.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "tone", label: p("tone"), value: shown.hz, digits: 0, unit: "Hz" },
        { key: "speed", label: p("speed"), value: shown.speed_ms, digits: 1, unit: "m/s" },
        { key: "steam", label: p("steam"), value: 60 * shown.steam_g_s, digits: 1, unit: "g/min" },
        { key: "reynolds", label: p("reynolds"), value: shown.reynolds, digits: 0, unit: "" },
        { key: "switch", label: p("switch"), value: shown.switch_w, digits: 0, unit: "W" },
        { key: "chamber", label: p("chamber"), value: shown.chamber_hz, digits: 0, unit: "Hz" },
        ...(shown.rings ? [{ key: "path", label: p("path"), value: shown.path_mm, digits: 1, unit: "mm" }] : []),
        { key: "own", label: p("own"), value: shown.spout_hz, digits: 0, unit: "Hz" },
        { key: "off", label: p("off"), value: 100 * shown.off, digits: 1, unit: "%" },
      ]}
    />
  );
}

function KettlewhistlePlay({
  whistle,
  onWhistle,
  preview = false,
  paused = false,
}: { whistle: Whistle; onWhistle?: (next: Whistle) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [sound, setSound] = useState(false);
  const shown = useMemo(() => figures(whistle), [whistle]);
  // A new array each time: the hook sets the level anew after a new pitch has built a new graph.
  const { available } = useTones(sound && !preview, [shown.hz], [LOUD]);

  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": its whistle and its heat.
  useCheckSetting("kettlewhistle", (setting) => {
    if (preview || !onWhistle) return false;
    onWhistle(whistleFrom(whistle, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.kettlewhistle.play.${key}`);
  const scene = <WhistleView whistle={whistle} shown={shown} phase={BEATS_BEFORE + clock / BEAT_S} />;
  if (preview || !onWhistle) return scene;

  const spoutHeat = shown.spout_w;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ToneChart whistle={whistle} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.kettlewhistle.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WhistleSliders whistle={whistle} onWhistle={onWhistle} />
          <Button
            size="sm"
            disabled={spoutHeat === null}
            onClick={() => spoutHeat !== null && onWhistle({ ...whistle, power_w: spoutHeat })}
          >
            {p("to_spout")}
          </Button>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, shown, locale)}
          </p>
          <WhistleTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GammaspecRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gammaspec";
import { ExhibitFrame } from "./exhibit-frame";
import { GammaGuess } from "./gammaspec-guess";
import { GammaspecComputed, GammaspecModel, GammaspecTrick } from "./gammaspec-sections";
import { CloseView, SpectrumView } from "./gammaspec-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BLUR_PCT,
  CRYSTALS,
  figures,
  lines,
  MARK_KEV,
  MOST_COUNTS,
  SAMPLE_KINDS,
  type CrystalKind,
  type GammaspecFigures,
  type Look,
  type SampleKind,
} from "./simulate/gammaspec";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** So many pulses a second come in while it runs: all of them in ten seconds, whatever the sample would take. */
const PER_S = 2000;
/** The preview: granite, all its pulses in so many seconds, then a rest. */
const PREVIEW = { sample: "granite", counting: 6, rest: 3 } as const;
/** Seconds, minutes, hours, days: the unit a time is told in, and from how many seconds on. */
const TIMES = [
  { unit: "d", s: 86_400, from: 172_800 },
  { unit: "h", s: 3600, from: 7200 },
  { unit: "min", s: 60, from: 120 },
  { unit: "s", s: 1, from: 0 },
] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const strongest = (sample: SampleKind) =>
  lines(sample).reduce((top, line) => (line.per_s > top.per_s ? line : top)).kev;
const tenth = (kev: number) => Math.round(kev * 10) / 10;

/** The sample's next line above the mark, or from the last one its first. */
function nextLine({ sample, mark_kev }: Look): number {
  const all = lines(sample)
    .map((line) => tenth(line.kev))
    .sort((a, b) => a - b);
  return all.find((kev) => kev > mark_kev) ?? all[0];
}

/** What a check case asks for, over the reader's setting. */
function lookFrom(current: Look, setting: CheckSetting): Look {
  const { sample, crystal } = setting;
  return {
    sample: SAMPLE_KINDS.find((kind) => kind === sample) ?? current.sample,
    crystal: crystal === "nai" || crystal === "germanium" ? crystal : current.crystal,
    blur_pct: settingNumber(setting, "blur_pct", current.blur_pct),
    counts: Math.round(settingNumber(setting, "counts", current.counts)),
    mark_kev: settingNumber(setting, "mark_kev", current.mark_kev),
  };
}

/**
 * Every nucleus signs its name (`experiments.gammaspec`): a sample before a crystal, its gamma quanta counted by energy, and a mark
 * that asks a table whose line stands there; from the browser port (`simulate/gammaspec.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GammaspecPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.gammaspec as GammaspecRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="gammaspec"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gammaspec.at.crystal")}</p>
          <p>{t("experiments.gammaspec.at.page")}</p>
        </>
      }
      whatHappens={<GammaspecModel />}
      computed={<GammaspecComputed />}
      sweetSpot={<GammaspecTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <GammaspecPlay start={start} />
          <GammaGuess />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The granite's spectrum growing out of single pulses, for the overview. */
export function GammaspecPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gammaspec as GammaspecRequest | undefined;
  return start ? <GammaspecGrowing start={start} paused={paused} /> : <PreviewPending />;
}

function GammaspecGrowing({ start, paused }: { start: Look; paused: boolean }) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(paused ? PREVIEW.counting : 0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const share = Math.min(1, (clock % (PREVIEW.counting + PREVIEW.rest)) / PREVIEW.counting);
  const look = { ...start, sample: PREVIEW.sample, counts: Math.round(share * MOST_COUNTS) };
  return <SpectrumView look={look} marked={false} label={t("experiments.gammaspec.view_spectrum")} />;
}

/** What the mark finds in the table, and whether the sample has a line there. */
function useStatus(look: Look, shown: GammaspecFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.gammaspec.play.status.${key}`, values);
  if (look.counts === 0) return s("empty");
  const kev = formatNumber(look.mark_kev, 1, locale);
  if (shown.fitting.length === 0) return s("none", { kev });
  const names = new Intl.ListFormat(locale, { type: "conjunction" }).format(
    shown.fitting.map((name) => `${t(`experiments.gammaspec.nuclei.${name}`)} (${name})`),
  );
  if (shown.present.length === 0) return s("absent", { kev, names });
  return s(shown.fitting.length === 1 ? "one" : "many", { kev, names });
}

function GammaspecChoices({ look, onLook }: { look: Look; onLook: (next: Partial<Look>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gammaspec.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("sample")}
        labelPlacement="above"
        overflow="wrap"
        size="sm"
        value={look.sample}
        onChange={(sample: SampleKind) => onLook({ sample, mark_kev: tenth(strongest(sample)) })}
        options={SAMPLE_KINDS.map((kind) => ({ value: kind, label: p(kind) }))}
      />
      <ToggleGroup
        label={p("crystal")}
        labelPlacement="above"
        size="sm"
        value={look.crystal}
        onChange={(crystal: CrystalKind) => onLook({ crystal, blur_pct: CRYSTALS[crystal].blur_pct })}
        options={[
          { value: "nai", label: p("nai") },
          { value: "germanium", label: p("germanium") },
        ]}
      />
    </div>
  );
}

function GammaspecSliders({
  look,
  onLook,
  onStop,
}: {
  look: Look;
  onLook: (next: Partial<Look>) => void;
  onStop: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gammaspec.play.${key}`);
  return (
    <>
      <SliderField
        label={p("mark")}
        unit="keV"
        value={look.mark_kev}
        min={MARK_KEV[0]}
        max={MARK_KEV[1]}
        step={0.1}
        digits={1}
        hint={p("mark_hint")}
        onChange={(v) => onLook({ mark_kev: clamp(v, MARK_KEV) })}
      />
      <SliderField
        label={p("blur")}
        unit="%"
        log
        value={look.blur_pct}
        min={BLUR_PCT[0]}
        max={BLUR_PCT[1]}
        step={0.01}
        digits={2}
        marks={[CRYSTALS.germanium.blur_pct, CRYSTALS.nai.blur_pct]}
        hint={p("blur_hint")}
        onChange={(v) => onLook({ blur_pct: clamp(v, BLUR_PCT) })}
      />
      {/* A number typed here while pulses come in would be written over by the next frame. */}
      <div onFocus={onStop}>
        <SliderField
          label={p("counts")}
          unit=""
          value={look.counts}
          min={0}
          max={MOST_COUNTS}
          step={100}
          digits={0}
          hint={p("counts_hint")}
          onChange={(v) => onLook({ counts: Math.round(clamp(v, [0, MOST_COUNTS])) })}
        />
      </div>
    </>
  );
}

function GammaspecTiles({ shown }: { shown: GammaspecFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gammaspec.play.${key}`);
  const time = TIMES.find(({ from }) => shown.time_s >= from) ?? TIMES[3];
  const percent = (share: number | null) => (share === null ? null : 100 * share);
  return (
    <Figures
      tiles={[
        { key: "width", label: p("width_tile"), value: shown.width_kev, digits: 1, unit: "keV" },
        { key: "line", label: p("line_tile"), value: shown.line_kev, digits: 1, unit: "keV" },
        { key: "whole", label: p("whole_tile"), value: percent(shown.whole_share), digits: 0, unit: "%" },
        { key: "edge", label: p("edge_tile"), value: shown.edge_kev, digits: 0, unit: "keV" },
        { key: "caught", label: p("caught_tile"), value: percent(shown.caught_share), digits: 0, unit: "%" },
        {
          key: "time",
          label: p("time_tile"),
          value: shown.time_s / time.s,
          digits: time.unit === "s" ? 0 : 1,
          unit: time.unit === "d" ? p("day") : time.unit,
          note: p("time_note"),
        },
      ]}
    />
  );
}

function GammaspecPlay({ start }: { start: GammaspecRequest }) {
  const { t } = useTranslation();
  const [look, setLook] = useState<Look>(start);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(look);
  const status = useStatus(look, shown);
  const change = (next: Partial<Look>) => setLook((current) => ({ ...current, ...next }));

  useFrameLoop(running, (dt) => {
    const counts = Math.min(MOST_COUNTS, look.counts + Math.max(1, Math.round(dt * PER_S)));
    change({ counts });
    if (counts >= MOST_COUNTS) setRunning(false);
  });

  /** On from these pulses; once all are in, again from none. */
  const go = (on: boolean) => {
    if (on && look.counts >= MOST_COUNTS) change({ counts: 0 });
    setRunning(on);
  };

  // A check case's "Set it up": its sample, crystal, blur and mark, all pulses in.
  useCheckSetting("gammaspec", (setting) => {
    setRunning(false);
    setLook(lookFrom(look, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.gammaspec.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={look.counts > 0 && look.counts < MOST_COUNTS}
            onRunningChange={go}
          />
          <RestartButton onClick={() => change({ counts: 0 })} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => change({ mark_kev: nextLine(look) })}>
            {p("next")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <GammaspecChoices look={look} onLook={change} />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            <SpectrumView look={look} edge={shown.edge_kev} label={t("experiments.gammaspec.view_spectrum")} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <CloseView look={look} />
            <figcaption className="text-center text-caption text-muted">{p("close_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GammaspecSliders look={look} onLook={change} onStop={() => setRunning(false)} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GammaspecTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

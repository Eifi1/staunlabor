import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RulerdropRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rulerdrop";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { useCatching } from "./rulerdrop-catch";
import { RulerRun } from "./rulerdrop-run";
import { RulerdropComputed, RulerdropModel, RulerdropTrick } from "./rulerdrop-sections";
import { DropView, FallChart, StickView } from "./rulerdrop-views";
import { FELL_MM, NOTE_MM, figures, type Drop, type DropFigures, type Place } from "./simulate/rulerdrop";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: held, then falling this many times slower, then caught at the page's start; it opens caught. In s. */
const PREVIEW = { held_s: 1, slower: 5, caught_s: 3, from_s: 2.1 } as const;

const clamp = (v: number, [lowest, highest]: readonly number[]) => Math.min(highest, Math.max(lowest, v));

/**
 * Catch the ruler (`experiments.rulerdrop`): the visitor closes the fingers on a falling stick five times, and reads his time
 * off its centimetres; beside it what a real ruler says, and why a banknote is gone before anyone can react. From the browser
 * port (`simulate/rulerdrop.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults;
 * the visitor's times stay on the page.
 */
export function RulerdropPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rulerdrop as RulerdropRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="rulerdrop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rulerdrop.at.ruler")}</p>
          <p>{t("experiments.rulerdrop.at.do")}</p>
          <p>{t("experiments.rulerdrop.at.private")}</p>
        </>
      }
      whatHappens={<RulerdropModel />}
      computed={<RulerdropComputed />}
      sweetSpot={<RulerdropTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RulerdropPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The stick held, let go and caught, over and over, for the overview. */
export function RulerdropPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rulerdrop as RulerdropRequest | undefined;
  return start ? <PreviewCatch start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewCatch({ start, paused }: { start: Drop; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from_s);
  const time = useMemo(() => figures(start).time_ms, [start]);
  const falls = (time / 1000) * PREVIEW.slower;
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (PREVIEW.held_s + falls + PREVIEW.caught_s)));
  const since = clock - PREVIEW.held_s;
  const caught = since >= falls;
  return (
    <StickView
      times={caught ? [time] : []}
      falling={since >= 0 && !caught ? (since * 1000) / PREVIEW.slower : null}
      last={caught ? "caught" : null}
    />
  );
}

/** The visitor's five tries and, below, what a real ruler says. */
function RulerdropPlay({ start }: { start: Drop }) {
  const catching = useCatching();
  const [drop, setDrop] = useState<Drop>(start);

  // A check case's "Set it up": the reading, the banknote and the place.
  useCheckSetting("rulerdrop", (setting) => {
    setDrop({
      fell_mm: settingNumber(setting, "fell_mm", drop.fell_mm),
      note_mm: settingNumber(setting, "note_mm", drop.note_mm),
      place: setting.place === "moon" ? "moon" : "earth",
    });
    return true;
  });

  return (
    <>
      <RulerRun catching={catching} />
      <ModelCard drop={drop} mine={catching.found?.middle_ms ?? null} onDrop={setDrop} />
    </>
  );
}

/** What the reading says, and what the banknote did in that time. */
function useModelStatus(drop: Drop, shown: DropFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.rulerdrop.play.status.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const values = {
    cm: n(drop.fell_mm / 10, 1),
    ms: n(shown.time_ms),
    note: n(shown.note_ms),
    fallen: n(shown.fallen_mm / 10, 1),
  };
  const says = [s(`time_${drop.place}`, values), s(shown.caught ? "caught" : "gone", values)];
  if (shown.early) says.push(s("early"));
  return says.join(" ");
}

/** The place, the two sliders and the model's figures. */
function ModelControls({ drop, shown, onDrop }: { drop: Drop; shown: DropFigures; onDrop: (next: Drop) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.rulerdrop.play.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  return (
    <>
      <SliderField
        label={p("fell")}
        unit="cm"
        value={drop.fell_mm / 10}
        min={FELL_MM[0] / 10}
        max={FELL_MM[1] / 10}
        step={0.5}
        digits={1}
        marks={[20, 30]}
        hint={p("fell_hint")}
        onChange={(v) => onDrop({ ...drop, fell_mm: clamp(v * 10, FELL_MM) })}
      />
      <SliderField
        label={p("note")}
        unit="mm"
        value={drop.note_mm}
        min={NOTE_MM[0]}
        max={NOTE_MM[1]}
        step={1}
        digits={0}
        marks={[137]}
        hint={p("note_hint")}
        onChange={(v) => onDrop({ ...drop, note_mm: clamp(v, NOTE_MM) })}
      />
      <Figures
        tiles={[
          {
            key: "time",
            label: p("time_tile"),
            value: shown.time_ms,
            digits: 0,
            unit: "ms",
            note: p("time_note", { low: n(shown.low_ms), high: n(shown.high_ms) }),
          },
          { key: "note", label: p("note_tile"), value: shown.note_ms, digits: 0, unit: "ms" },
          { key: "speed", label: p("speed_tile"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
          { key: "ruler", label: p("ruler_tile"), value: shown.ruler_ms, digits: 0, unit: "ms" },
        ]}
      />
    </>
  );
}

/** The model: the ruler and the banknote as the fingers close, and the fall over time. */
function ModelCard({ drop, mine, onDrop }: { drop: Drop; mine: number | null; onDrop: (next: Drop) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rulerdrop.play.${key}`);
  const shown = useMemo(() => figures(drop), [drop]);
  const says = useModelStatus(drop, shown);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("place")}
            labelPlacement="above"
            size="sm"
            value={drop.place}
            onChange={(v: string) => onDrop({ ...drop, place: v as Place })}
            options={[
              { value: "earth", label: p("earth") },
              { value: "moon", label: p("moon") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <DropView drop={drop} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_drop")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" data-testid="model-says">
            {says}
          </p>
          <figure className="space-y-1">
            <FallChart drop={drop} shown={shown} mine={mine} />
            <figcaption className="text-center text-caption text-muted">{p("caption_chart")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls drop={drop} shown={shown} onDrop={onDrop} />
        </div>
      </div>
    </WidgetCard>
  );
}

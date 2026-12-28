/**
 * The visitor's own try on the page on the turned-over eyes and mouth: the face turns between upside down and upright, a press
 * keeps the angle at which its expression tips, and the marks of both ways are read as two means.
 *
 * Apart from `upsidedownface-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The marks stay in this
 * component's memory: nothing is stored and nothing is sent, and the page says so.
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { FEWEST, partsDeg, readMarks, type Reading } from "./simulate/upsidedownface";
import { SIDE } from "./stage";
import type { Parts } from "./upsidedownface-face";
import { FaceView, MarksChart } from "./upsidedownface-views";

const PARTS: readonly Parts[] = ["both", "eyes", "mouth", "none"];

/** The face on its way: its angle from upright, whether it turns towards upright, and whether this way's mark is still to be
 *  given: one a way, or a second press would count one tipping twice. */
interface Way {
  angle: number;
  toward: boolean;
  open: boolean;
}

/** A tipping the visitor marked, with what it was marked for: other parts or another pace are another trial. */
interface Mark {
  angle: number;
  toward: boolean;
  parts: Parts;
  speed: number;
}

/** Upside down, as if it had just been turned there: the first way leads to upright. */
const START: Way = { angle: 180, toward: false, open: false };

const arrived = (way: Way) => (way.toward ? way.angle <= 0 : way.angle >= 180);

/** The way back from an end, or on from where the face stands. */
const started = (way: Way): Way => (arrived(way) ? { ...way, toward: !way.toward, open: true } : way);

/** The face turned on by `degrees`, no further than the end. */
const further = (way: Way, degrees: number): Way => ({
  ...way,
  angle: way.toward ? Math.max(0, way.angle - degrees) : Math.min(180, way.angle + degrees),
});

/** The face turned to `angle` by hand: turning round begins a new way. */
function turnedTo(way: Way, angle: number): Way {
  const to = Math.min(180, Math.max(0, angle));
  if (to === way.angle) return way;
  const toward = to < way.angle;
  return { angle: to, toward, open: way.open || toward !== way.toward };
}

/** What the reader is told: what to look for, that the mark is kept, or what the marks say and how sure that is. */
function useStatus(parts: Parts, way: Way, turning: boolean, counts: readonly number[], found: Reading | null) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) =>
    t(`experiments.upsidedownface.turn.status.${key}`, values);
  if (parts === "none") return s("none");
  if (turning) return s(!way.open ? "kept" : way.toward ? "press_toward" : "press_away");
  if (!found) return s(counts.some((n) => n > 0) ? "other_way" : "idle");
  const n = (degrees: number) => formatNumber(degrees, 1, locale);
  if (found.error_deg === null) return s("few", { toward: n(found.toward_deg), away: n(found.away_deg) });
  const sure = 2 * found.error_deg;
  const values = { apart: n(Math.abs(found.overlap_deg)), sure: n(sure) };
  if (Math.abs(found.overlap_deg) <= sure) return s("unsure", values);
  return s(found.overlap_deg > 0 ? "later" : "earlier", values);
}

/** The angle by hand, and what the face and the marks come to. */
function TurnFigures({
  way,
  parts,
  counts,
  found,
  means,
  onAngle,
}: {
  way: Way;
  parts: Parts;
  counts: readonly number[];
  found: Reading | null;
  means: readonly (number | null)[];
  onAngle: (angle: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.upsidedownface.turn.${key}`, values);
  const marks = (k: number) => p("marks", { number: String(counts[k]) });
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={way.angle}
        min={0}
        max={180}
        step={1}
        digits={0}
        marks={[90]}
        hint={p("angle_hint")}
        onChange={onAngle}
      />
      <Figures
        tiles={[
          {
            key: "parts",
            label: p("parts_angle"),
            value: parts === "none" ? way.angle : partsDeg(way.angle),
            digits: 0,
            unit: "°",
            note: p("parts_note"),
          },
          { key: "toward", label: p("toward"), value: means[0], digits: 1, unit: "°", note: marks(0) },
          { key: "away", label: p("away"), value: means[1], digits: 1, unit: "°", note: marks(1) },
          { key: "centre", label: p("centre"), value: found?.centre_deg ?? null, digits: 1, unit: "°" },
        ]}
      />
    </>
  );
}

/** Which parts are turned over, and the press that keeps the angle. */
function TurnChoices({
  parts,
  canMark,
  onParts,
  onMark,
}: {
  parts: Parts;
  canMark: boolean;
  onParts: (parts: Parts) => void;
  onMark: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.upsidedownface.turn.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Button onClick={onMark} disabled={!canMark}>
        {p("mark")}
      </Button>
      <ToggleGroup
        label={p("parts")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={parts}
        onChange={(v: string) => onParts(PARTS.find((part) => part === v) ?? parts)}
        options={PARTS.map((part) => ({ value: part, label: p(`part.${part}`) }))}
      />
    </div>
  );
}

const meanOf = (marks: readonly number[]) =>
  marks.length ? marks.reduce((all, mark) => all + mark, 0) / marks.length : null;

/** The card with the face, turning at `speed` degrees a second. */
export function UpsidedownfaceTurn({ speed }: { speed: number }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.upsidedownface.turn.${key}`, values);
  const { running, setRunning } = useRunning({ initially: false });
  const [way, setWay] = useState<Way>(START);
  const [parts, setParts] = useState<Parts>("both");
  const [marks, setMarks] = useState<readonly Mark[]>([]);
  const turning = running && !arrived(way);
  const kept = useMemo(() => {
    const of = (toward: boolean) =>
      marks.filter((m) => m.toward === toward && m.parts === parts && m.speed === speed).map((m) => m.angle);
    return { toward: of(true), away: of(false) };
  }, [marks, parts, speed]);
  const found = kept.toward.length && kept.away.length ? readMarks(kept.toward, kept.away) : null;
  const counts = [kept.toward.length, kept.away.length];
  const status = useStatus(parts, way, turning, counts, found);

  useFrameLoop(turning, (dt) => setWay((w) => further(w, speed * dt)));

  const run = (on: boolean) => {
    if (on) setWay(started);
    setRunning(on);
  };
  const byHand = (angle: number) => {
    setRunning(false);
    setWay((w) => turnedTo(w, angle));
  };
  const mark = () => {
    setMarks((all) => [...all, { angle: way.angle, toward: way.toward, parts, speed }]);
    setWay((w) => ({ ...w, open: false }));
  };

  // The two cases of 2014 set the face, with both parts turned over; the others are the model's.
  useCheckSetting("upsidedownface", (setting) => {
    if (!("face_deg" in setting)) return false;
    const angle = settingNumber(setting, "face_deg", way.angle);
    setRunning(false);
    setParts("both");
    setWay({ angle, toward: angle < 90, open: false });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint", { fewest: String(FEWEST) })}
      actions={
        <>
          <RunPauseButton running={turning} onRunningChange={run} started={way.angle > 0 && way.angle < 180} />
          <IconAction icon={Eraser} label={p("erase")} disabled={marks.length === 0} onClick={() => setMarks([])} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <TurnChoices parts={parts} canMark={way.open && parts !== "none"} onParts={setParts} onMark={mark} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FaceView angle={way.angle} parts={parts} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          {found && (
            <figure className="space-y-1" data-no-dock>
              <MarksChart toward={kept.toward} away={kept.away} />
              <figcaption className="text-center text-caption text-muted">{p("marks_caption")}</figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {/* A reader who goes into the number stops the turning, or the next frame would write over it. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <TurnFigures
              way={way}
              parts={parts}
              counts={counts}
              found={found}
              means={[meanOf(kept.toward), meanOf(kept.away)]}
              onAngle={byHand}
            />
          </div>
        </div>
      </div>
    </WidgetCard>
  );
}

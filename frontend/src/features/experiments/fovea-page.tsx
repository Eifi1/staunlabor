import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Crosshair } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FoveaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fovea";
import { ExhibitFrame } from "./exhibit-frame";
import { FoveaComputed, FoveaModel, FoveaTrick } from "./fovea-sections";
import { FoveaTrial } from "./fovea-trial";
import { PageView, type Mine } from "./fovea-views";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DISTANCES_CM,
  GAZE_MM,
  LETTERS_MM,
  LIMITS,
  PAGES,
  SPACINGS_MM,
  TIMES,
  figures,
  type FoveaFigures,
  type Setup,
} from "./simulate/fovea";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How far beside the cross the test's letter stands first, degrees. */
const FIRST_ANGLE = 8;
/** The preview's gaze goes round the page in so many seconds, this far out, mm. */
const PREVIEW = { round_s: 9, x: 55, y: 32 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The gaze kept to where the eyes may rest, in whole millimetres. */
const gazeAt = (x: number, y: number) => ({
  gaze_x_mm: clamp(Math.round(x), [-GAZE_MM[0], GAZE_MM[0]]),
  gaze_y_mm: clamp(Math.round(y), [-GAZE_MM[1], GAZE_MM[1]]),
});

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  const n = (key: "distance_cm" | "letter_mm" | "spacing_mm" | "times" | "gaze_x_mm" | "gaze_y_mm") =>
    settingNumber(setting, key, now[key]);
  return {
    page: PAGES.find((page) => page === setting.page) ?? now.page,
    limit: LIMITS.find((limit) => limit === setting.limit) ?? now.limit,
    distance_cm: n("distance_cm"),
    letter_mm: n("letter_mm"),
    spacing_mm: n("spacing_mm"),
    times: n("times"),
    gaze_x_mm: n("gaze_x_mm"),
    gaze_y_mm: n("gaze_y_mm"),
  };
}

/**
 * How little one sees sharply (`experiments.fovea`): a page of letters before resting eyes, each judged
 * by its size and its place, equal letters or ones that grow outward; then the visitor's own test beside a
 * cross at true size. From the browser port (`simulate/fovea.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults; the results stay on the page.
 */
export function FoveaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fovea as FoveaRequest | undefined) ?? null;
  const [mine, setMine] = useState<readonly Mine[]>([]);
  /** One result a place: a longer test replaces its own earlier one. */
  const keep = (found: Mine) => setMine((all) => [...all.filter((one) => one.angle !== found.angle), found]);
  return (
    <ExhibitFrame
      exhibit="fovea"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fovea.at.cross")}</p>
          <p>{t("experiments.fovea.at.page")}</p>
          <p>{t("experiments.fovea.at.private")}</p>
        </>
      }
      whatHappens={<FoveaModel />}
      computed={<FoveaComputed />}
      sweetSpot={<FoveaTrick mine={mine} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FoveaPlay start={start} onMine={keep} />
      )}
    </ExhibitFrame>
  );
}

/** The gaze going round the page, the letters it can read moving with it. */
export function FoveaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fovea as FoveaRequest | undefined;
  return start ? <PreviewPage start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPage({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const turn = (2 * Math.PI * clock) / PREVIEW.round_s;
  const setup: Setup = { ...start, gaze_x_mm: PREVIEW.x * Math.sin(turn), gaze_y_mm: PREVIEW.y * Math.sin(2 * turn) };
  return <PageView setup={setup} shown={figures(setup)} />;
}

/** The page of letters and the test, at one distance. */
function FoveaPlay({ start, onMine }: { start: Setup; onMine: (mine: Mine) => void }) {
  const [setup, setSetup] = useState<Setup>(start);
  const [angle, setAngle] = useState(FIRST_ANGLE);
  const change = (next: Partial<Setup>) => setSetup((now) => ({ ...now, ...next }));
  // A check case's "Set it up": the page of letters, and the test's place if the case names one.
  useCheckSetting("fovea", (setting) => {
    setSetup((now) => setupFrom(now, setting));
    setAngle((now) => settingNumber(setting, "angle_deg", now));
    return true;
  });
  return (
    <>
      <PageCard setup={setup} onChange={change} />
      <FoveaTrial
        angle={angle}
        distanceCm={setup.distance_cm}
        onAngle={setAngle}
        onDistance={(distance_cm) => change({ distance_cm })}
        onMine={onMine}
      />
    </>
  );
}

/** What the page of letters shows, in one or two sentences. */
function useStatus(setup: Setup, shown: FoveaFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) =>
    t(`experiments.fovea.play.status.${key}`, {
      read: formatNumber(shown.read, 0, locale),
      total: formatNumber(shown.total, 0, locale),
      cm: formatNumber((shown.size_mm ?? 0) / 10, 1, locale),
    });
  if (setup.page === "grown") return s(shown.read === shown.total ? "grown_all" : "grown");
  if (shown.size_mm === null) return s("nowhere");
  if (shown.read === shown.total) return s("all");
  if (setup.limit === "size") return s("size");
  return s(shown.crowd_deg !== null && shown.crowd_deg < (shown.size_deg ?? 0) ? "crowded" : "both");
}

/** The equal letters' height and spacing, or how far above their threshold the growing ones are; the distance and the gaze. */
function PageControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fovea.play.${key}`);
  const slider = (
    key: "distance_cm" | "letter_mm" | "spacing_mm" | "times" | "gaze_x_mm" | "gaze_y_mm",
    bounds: readonly [number, number],
    unit: string,
    step: number,
    digits: number,
  ) => (
    <SliderField
      label={p(key)}
      unit={unit}
      value={setup[key]}
      min={bounds[0]}
      max={bounds[1]}
      step={step}
      digits={digits}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [key]: clamp(v, bounds) })}
    />
  );
  return (
    <>
      {setup.page === "even" ? (
        <>
          {slider("letter_mm", LETTERS_MM, "mm", 0.5, 1)}
          {slider("spacing_mm", SPACINGS_MM, "mm", 1, 0)}
        </>
      ) : (
        slider("times", TIMES, "×", 0.1, 1)
      )}
      {slider("distance_cm", DISTANCES_CM, "cm", 1, 0)}
      {slider("gaze_x_mm", [-GAZE_MM[0], GAZE_MM[0]], "mm", 1, 0)}
      {slider("gaze_y_mm", [-GAZE_MM[1], GAZE_MM[1]], "mm", 1, 0)}
    </>
  );
}

/** The page before resting eyes: what can be read of it, and by which limit. */
function PageCard({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fovea.play.${key}`);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);
  const even = setup.page === "even";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <IconAction
          icon={Crosshair}
          variant="secondary"
          label={p("middle")}
          onClick={() => onChange({ gaze_x_mm: 0, gaze_y_mm: 0 })}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-1`}>
          <ToggleGroup
            label={p("page")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.page}
            onChange={(page: Setup["page"]) => onChange({ page })}
            options={PAGES.map((page) => ({ value: page, label: p(`pages.${page}`) }))}
          />
          {even && (
            <ToggleGroup
              label={p("limit")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={setup.limit}
              onChange={(limit: Setup["limit"]) => onChange({ limit })}
              options={LIMITS.map((limit) => ({ value: limit, label: p(`limits.${limit}`) }))}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PageView setup={setup} shown={shown} onGaze={(x, y) => onChange(gazeAt(x, y))} />
            <figcaption className="text-center text-caption text-muted">
              {p(even ? `caption_${setup.limit}` : "caption_grown")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PageControls setup={setup} onChange={onChange} />
          <Figures
            tiles={[
              { key: "read", label: p("read_tile"), value: shown.read, digits: 0 },
              ...(even
                ? [
                    { key: "letter", label: p("letter_tile"), value: shown.letter_arcmin, digits: 1, unit: "′" },
                    { key: "size", label: p("size_tile"), value: shown.size_deg, digits: 1, unit: "°" },
                    { key: "crowd", label: p("crowd_tile"), value: shown.crowd_deg, digits: 1, unit: "°" },
                  ]
                : []),
              { key: "thumb", label: p("thumb_tile"), value: shown.thumb_mm, digits: 0, unit: "mm" },
              { key: "share", label: p("share_tile"), value: shown.thumb_percent, digits: 1, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

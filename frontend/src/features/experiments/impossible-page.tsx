import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ImpossibleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/impossible";
import { ExhibitFrame } from "./exhibit-frame";
import { ImpossibleComputed, ImpossibleModel, ImpossibleTrick } from "./impossible-sections";
import { AsideView, EyeView } from "./impossible-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DISTANCE_M,
  ON_LINE_DEG,
  THICK_CM,
  TILT_MOST_DEG,
  TURN_MOST_DEG,
  figures,
  type ImpossibleFigures,
  type View,
} from "./simulate/impossible";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Once round the beams takes so long, s. */
const ROUND_S = 20;
/** The preview stands at the spot for so long, then goes once round, s. */
const PREVIEW = { stand: 2, round: 14 } as const;
/** From this much on, the status says that the near end looks thicker. */
const THICKER_TOLD = 0.05;

type SetView = (change: Partial<View>) => void;
type Translate = (key: string, values?: Record<string, string>) => string;

/** An angle brought back into −180° to 180°. */
const wrapped = (deg: number) => ((((deg + TURN_MOST_DEG) % 360) + 360) % 360) - TURN_MOST_DEG;

/** Where the preview's eye stands: at the spot for a while, then once round, starting and stopping softly. */
function previewTurn(seconds: number): number {
  const s = Math.max(0, (seconds % (PREVIEW.stand + PREVIEW.round)) - PREVIEW.stand) / PREVIEW.round;
  return wrapped(360 * s * s * (3 - 2 * s));
}

/** What the picture shows: closed from the spot, in line from behind, almost closed, or open. */
function statusOf(t: Translate, locale: string, view: View, f: ImpossibleFigures): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.impossible.play.status.${key}`, values);
  const gap = formatNumber(100 * f.gap_m, f.gap_m < 0.1 ? 1 : 0, locale);
  const thicker =
    f.thicker > THICKER_TOLD ? ` ${s("thicker", { percent: formatNumber(100 * f.thicker, 0, locale) })}` : "";
  if (f.off_deg < ON_LINE_DEG) return `${s("closed")}${thicker}`;
  if (f.off_deg > 180 - ON_LINE_DEG) return s("behind");
  return s(100 * f.gap_m < view.thick_cm ? "almost" : "open", { gap });
}

/**
 * The triangle that cannot be (`experiments.impossible`): three beams at right angles
 * whose two loose ends line up for an eye on one line, turned by the reader, from the
 * browser port (`simulate/impossible.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults. Nothing is held back: the page opens on the
 * closed picture, and any turn shows how it is made.
 */
export function ImpossiblePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setChosen] = useState<View | null>(null);
  const start = defaults.data?.impossible as ImpossibleRequest | undefined;
  const view = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="impossible"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.impossible.at.beams")}</p>
          <p>{t("experiments.impossible.at.look")}</p>
          <p>{t("experiments.impossible.at.found")}</p>
        </>
      }
      whatHappens={<ImpossibleModel />}
      computed={<ImpossibleComputed />}
      sweetSpot={view ? <ImpossibleTrick view={view} /> : null}
    >
      {defaults.isPending || !view ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ImpossiblePlay view={view} onView={(change) => setChosen({ ...view, ...change })} />
      )}
    </ExhibitFrame>
  );
}

/** The triangle seen from the spot, then the eye once round it, for the overview. */
export function ImpossiblePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.impossible as ImpossibleRequest | undefined;
  return start ? <ImpossiblePlay view={start} preview paused={paused} /> : <PreviewPending />;
}

/** The eye's place and the beams' thickness; the status and the figures. */
function ImpossibleControls({ view, onView }: { view: View; onView: SetView }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.impossible.play.${key}`);
  const f = useMemo(() => figures(view), [view]);
  const slider = (
    key: keyof View,
    unit: string,
    [min, max]: readonly [number, number],
    step: number,
    mark?: number,
  ) => (
    <SliderField
      label={p(key)}
      unit={unit}
      value={view[key]}
      min={min}
      max={max}
      step={step}
      digits={step < 1 ? 1 : 0}
      marks={mark === undefined ? undefined : [mark]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onView({ [key]: Math.min(max, Math.max(min, v)) })}
    />
  );
  return (
    <>
      {slider("turn_deg", "°", [-TURN_MOST_DEG, TURN_MOST_DEG], 0.5, 0)}
      {slider("tilt_deg", "°", [-TILT_MOST_DEG, TILT_MOST_DEG], 0.5, 0)}
      {slider("distance_m", "m", DISTANCE_M, 1)}
      {slider("thick_cm", "cm", THICK_CM, 1)}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, locale, view, f)}
      </p>
      <Figures
        tiles={[
          { key: "gap", label: p("gap"), value: 100 * f.gap_m, digits: 1, unit: "cm" },
          { key: "apart", label: p("apart"), value: 100 * f.apart_m, digits: 0, unit: "cm" },
          { key: "off", label: p("off"), value: f.off_deg, digits: 1, unit: "°" },
          { key: "corner", label: p("corner"), value: f.corner_deg, digits: 1, unit: "°", note: p("corner_note") },
          { key: "thicker", label: p("thicker"), value: 100 * f.thicker, digits: 1, unit: "%" },
          { key: "room", label: p("room"), value: f.room_m, digits: 2, unit: "m", note: p("room_note") },
        ]}
      />
    </>
  );
}

function ImpossiblePlay({
  view,
  onView,
  preview = false,
  paused = false,
}: { view: View; onView?: SetView } & PreviewMode) {
  const { t } = useTranslation();
  // At rest as the page opens, at the one spot; the reader sets the eye walking.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => {
    if (preview) setTime((s) => s + dt);
    else onView?.({ turn_deg: wrapped(view.turn_deg + (360 * dt) / ROUND_S) });
  });
  /** The reader's own hand on the view stops the walk. */
  const place: SetView = (change) => {
    setRunning(false);
    onView?.(change);
  };

  // A check case's "Set it up": the eye and the beams it asks for.
  useCheckSetting("impossible", (setting) => {
    if (preview) return false;
    const n = (key: keyof View) => settingNumber(setting, key, view[key]);
    place({ turn_deg: n("turn_deg"), tilt_deg: n("tilt_deg"), thick_cm: n("thick_cm"), distance_m: n("distance_m") });
    return true;
  });
  if (preview || !onView) return <EyeView view={{ ...view, turn_deg: previewTurn(time) }} />;

  const p = (key: string) => t(`experiments.impossible.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={view.turn_deg === 0 && view.tilt_deg === 0}
            onClick={() => place({ turn_deg: 0, tilt_deg: 0 })}
          >
            {p("spot")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
            <figure className="space-y-1">
              <EyeView view={view} onTurn={(turn_deg, tilt_deg) => place({ turn_deg, tilt_deg })} />
              <figcaption className="text-center text-caption text-muted">{p("caption_eye")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <AsideView view={view} />
              <figcaption className="text-center text-caption text-muted">{p("caption_aside")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <ImpossibleControls view={view} onView={place} />
        </div>
      </div>
    </WidgetCard>
  );
}

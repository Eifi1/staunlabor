import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DoorviewerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/doorviewer";
import { DoorviewerComputed, DoorviewerModel, DoorviewerTrick } from "./doorviewer-sections";
import { EyeView, RaysView } from "./doorviewer-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ASIDE_M,
  AWAY_M,
  EYE_MM,
  figures,
  type BuildKind,
  type DoorviewerFigures,
  type Look,
  type Side,
} from "./simulate/doorviewer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The buttons' two places for the eye, mm from the glass. */
const CLOSE_MM = 15;
const BACK_MM = 100;
/** The preview's visitor: from the door's middle this far aside and back, m, in so many seconds. */
const PREVIEW = { aside: 1.5, loop: 8 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What a check case asks for, over the reader's setting. */
function lookFrom(current: Look, setting: CheckSetting): Look {
  const { build, side } = setting;
  return {
    build: build === "wide" || build === "slim" || build === "hole" ? build : current.build,
    side: side === "inside" || side === "outside" ? side : current.side,
    eye_mm: settingNumber(setting, "eye_mm", current.eye_mm),
    aside_m: settingNumber(setting, "aside_m", current.aside_m),
    away_m: settingNumber(setting, "away_m", current.away_m),
  };
}

/**
 * The spy hole in the door (`experiments.doorviewer`): the hallway through a door viewer or a bare hole, the room
 * through it from the outside, and the lines of sight through its lenses, from the browser port
 * (`simulate/doorviewer.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DoorviewerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.doorviewer as DoorviewerRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="doorviewer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.doorviewer.at.door")}</p>
          <p>{t("experiments.doorviewer.at.page")}</p>
        </>
      }
      whatHappens={<DoorviewerModel />}
      computed={<DoorviewerComputed />}
      sweetSpot={<DoorviewerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DoorviewerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The visitor stepping aside and back before the spy hole, for the overview. */
export function DoorviewerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.doorviewer as DoorviewerRequest | undefined;
  return start ? <DoorviewerPassing start={start} preview paused={paused} /> : <PreviewPending />;
}

function DoorviewerPassing({ start, preview, paused }: { start: DoorviewerRequest } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const way = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.loop)) / 2;
  const look = { ...start, aside_m: clamp(PREVIEW.aside * way, ASIDE_M) };
  return <EyeView look={look} shown={figures(look)} />;
}

/** What the reader is told: how much is seen, and whether the visitor is in it. */
function useStatus(look: Look, shown: DoorviewerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.doorviewer.play.status.${key}`, values);
  if (shown.field_deg === null) {
    const patch = formatNumber(100 * (shown.patch_m ?? 0), 0, locale);
    return s(look.build === "hole" ? "out_hole" : "out_lens", { patch });
  }
  const values = {
    field: formatNumber(shown.field_deg, 0, locale),
    half: formatNumber(shown.field_deg / 2, 1, locale),
    angle: formatNumber(shown.visitor_deg, 1, locale),
  };
  return s(shown.visitor_at_deg === null ? "missed" : "seen", values);
}

/** What sits in the door, and which side the eye is on. */
function DoorviewerChoices({ look, onChange }: { look: Look; onChange: (next: Look) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.doorviewer.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("build")}
        labelPlacement="above"
        size="sm"
        value={look.build}
        onChange={(build: BuildKind) => onChange({ ...look, build })}
        options={[
          { value: "wide", label: p("wide") },
          { value: "slim", label: p("slim") },
          { value: "hole", label: p("hole") },
        ]}
      />
      <ToggleGroup
        label={p("side")}
        labelPlacement="above"
        size="sm"
        value={look.side}
        onChange={(side: Side) => onChange({ ...look, side })}
        options={[
          { value: "inside", label: p("inside") },
          { value: "outside", label: p("outside") },
        ]}
      />
    </div>
  );
}

function DoorviewerSliders({ look, onChange }: { look: Look; onChange: (next: Look) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.doorviewer.play.${key}`);
  const outside = look.side === "outside";
  return (
    <>
      <SliderField
        label={p("eye")}
        unit="mm"
        value={look.eye_mm}
        min={EYE_MM[0]}
        max={EYE_MM[1]}
        step={1}
        digits={0}
        hint={p("eye_hint")}
        onChange={(v) => onChange({ ...look, eye_mm: clamp(v, EYE_MM) })}
      />
      <SliderField
        label={p("aside")}
        unit="m"
        value={look.aside_m}
        min={ASIDE_M[0]}
        max={ASIDE_M[1]}
        step={0.05}
        digits={2}
        disabled={outside}
        hint={p("aside_hint")}
        onChange={(v) => onChange({ ...look, aside_m: clamp(v, ASIDE_M) })}
      />
      <SliderField
        label={p("away")}
        unit="m"
        value={look.away_m}
        min={AWAY_M[0]}
        max={AWAY_M[1]}
        step={0.05}
        digits={2}
        disabled={outside}
        hint={p("away_hint")}
        onChange={(v) => onChange({ ...look, away_m: clamp(v, AWAY_M) })}
      />
    </>
  );
}

function DoorviewerTiles({ look, shown }: { look: Look; shown: DoorviewerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.doorviewer.play.${key}`);
  const picture = { key: "picture", label: p("picture_tile"), value: shown.picture_deg, digits: 1, unit: "°" };
  if (look.side === "outside")
    return (
      <Figures
        tiles={[
          { key: "patch", label: p("patch_tile"), value: 100 * (shown.patch_m ?? 0), digits: 0, unit: "cm" },
          picture,
          { key: "larger", label: p("larger_tile"), value: shown.shrink, digits: 1, unit: "×" },
          {
            key: "focus",
            label: p("focus_tile"),
            value: 100 * shown.focus_m,
            digits: 0,
            unit: "cm",
            note: p("focus_outside"),
          },
        ]}
      />
    );
  return (
    <Figures
      tiles={[
        { key: "field", label: p("field_tile"), value: shown.field_deg, digits: 0, unit: "°" },
        picture,
        { key: "shrink", label: p("shrink_tile"), value: shown.shrink, digits: 1, unit: "×", note: p("shrink_note") },
        { key: "visitor", label: p("visitor_tile"), value: shown.visitor_deg, digits: 1, unit: "°" },
        { key: "at", label: p("at_tile"), value: shown.visitor_at_deg, digits: 1, unit: "°" },
        { key: "focus", label: p("focus_tile"), value: shown.focus_m, digits: 1, unit: "m", note: p("focus_inside") },
      ]}
    />
  );
}

function DoorviewerPlay({ start }: { start: DoorviewerRequest }) {
  const { t } = useTranslation();
  const [look, setLook] = useState<Look>(start);
  const shown = figures(look);
  const status = useStatus(look, shown);

  // A check case's "Set it up": the viewer, the eye's side and distance, the visitor's place.
  useCheckSetting("doorviewer", (setting) => {
    setLook(lookFrom(look, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.doorviewer.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => setLook({ ...look, eye_mm: CLOSE_MM })}>
            {p("close")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setLook({ ...look, eye_mm: BACK_MM })}>
            {p("back")}
          </Button>
          <IconAction icon={RotateCcw} label={p("again")} variant="secondary" onClick={() => setLook(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <DoorviewerChoices look={look} onChange={setLook} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <EyeView look={look} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {p(look.side === "inside" ? "caption_inside" : "caption_outside")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <RaysView look={look} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("rays_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DoorviewerSliders look={look} onChange={setLook} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DoorviewerTiles look={look} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

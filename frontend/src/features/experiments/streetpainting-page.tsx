import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Crosshair } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StreetpaintingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/streetpainting";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ASIDE_M,
  BACK_M,
  BLOCK_M,
  EYE_M,
  figures,
  NEAR_M,
  PIT_M,
  VIEWER_M,
  type Kind,
  type Painting,
  type StreetpaintingFigures,
} from "./simulate/streetpainting";
import { SIDE } from "./stage";
import { StreetpaintingComputed, StreetpaintingModel, StreetpaintingTrick } from "./streetpainting-sections";
import { CutView, EyeView, PlanView } from "./streetpainting-views";
import { useExperimentsDefaults } from "./use-experiments";

type Shown = "painted" | "real";

/** The walk to and fro: how fast, m/s, and how far to either side, m. */
const WALK = { speed: 0.4, reach: 1.5 } as const;
/** Below these the page's figures read naught, and the status calls the picture the painter's own. */
const UPRIGHT_DEG = 0.05;
const SAME_M = 0.005;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** The place a check case asks for, over the reader's. */
function paintingFrom(current: Painting, setting: CheckSetting): Painting {
  const n = (key: keyof Omit<Painting, "kind">) => settingNumber(setting, key, current[key]);
  return {
    kind: setting.kind === "block" ? "block" : "pit",
    size_m: n("size_m"),
    near_m: n("near_m"),
    eye_m: n("eye_m"),
    aside_m: n("aside_m"),
    back_m: n("back_m"),
    viewer_m: n("viewer_m"),
  };
}

/**
 * The hole in the pavement (`experiments.streetpainting`): a pit or a block painted flat for one eye, seen by an eye that
 * walks away from there, from the browser port (`simulate/streetpainting.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function StreetpaintingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.streetpainting as StreetpaintingRequest | undefined) ?? null;
  const [chosen, setPainting] = useState<Painting | null>(null);
  const painting = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="streetpainting"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.streetpainting.at.street")}</p>
          <p>{t("experiments.streetpainting.at.you")}</p>
        </>
      }
      whatHappens={<StreetpaintingModel />}
      computed={<StreetpaintingComputed />}
      sweetSpot={<StreetpaintingTrick />}
    >
      {defaults.isPending || !painting ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StreetpaintingPlay painting={painting} onPainting={setPainting} />
      )}
    </ExhibitFrame>
  );
}

/** The page's painting, walked past to and fro, for the overview. */
export function StreetpaintingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.streetpainting as StreetpaintingRequest | undefined;
  const [walked, setWalked] = useState<Painting | null>(null);
  return start ? (
    <StreetpaintingPlay painting={walked ?? start} onPainting={setWalked} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What is painted, and whether the painting or the true thing is there. */
function StreetpaintingChoices({
  painting,
  onChange,
  shown,
  onShown,
}: {
  painting: Painting;
  onChange: (next: Partial<Painting>) => void;
  shown: Shown;
  onShown: (next: Shown) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.streetpainting.play.${key}`);
  /** A block is at most a metre high: under every eye. */
  const choose = (kind: Kind) => onChange({ kind, size_m: clamp(painting.size_m, kind === "pit" ? PIT_M : BLOCK_M) });
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={painting.kind}
        onChange={choose}
        options={(["pit", "block"] as const).map((value) => ({ value, label: p(value) }))}
      />
      <ToggleGroup
        label={p("shown")}
        labelPlacement="above"
        size="sm"
        value={shown}
        onChange={onShown}
        options={(["painted", "real"] as const).map((value) => ({ value, label: p(value) }))}
      />
    </div>
  );
}

/** The thing and the painter's eye, then the onlooker's place. */
function StreetpaintingControls({
  painting,
  onChange,
}: {
  painting: Painting;
  onChange: (next: Partial<Painting>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.streetpainting.play.${key}`);
  const slider = (
    key: keyof Omit<Painting, "kind">,
    range: readonly [number, number],
    step: number,
    name: string = key,
  ) => (
    <SliderField
      label={p(name)}
      unit="m"
      value={painting[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={2}
      hint={p(`${name}_hint`)}
      onChange={(v) => {
        const value = clamp(v, range);
        // Who stands in the painter's place grows with the painter.
        const along = key === "eye_m" && painting.viewer_m === painting.eye_m;
        const next: Partial<Omit<Painting, "kind">> = along ? { eye_m: value, viewer_m: value } : { [key]: value };
        onChange(next);
      }}
    />
  );
  const pit = painting.kind === "pit";
  return (
    <>
      {slider("aside_m", ASIDE_M, 0.05)}
      {slider("back_m", BACK_M, 0.05)}
      {slider("viewer_m", VIEWER_M, 0.05)}
      {pit ? slider("size_m", PIT_M, 0.05, "depth") : slider("size_m", BLOCK_M, 0.05, "height")}
      {slider("near_m", NEAR_M, 0.05)}
      {slider("eye_m", EYE_M, 0.05)}
    </>
  );
}

/** What the painting is from here in words, and its measures. */
function StreetpaintingReadout({ painting, shown }: { painting: Painting; shown: StreetpaintingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.streetpainting.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const same = Math.abs(shown.read_size_m - painting.size_m) < SAME_M;
  const state = shown.lean_deg >= UPRIGHT_DEG ? "leans" : same ? "same" : "upright";
  const values: Record<string, string> = {
    size: n(shown.read_size_m, 2),
    built: n(painting.size_m, 2),
    lean: n(shown.lean_deg, 1),
  };
  // Without its floor the painting fixes no depth: only the bands the walls are painted in do.
  const hidden = painting.kind === "pit" && shown.far_width_m === null;
  const measures = [
    { key: "lean", label: p("lean"), value: shown.lean_deg, digits: 1, unit: "°" },
    { key: "read", label: p(`read_${painting.kind}`), value: shown.read_size_m, digits: 2, unit: "m" },
    { key: "length", label: p("length"), value: shown.length_m, digits: 2, unit: "m" },
    { key: "far", label: p(`far_${painting.kind}`), value: shown.far_width_m, digits: 2, unit: "m" },
    { key: "front", label: p("front"), value: shown.front_m, digits: 2, unit: "m" },
    { key: "limit", label: p("limit"), value: shown.floor_limit_m, digits: 2, unit: "m" },
  ];
  return (
    <>
      <StatusLine>
        {p(`status.${painting.kind}_${state}`, values)}
        {hidden && ` ${p("status.floor_hidden")}`}
      </StatusLine>
      <Figures tiles={measures.filter((tile) => tile.value !== null)} />
    </>
  );
}

function StreetpaintingPlay({
  painting,
  onPainting,
  preview = false,
  paused = false,
}: { painting: Painting; onPainting: (next: Painting) => void } & PreviewMode) {
  const { t } = useTranslation();
  // The page waits at the painter's spot, where the pit is a pit; Run walks.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [way, setWay] = useState<1 | -1>(1);
  const [shown, setShown] = useState<Shown>("painted");
  const measures = useMemo(() => figures(painting), [painting]);

  useFrameLoop(running, (dt) => {
    const next = painting.aside_m + way * WALK.speed * dt;
    if (next * way >= WALK.reach) setWay(way === 1 ? -1 : 1);
    onPainting({ ...painting, aside_m: clamp(next, ASIDE_M) });
  });

  // A check case's "Set it up": its painting, seen from its place.
  useCheckSetting("streetpainting", (setting) => {
    if (preview) return false;
    onPainting(paintingFrom(painting, setting));
    setShown("painted");
    setRunning(false);
    return true;
  });

  const scene = <EyeView p={painting} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.streetpainting.play.${key}`);
  const change = (next: Partial<Painting>) => onPainting({ ...painting, ...next });
  /** Back to where it was painted for; the walk ends there. */
  const toSpot = () => {
    setRunning(false);
    change({ aside_m: 0, back_m: 0, viewer_m: painting.eye_m });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={painting.aside_m !== 0} />
          <IconAction icon={Crosshair} variant="secondary" label={p("spot")} onClick={toSpot} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <StreetpaintingChoices painting={painting} onChange={change} shown={shown} onShown={setShown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="space-y-1">
              <PlanView p={painting} />
              <figcaption className="text-center text-caption text-muted">{p("plan_caption")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <CutView p={painting} />
              <figcaption className="text-center text-caption text-muted">{p("cut_caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <StreetpaintingReadout painting={painting} shown={measures} />
          <StreetpaintingControls painting={painting} onChange={change} />
        </div>
      </div>
    </WidgetCard>
  );
}

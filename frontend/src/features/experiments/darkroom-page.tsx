import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DarkroomRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/darkroom";
import { DarkroomComputed, DarkroomModel, DarkroomTrick } from "./darkroom-sections";
import { CurveChart, FilmView, type Stage } from "./darkroom-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  GRAIN_UM,
  LIGHT_UM2,
  MOST_SEED,
  THRESHOLD,
  type DarkroomFigures,
  type Film,
} from "./simulate/darkroom";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the developer takes on the screen, in seconds. */
const DEVELOP_S = 2;
/** Below this share of ready grains, even in the moon, the film holds next to no picture. */
const FAINT = 0.01;
/** The preview's round in seconds: the film as exposed, the negative developed, the print developed, once more. */
const PREVIEW = { latent: 1, negative: 5, round: 9 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The film a check case asks for, over the reader's. */
function filmFrom(current: Film, setting: CheckSetting): Film {
  return {
    ...current,
    grain_um: settingNumber(setting, "grain_um", current.grain_um),
    threshold: Math.round(settingNumber(setting, "threshold", current.threshold)),
    light_um2: settingNumber(setting, "light_um2", current.light_um2),
  };
}

/** Where the preview is, `clock` seconds in. */
function previewAt(clock: number): { stage: Stage; developed: number } {
  const at = clock % PREVIEW.round;
  if (at < PREVIEW.latent) return { stage: "latent", developed: 0 };
  if (at < PREVIEW.negative) return { stage: "negative", developed: Math.min(1, (at - PREVIEW.latent) / DEVELOP_S) };
  return { stage: "print", developed: Math.min(1, (at - PREVIEW.negative) / DEVELOP_S) };
}

/**
 * Four atoms of silver (`experiments.darkroom`): a tiny piece of film whose picture cannot be seen, a magnifier that
 * finds the few silver atoms in its grains, the developer that turns those grains black, and the print, from the browser
 * port (`simulate/darkroom.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DarkroomPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.darkroom as DarkroomRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="darkroom"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.darkroom.at.film")}</p>
          <p>{t("experiments.darkroom.at.lens")}</p>
        </>
      }
      whatHappens={<DarkroomModel />}
      computed={<DarkroomComputed />}
      sweetSpot={<DarkroomTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DarkroomPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The unseen picture, the negative and the print, one after the other, for the overview. */
export function DarkroomPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.darkroom as DarkroomRequest | undefined;
  return start ? <DarkroomPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what is in the film, on the negative or on the print, in the moon and on the wall. */
function Status({ film, stage, shown }: { film: Film; stage: Stage; shown: DarkroomFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 1, locale);
  const [moon, wall] = stage === "print" ? [shown.moon_print, shown.wall_print] : [shown.moon, shown.wall];
  const told = stage === "latent" && shown.moon < FAINT ? "faint" : stage;
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.darkroom.play.status.${told}`, {
        atoms: n(shown.atoms),
        needed: String(film.threshold),
        moon: n(100 * moon),
        wall: n(100 * wall),
      })}
    </p>
  );
}

/** The light, the grains and the atoms they need, what is seen and the figures, in the column beside the views. */
function DarkroomControls({
  film,
  onFilm,
  stage,
  shown,
}: {
  film: Film;
  onFilm: (next: Partial<Film>) => void;
  stage: Stage;
  shown: DarkroomFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.darkroom.play.${key}`);
  return (
    <>
      <SliderField
        label={p("light")}
        unit="1/µm²"
        value={film.light_um2}
        min={LIGHT_UM2[0]}
        max={LIGHT_UM2[1]}
        step={0.1}
        digits={1}
        log
        marks={[8]}
        hint={p("light_hint")}
        onChange={(v) => onFilm({ light_um2: clamp(v, LIGHT_UM2) })}
      />
      <SliderField
        label={p("grain")}
        unit="µm"
        value={film.grain_um}
        min={GRAIN_UM[0]}
        max={GRAIN_UM[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("grain_hint")}
        onChange={(v) => onFilm({ grain_um: clamp(v, GRAIN_UM) })}
      />
      <SliderField
        label={p("threshold")}
        unit=""
        value={film.threshold}
        min={THRESHOLD[0]}
        max={THRESHOLD[1]}
        step={1}
        digits={0}
        marks={[4]}
        hint={p("threshold_hint")}
        onChange={(v) => onFilm({ threshold: Math.round(clamp(v, THRESHOLD)) })}
      />
      <Status film={film} stage={stage} shown={shown} />
      <Figures
        tiles={[
          { key: "atoms", label: p("atoms"), value: shown.atoms, digits: 1, note: p("in_moon") },
          { key: "moon", label: p("moon"), value: 100 * shown.moon, digits: 1, unit: "%", note: p("on_film") },
          { key: "wall", label: p("wall"), value: 100 * shown.wall, digits: 1, unit: "%", note: p("on_film") },
          { key: "half", label: p("half"), value: shown.half_um2, digits: 2, unit: "1/µm²" },
          { key: "gain", label: p("gain"), value: shown.gain / 1e9, digits: 1, unit: p("billion") },
          { key: "ions", label: p("ions"), value: shown.ions / 1e9, digits: 1, unit: p("billion") },
          { key: "contrast", label: p("contrast"), value: shown.contrast, digits: 2, note: p("contrast_note") },
          { key: "stray", label: p("stray"), value: 1e6 * shown.stray, digits: 0, note: p("stray_note") },
        ]}
      />
    </>
  );
}

function DarkroomPlay({ start, preview = false, paused = false }: { start: Film } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [film, setFilm] = useState<Film>(start);
  const [stage, setStage] = useState<Stage>("latent");
  const [developed, setDeveloped] = useState(1);
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(film), [film]);

  useFrameLoop(preview ? running : developed < 1, (dt) => {
    if (preview) setClock((c) => (c + dt) % PREVIEW.round);
    else setDeveloped((d) => Math.min(1, d + dt / DEVELOP_S));
  });

  const change = (next: Partial<Film>) => setFilm((was) => ({ ...was, ...next }));
  const see = (next: Stage) => {
    setStage(next);
    setDeveloped(1);
  };
  /** Into the developer: the grains turn black one by one, at once for a reader who asked for reduced motion. */
  const develop = () => {
    setStage("negative");
    setDeveloped(startsRunning() ? 0 : 1);
  };

  // A check case's "Set it up": its film, seen as a negative, where its share of black grains shows.
  useCheckSetting("darkroom", (setting) => {
    if (preview) return false;
    setFilm((was) => filmFrom(was, setting));
    see("negative");
    return true;
  });

  if (preview) return <FilmView film={film} {...previewAt(clock)} />;

  const p = (key: string) => t(`experiments.darkroom.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={stage !== "latent"} onClick={develop}>
            {p("develop")}
          </Button>
          <IconAction
            icon={Dices}
            variant="secondary"
            label={p("fresh")}
            onClick={() => {
              change({ seed: (film.seed % MOST_SEED) + 1 });
              see("latent");
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("stage")}
            labelPlacement="above"
            size="sm"
            value={stage}
            onChange={see}
            options={[
              { value: "latent", label: p("latent") },
              { value: "negative", label: p("negative") },
              { value: "print", label: p("print") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <FilmView film={film} stage={stage} developed={developed} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CurveChart film={film} shown={shown} page={start} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.darkroom.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DarkroomControls film={film} onFilm={change} stage={stage} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HologramRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hologram";
import { ExhibitFrame } from "./exhibit-frame";
import { HologramComputed, HologramModel, HologramTrick } from "./hologram-sections";
import { EyeView, SceneView, StripesView } from "./hologram-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  AWAY_FROM_MM,
  AWAY_TO_MM,
  BEAM_TO_DEG,
  CARD_MM,
  EYE_MM,
  figures,
  FILM_MM,
  LASER_NM,
  LIGHTS,
  NM_FROM,
  NM_TO,
  PIECE_FROM_MM,
  type HologramFigures,
  type Light,
  type Setup,
} from "./simulate/hologram";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The wandering eye: this far to either side, mm, and this fast, radians a second. */
const SWAY = { far: 110, pace: 0.7 } as const;

const clamp = (v: number, from: number, to: number) => Math.min(to, Math.max(from, v));
/** The piece's middle, held so that the piece stays on the film. */
const onFilm = (middle: number, piece: number) => {
  const room = (FILM_MM - piece) / 2;
  return clamp(middle, -room, room);
};

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup, fallback: number) => settingNumber(setting, key, fallback);
  const piece_mm = n("piece_mm", current.piece_mm);
  return {
    eye_mm: n("eye_mm", current.eye_mm),
    away_mm: n("away_mm", current.away_mm),
    piece_mm,
    middle_mm: onFilm(n("middle_mm", current.middle_mm), piece_mm),
    beam_deg: n("beam_deg", current.beam_deg),
    light: LIGHTS.find((light) => light === setting.light) ?? current.light,
    nm: n("nm", current.nm),
  };
}

/** The piece broken in the middle; the half through which the card is seen is kept. */
function broken(setup: Setup, cardAt: number): Setup {
  const piece_mm = Math.max(PIECE_FROM_MM, setup.piece_mm / 2);
  const side = cardAt < setup.middle_mm ? -1 : 1;
  const middle = setup.middle_mm + (side * (setup.piece_mm - piece_mm)) / 2;
  return { ...setup, piece_mm, middle_mm: onFilm(middle, piece_mm) };
}

/**
 * The picture one can look round (`experiments.hologram`): a film with nothing on it but stripes, a card
 * and a ball that seem to stand behind it, and an eye that moves past the card to see the ball; the film
 * can be broken, the beam tilted, the light changed. From the browser port (`simulate/hologram.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HologramPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hologram as HologramRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="hologram"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hologram.at.film")}</p>
          <p>{t("experiments.hologram.at.play")}</p>
          <p>{t("experiments.hologram.at.history")}</p>
        </>
      }
      whatHappens={<HologramModel />}
      computed={<HologramComputed />}
      sweetSpot={<HologramTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HologramPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** What the wandering eye sees through the whole film, for the overview: the ball in and out behind the card. */
export function HologramPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [phase, setPhase] = useState(0);
  useFrameLoop(running, (dt) => setPhase((s) => s + SWAY.pace * dt));
  const start = defaults.data?.hologram as HologramRequest | undefined;
  if (!start) return <PreviewPending />;
  const setup = { ...start, eye_mm: SWAY.far * Math.sin(phase) };
  return <SceneView setup={setup} shown={figures(setup)} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the eye sees of the card and the ball in the light of a laser. */
function sightOf(s: Say, shown: HologramFigures, percent: string): string {
  const { card, ball } = shown;
  if (card.share === 0 && ball.share === 0) return s("none");
  if (ball.hidden === 1) return s("hidden");
  if (ball.share === 1) return s("free");
  return ball.share > 0 ? s("partly", { n: percent }) : s("ball_out");
}

/** What light of another colour does to the picture, as far as its figures show it: a nanometre beside the
 *  recording's they still round to the recording's own. */
function colourOf(s: Say, shown: HologramFigures, n: (v: number, digits: number) => string): string[] {
  const deg = n(Math.abs(shown.turned_deg), 1);
  const deep = n(shown.card.deep_mm, 0);
  const turned = deg !== n(0, 1);
  if (deep !== n(CARD_MM, 0)) return [turned ? s("colour", { deg, deep }) : s("colour_deep", { deep })];
  return turned ? [s("colour_turned", { deg })] : [];
}

/** The status under the light: what is seen, and what the light or the beam does to it. */
function statusOf(s: Say, setup: Setup, shown: HologramFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (setup.light === "off") return s("off");
  const glare = shown.glare ? [s("glare")] : [];
  if (setup.light === "white") {
    const wide = shown.card.right_mm - shown.card.left_mm;
    const key = shown.smear_mm > wide ? "white" : "white_little";
    return [s(key, { smear: n(shown.smear_mm, 1), wide: n(wide, 1) }), ...glare].join(" ");
  }
  return [sightOf(s, shown, n(100 * shown.ball.share, 0)), ...colourOf(s, shown, n), ...glare].join(" ");
}

interface ControlsProps {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: HologramFigures;
}

/** The figures under the sliders. What only one light has is a dash in the others. */
function HologramTiles({ setup, shown }: Omit<ControlsProps, "onSetup">) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hologram.play.${key}`);
  const single = setup.light === "laser";
  return (
    <Figures
      tiles={[
        { key: "ball", label: p("ball_seen"), value: single ? 100 * shown.ball.share : null, digits: 0, unit: "%" },
        { key: "deep", label: p("deep"), value: single ? shown.card.deep_mm : null, digits: 0, unit: "mm" },
        { key: "lines", label: p("lines"), value: shown.lines_mm, digits: 0, unit: "/mm", note: p("lines_note") },
        { key: "spacing", label: p("spacing"), value: shown.spacing_um, digits: 2, unit: "µm" },
        { key: "stripes", label: p("stripes"), value: shown.stripes, digits: 0 },
        { key: "detail", label: p("detail"), value: 1000 * shown.detail_mm, digits: 1, unit: "µm" },
        { key: "patch", label: p("patch"), value: shown.patch_mm, digits: 2, unit: "mm", note: p("patch_note") },
        {
          key: "twin",
          label: p("twin"),
          value: single ? shown.twin_deg : null,
          digits: 0,
          unit: "°",
          note: single && shown.twin_deg === null ? p("twin_none") : undefined,
        },
      ]}
    />
  );
}

/** The eye, the piece, the beam and the light's colour, and the figures. */
function HologramControls({ setup, onSetup, shown }: ControlsProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hologram.play.${key}`);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const room = (FILM_MM - setup.piece_mm) / 2;
  return (
    <>
      <SliderField
        label={p("eye")}
        unit="mm"
        value={setup.eye_mm}
        min={-EYE_MM}
        max={EYE_MM}
        step={1}
        digits={0}
        marks={[-60, 0, 60]}
        hint={p("eye_hint")}
        onChange={(v) => change({ eye_mm: clamp(v, -EYE_MM, EYE_MM) })}
      />
      <SliderField
        label={p("away")}
        unit="mm"
        value={setup.away_mm}
        min={AWAY_FROM_MM}
        max={AWAY_TO_MM}
        step={5}
        digits={0}
        onChange={(v) => change({ away_mm: clamp(v, AWAY_FROM_MM, AWAY_TO_MM) })}
      />
      <SliderField
        label={p("piece")}
        unit="mm"
        value={setup.piece_mm}
        min={PIECE_FROM_MM}
        max={FILM_MM}
        step={1}
        digits={0}
        hint={p("piece_hint")}
        onChange={(v) => {
          const piece_mm = clamp(v, PIECE_FROM_MM, FILM_MM);
          change({ piece_mm, middle_mm: onFilm(setup.middle_mm, piece_mm) });
        }}
      />
      <SliderField
        label={p("middle")}
        unit="mm"
        value={setup.middle_mm}
        min={-(FILM_MM - PIECE_FROM_MM) / 2}
        max={(FILM_MM - PIECE_FROM_MM) / 2}
        step={0.5}
        digits={1}
        disabled={room === 0}
        hint={p("middle_hint")}
        onChange={(v) => change({ middle_mm: onFilm(v, setup.piece_mm) })}
      />
      <SliderField
        label={p("beam")}
        unit="°"
        value={setup.beam_deg}
        min={0}
        max={BEAM_TO_DEG}
        step={1}
        digits={0}
        marks={[0, 45]}
        hint={p("beam_hint")}
        onChange={(v) => change({ beam_deg: clamp(v, 0, BEAM_TO_DEG) })}
      />
      <SliderField
        label={p("colour")}
        unit="nm"
        value={setup.nm}
        min={NM_FROM}
        max={NM_TO}
        step={1}
        digits={0}
        marks={[532, LASER_NM]}
        hint={p("colour_hint")}
        onChange={(v) => change({ light: "laser", nm: clamp(v, NM_FROM, NM_TO) })}
      />
      <HologramTiles setup={setup} shown={shown} />
    </>
  );
}

function HologramPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState(start);
  // The eye waits for the reader: moving it is the exhibit's own discovery.
  const { running, setRunning } = useRunning({ initially: false });
  const [phase, setPhase] = useState(0);
  const shown = figures(setup);

  useFrameLoop(running, (dt) => {
    const next = phase + SWAY.pace * dt;
    setPhase(next);
    setSetup({ ...setup, eye_mm: SWAY.far * Math.sin(next) });
  });

  /** The eye sets off from where it stands. */
  const wander = (on: boolean) => {
    if (on) setPhase(Math.asin(clamp(setup.eye_mm / SWAY.far, -1, 1)));
    setRunning(on);
  };
  /** A hand on a control: a moved eye stops wandering, anything else lets it go on. */
  const change = (next: Setup) => {
    if (next.eye_mm !== setup.eye_mm) setRunning(false);
    setSetup(next);
  };

  // A check case's "Set it up": its eye, piece, beam and light, the eye at rest.
  useCheckSetting("hologram", (setting) => {
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.hologram.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={wander} />
          <Button
            size="sm"
            disabled={setup.piece_mm <= PIECE_FROM_MM}
            onClick={() => change(broken(setup, shown.card.at_mm))}
          >
            {p("break")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.piece_mm === FILM_MM}
            onClick={() => change({ ...setup, piece_mm: FILM_MM, middle_mm: 0 })}
          >
            {p("whole")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<Light>
            label={p("light")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.light}
            onChange={(light) => change({ ...setup, light })}
            options={LIGHTS.map((light) => ({ value: light, label: p(`lamps.${light}`) }))}
          />
          <StatusLine className="min-h-10 text-sm font-medium text-primary">
            {statusOf((key, o) => p(`status.${key}`, o), setup, shown, locale)}
          </StatusLine>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EyeView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("eye_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <StripesView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("stripes_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HologramControls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GoldfoilRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/goldfoil";
import { ExhibitFrame } from "./exhibit-frame";
import { GoldfoilComputed, GoldfoilModel, GoldfoilTrick } from "./goldfoil-sections";
import { SceneView, ScreenView } from "./goldfoil-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BACK_DEG,
  burst,
  BURST,
  CHARGES,
  figures,
  LEAST_BALL_FM,
  LEAST_LEAF_UM,
  LEAST_MEV,
  MOST_BALL_FM,
  MOST_LEAF_UM,
  MOST_MEV,
  track,
  type Charge,
  type GoldfoilFigures,
  type Metal,
  type Shot,
} from "./simulate/goldfoil";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The aim's slider, fm: past it a shot leaves the scene. */
const AIM_FM = 100;
/** The aims of the thin lines, fm. */
const FAN = [-95, -75, -57, -42, -28, -16, -6, 6, 16, 28, 42, 57, 75, 95];
/** How long a shot takes across the scene, in seconds. */
const FLIGHT_S = 1.8;
/** The most bursts at one leaf: a million shots more would show nothing new. */
const MOST_BURSTS = 50;
/** The preview's aims, one after the other, and its time for each. */
const PREVIEW = { aims: [42, 8, -28, 57, -3, 20], each: 2.6 } as const;
/** Below this an angle reads as naught. */
const STRAIGHT_DEG = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** What the leaf did to the shots so far: how many, the angles of those turned, the bursts drawn. */
interface Tally {
  bursts: number;
  turned: readonly number[];
}

const NONE: Tally = { bursts: 0, turned: [] };

function startOf(start: GoldfoilRequest): Shot {
  const { element, energy_mev, aim_fm, charge, ball_fm, leaf_um } = start;
  return { element, energy_mev, aim_fm, charge, ball_fm, leaf_um };
}

/** The shot a check case asks for, over the reader's. */
function shotFrom(current: Shot, setting: CheckSetting): Shot {
  const n = (key: "energy_mev" | "aim_fm" | "ball_fm" | "leaf_um") => settingNumber(setting, key, current[key]);
  return {
    element: (setting.element as Metal | undefined) ?? current.element,
    charge: (setting.charge as Charge | undefined) ?? current.charge,
    energy_mev: n("energy_mev"),
    aim_fm: n("aim_fm"),
    ball_fm: n("ball_fm"),
    leaf_um: n("leaf_um"),
  };
}

/**
 * The shot that came back (`experiments.goldfoil`): alphas at one nucleus and at a whole leaf,
 * and the positive charge in the nucleus, in a ball or in the whole atom, from the browser
 * port (`simulate/goldfoil.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function GoldfoilPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.goldfoil as GoldfoilRequest | undefined) ?? null;
  const [chosen, setShot] = useState<Shot | null>(null);
  const shot = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="goldfoil"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.goldfoil.at.leaf")}</p>
          <p>{t("experiments.goldfoil.at.back")}</p>
          <p>{t("experiments.goldfoil.at.you")}</p>
        </>
      }
      whatHappens={<GoldfoilModel />}
      computed={<GoldfoilComputed />}
      sweetSpot={<GoldfoilTrick start={start ? startOf(start) : null} />}
    >
      {defaults.isPending || !shot || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GoldfoilPlay shot={shot} seed={start.seed} onShot={setShot} />
      )}
    </ExhibitFrame>
  );
}

/** One alpha after the other past a gold nucleus, for the overview. */
export function GoldfoilPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.goldfoil as GoldfoilRequest | undefined;
  return start ? <GoldfoilPlay shot={startOf(start)} seed={start.seed} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what becomes of the shot aimed, then what the leaf did. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shot: Shot,
  shown: GoldfoilFigures,
  tally: Tally,
  locale: string,
) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.goldfoil.play.status.${key}`, values);
  const aim = Math.abs(shot.aim_fm);
  const values = {
    aim: n(aim, Number.isInteger(aim) ? 0 : 1),
    angle: n(shown.angle_deg, 1),
    near: n(shown.nearest_fm, 0),
  };
  const kind = shown.angle_deg < STRAIGHT_DEG ? "straight" : shown.angle_deg > BACK_DEG ? "back" : "turned";
  const one = s(kind, values);
  if (tally.bursts === 0) return one;
  const back = tally.turned.filter((a) => Math.abs(a) >= BACK_DEG).length;
  const shots = n(tally.bursts * BURST);
  const leaf = tally.turned.length
    ? s("leaf", { shots, turned: n(tally.turned.length), back: n(back) })
    : s("leaf_none", { shots });
  return `${one} ${leaf}`;
}

/** The leaf's metal and where the charge sits, above the views. */
function GoldfoilChoices({ shot, onShot }: { shot: Shot; onShot: (next: Shot) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.goldfoil.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("charge")}
        labelPlacement="above"
        size="sm"
        value={shot.charge}
        onChange={(charge: Charge) => onShot({ ...shot, charge })}
        options={CHARGES.map((value) => ({ value, label: p(`charges.${value}`) }))}
      />
      <ToggleGroup
        label={p("metal")}
        labelPlacement="above"
        size="sm"
        value={shot.element}
        onChange={(element: Metal) => onShot({ ...shot, element })}
        options={(["gold", "silver", "copper"] as const).map((value) => ({ value, label: p(value) }))}
      />
    </div>
  );
}

/** The aim, the energy, the ball and the leaf, what is seen and the figures, in the column beside the views. */
function GoldfoilControls({
  shot,
  onShot,
  shown,
  tally,
}: {
  shot: Shot;
  onShot: (next: Shot) => void;
  shown: GoldfoilFigures;
  tally: Tally;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.goldfoil.play.${key}`);
  return (
    <>
      <SliderField
        label={p("aim")}
        unit="fm"
        value={shot.aim_fm}
        min={-AIM_FM}
        max={AIM_FM}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("aim_hint")}
        onChange={(v) => onShot({ ...shot, aim_fm: clamp(v, -AIM_FM, AIM_FM) })}
      />
      {shot.charge === "ball" && (
        <SliderField
          label={p("ball")}
          unit="fm"
          value={shot.ball_fm}
          min={LEAST_BALL_FM}
          max={MOST_BALL_FM}
          step={1}
          digits={0}
          hint={p("ball_hint")}
          onChange={(v) => onShot({ ...shot, ball_fm: clamp(v, LEAST_BALL_FM, MOST_BALL_FM) })}
        />
      )}
      <SliderField
        label={p("energy")}
        unit="MeV"
        value={shot.energy_mev}
        min={LEAST_MEV}
        max={MOST_MEV}
        step={0.1}
        digits={1}
        marks={[7.7]}
        hint={p("energy_hint")}
        onChange={(v) => onShot({ ...shot, energy_mev: clamp(v, LEAST_MEV, MOST_MEV) })}
      />
      <SliderField
        label={p("thickness")}
        unit="µm"
        value={shot.leaf_um}
        min={LEAST_LEAF_UM}
        max={MOST_LEAF_UM}
        step={0.01}
        digits={2}
        marks={[0.4]}
        hint={p("thickness_hint")}
        onChange={(v) => onShot({ ...shot, leaf_um: clamp(v, LEAST_LEAF_UM, MOST_LEAF_UM) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shot, shown, tally, locale)}
      </p>
      <Figures
        tiles={[
          { key: "angle", label: p("angle"), value: shown.angle_deg, digits: 1, unit: "°" },
          { key: "near", label: p("near"), value: shown.nearest_fm, digits: 1, unit: "fm" },
          { key: "radius", label: p("radius"), value: shown.radius_fm, digits: 1, unit: "fm" },
          { key: "largest", label: p("largest"), value: shown.largest_fm, digits: 1, unit: "fm" },
          { key: "most", label: p("most"), value: shown.most_deg, digits: shown.most_deg < 1 ? 3 : 0, unit: "°" },
          {
            key: "expected",
            label: p("expected"),
            // Three digits: the model's own precision is no better.
            value: shown.back_share > 0 ? Number((1 / shown.back_share).toPrecision(3)) : null,
            digits: 0,
            note: shown.back_share > 0 ? undefined : p("nobody"),
          },
        ]}
      />
    </>
  );
}

function GoldfoilPlay({
  shot,
  seed,
  onShot,
  preview = false,
  paused = false,
}: { shot: Shot; seed: number; onShot?: (next: Shot) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running } = useRunning({ preview, paused });
  /** Seconds since the shot was fired; at rest its path stands whole. */
  const [flight, setFlight] = useState<number | null>(null);
  const [clock, setClock] = useState(0);
  const [tally, setTally] = useState<Tally>(NONE);

  const turn = Math.floor(clock / PREVIEW.each) % PREVIEW.aims.length;
  const aim = preview ? PREVIEW.aims[turn] : shot.aim_fm;
  const { element, energy_mev, charge, ball_fm, leaf_um } = shot;
  const now = useMemo<Shot>(
    () => ({ element, energy_mev, charge, ball_fm, leaf_um, aim_fm: aim }),
    [element, energy_mev, charge, ball_fm, leaf_um, aim],
  );
  const shown = useMemo(() => figures(now), [now]);
  const path = useMemo(() => track(now), [now]);
  const fan = useMemo(
    () => FAN.map((aim_fm) => track({ element, energy_mev, charge, ball_fm, leaf_um, aim_fm })),
    [element, energy_mev, charge, ball_fm, leaf_um],
  );

  useFrameLoop(preview ? running : flight !== null, (dt) => {
    if (preview) setClock((c) => c + dt);
    else setFlight((f) => (f === null || f + dt >= FLIGHT_S ? null : f + dt));
  });

  /** A new aim keeps what the leaf did; anything else is another leaf or another atom. */
  const change = (next: Shot) => {
    setFlight(null);
    const kept = (Object.keys(next) as (keyof Shot)[]).every((key) => key === "aim_fm" || next[key] === shot[key]);
    if (!kept) setTally(NONE);
    onShot?.(next);
  };
  const fire = () => {
    if (startsRunning()) setFlight(0);
  };
  const atTheLeaf = () =>
    setTally(({ bursts, turned }) => ({
      bursts: bursts + 1,
      turned: [...turned, ...burst(shot, BURST, seed + bursts)],
    }));

  // A check case's "Set it up": its metal, energy, aim, ball and leaf.
  useCheckSetting("goldfoil", (setting) => {
    if (preview || !onShot) return false;
    change(shotFrom(shot, setting));
    return true;
  });

  const since = preview ? clock % PREVIEW.each : flight;
  const share = since === null ? 1 : Math.min(1, since / FLIGHT_S);
  const scene = <SceneView shot={now} radius={shown.radius_fm} track={path} fan={fan} share={share} />;
  if (preview || !onShot) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.goldfoil.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={fire}>
            {p("fire")}
          </Button>
          <Button variant="secondary" size="sm" disabled={tally.bursts >= MOST_BURSTS} onClick={atTheLeaf}>
            {p("burst", { shots: formatNumber(BURST, 0, locale) })}
          </Button>
          <RestartButton labels={{ restart: p("clear") }} onClick={() => setTally(NONE)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <GoldfoilChoices shot={shot} onShot={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ScreenView shots={tally.bursts * BURST} turned={tally.turned} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.goldfoil.ring.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GoldfoilControls shot={shot} onShot={change} shown={shown} tally={tally} />
        </div>
      </div>
    </WidgetCard>
  );
}

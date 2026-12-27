import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TitrationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/titration";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ACIDS,
  BEGUN,
  INDICATORS,
  figures,
  mostDrops,
  type Acid,
  type Flask,
  type Indicator,
  type TitrationFigures,
} from "./simulate/titration";
import { SIDE } from "./stage";
import { TitrationComputed, TitrationModel, TitrationTrick } from "./titration-sections";
import { SceneView } from "./titration-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.titration.play.status",
  widest: {
    waiting: { n: "000" },
  },
};

/** The slider's ends, mL; the strengths to choose from, mol/L, a tenth of the one before each. */
const ACID_ML = { lowest: 10, highest: 40 } as const;
const STRENGTHS = [0.1, 0.01, 0.001] as const;
/** The tap: so many drops a second, and one by one from so many before the dye turns, as at a real one. */
const FAST = 60;
const SLOW = 4;
const CAREFUL = 12;
/** «Just before»: so many drops short of the turning one. */
const SHORT = 2;
/** The preview begins here and ends so many drops after the turning one. */
const PREVIEW_FROM = 380;
const PREVIEW_PAST = 14;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const oneOf = <T extends string>(all: Readonly<Record<T, unknown>>, asked: unknown, current: T): T =>
  typeof asked === "string" && asked in all ? (asked as T) : current;

/** The flask a check case asks for, over the reader's. */
function flaskFrom(current: Flask, setting: CheckSetting): Flask {
  return {
    acid: oneOf<Acid>(ACIDS, setting.acid, current.acid),
    indicator: oneOf<Indicator>(INDICATORS, setting.indicator, current.indicator),
    strength_mol_l: settingNumber(setting, "strength_mol_l", current.strength_mol_l),
    flask_ml: settingNumber(setting, "flask_ml", current.flask_ml),
    drops: Math.round(settingNumber(setting, "drops", current.drops)),
  };
}

/**
 * The drop that turns it all (`experiments.titration`): lye dripped into an acid
 * with a dye in it, nothing to be seen for five hundred drops, and one more turns
 * the glass pink. From the browser port (`simulate/titration.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TitrationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.titration as TitrationRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="titration"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.titration.at.glass")}</p>
          <p>{t("experiments.titration.at.drip")}</p>
          <p>{t("experiments.titration.at.why")}</p>
        </>
      }
      whatHappens={<TitrationModel />}
      computed={<TitrationComputed />}
      sweetSpot={<TitrationTrick flask={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TitrationPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The last hundred drops and the one that turns the glass, again and again, for the overview. */
export function TitrationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.titration as TitrationRequest | undefined;
  return start ? <TitrationPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the pH now and what the next drop does to it, or what the turning drop did. */
function statusOf(s: Say, flask: Flask, f: TitrationFigures, locale: string) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const percent = (part: number) => (part < 0.01 ? "< 1" : n(100 * part));
  const now = { n: n(flask.drops), ph: n(f.ph, 2), step: n(f.next_step, f.next_step < 0.05 ? 4 : 2) };
  const turned = { n: n(f.turning_drop), equal: n(f.equivalence_drops) };
  if (f.turning_drop === 0) {
    return s(flask.drops === 0 ? "at_once" : "after_at_once", { ...now, equal: turned.equal, share: percent(f.share) });
  }
  if (flask.drops === 0) return s("start", now);
  if (flask.drops < f.turning_drop) {
    return f.share < BEGUN ? s("waiting", now) : s("turning", { ...now, share: percent(f.share) });
  }
  if (flask.drops > f.turning_drop) return s("after", { ...now, turned: turned.n, equal: turned.equal });
  if (f.share_before < BEGUN) {
    return s("sharp", {
      n: turned.n,
      from: n(f.ph_before, 2),
      to: n(f.ph_turned, 2),
      before: percent(f.share_before),
      after: percent(f.share_turned),
    });
  }
  return s(f.begun_drop === 0 ? "gradual_start" : "gradual", { n: turned.n, begun: n(f.begun_drop) });
}

/** The acid and the dye: what the reader pairs. */
function TitrationChoices({ flask, onFlask }: { flask: Flask; onFlask: (next: Flask) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.titration.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("acid")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={flask.acid}
        onChange={(acid: Acid) => onFlask({ ...flask, acid })}
        options={(Object.keys(ACIDS) as Acid[]).map((acid) => ({ value: acid, label: p(`acids.${acid}`) }))}
      />
      <ToggleGroup
        label={p("indicator")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={flask.indicator}
        onChange={(indicator: Indicator) => onFlask({ ...flask, indicator })}
        options={(Object.keys(INDICATORS) as Indicator[]).map((dye) => ({ value: dye, label: p(`indicators.${dye}`) }))}
      />
    </>
  );
}

/** The drops, the acid and the strength, what is seen and the figures, beside the view. */
function TitrationControls({
  flask,
  onFlask,
  onDrops,
  shown,
}: {
  flask: Flask;
  onFlask: (next: Flask) => void;
  onDrops: (drops: number) => void;
  shown: TitrationFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.titration.play.${key}`, o);
  const turned = flask.drops >= shown.turning_drop;
  return (
    <>
      <SliderField
        label={p("drops")}
        unit=""
        value={flask.drops}
        min={0}
        max={mostDrops(flask)}
        step={1}
        digits={0}
        hint={p("drops_hint")}
        onChange={(v) => onDrops(Math.round(clamp(v, 0, mostDrops(flask))))}
      />
      <SliderField
        label={p("volume")}
        unit="mL"
        value={flask.flask_ml}
        min={ACID_ML.lowest}
        max={ACID_ML.highest}
        step={1}
        digits={0}
        marks={[25]}
        hint={p("volume_hint")}
        onChange={(v) => onFlask({ ...flask, flask_ml: Math.round(clamp(v, ACID_ML.lowest, ACID_ML.highest)) })}
      />
      <ToggleGroup
        label={p("strength")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(flask.strength_mol_l)}
        onChange={(v: string) => onFlask({ ...flask, strength_mol_l: Number(v) })}
        options={STRENGTHS.map((c, i) => ({ value: String(c), label: p(`strengths.${i}`) }))}
      />
      <StatusLine room={ROOM}>{statusOf((key, o) => p(`status.${key}`, o), flask, shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "ph", label: p("ph_tile"), value: shown.ph, digits: 2 },
          { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
          { key: "step", label: p("step_tile"), value: shown.next_step, digits: 4 },
          { key: "lye", label: p("lye_tile"), value: shown.base_ml, digits: 2, unit: "mL" },
          { key: "acid", label: p("acid_tile"), value: shown.acid_mmol, digits: 3, unit: "mmol" },
          {
            key: "counted",
            label: p("counted_tile"),
            value: turned ? shown.counted_mmol : null,
            digits: 3,
            unit: "mmol",
            note: turned ? undefined : p("counted_note"),
          },
        ]}
      />
    </>
  );
}

function TitrationPlay({ start, preview = false, paused = false }: { start: Flask } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [choice, setChoice] = useState<Flask>(() => ({ ...start, drops: 0 }));
  /** The drops fallen and, behind the point, how far the next one has fallen. */
  const [fallen, setFallen] = useState(preview ? figures(start).turning_drop : start.drops);
  /** Where the tap closes, fixed when it is opened: read off the drops, a frame that came
   *  before the pause took hold found the dye turned already and let one more fall. */
  const [until, setUntil] = useState(0);
  const drops = Math.min(Math.floor(fallen), mostDrops(choice));
  const flask: Flask = { ...choice, drops };
  const shown = figures(flask);
  const turning = shown.turning_drop;
  const careful = drops >= turning - CAREFUL && (drops < turning || preview);

  useFrameLoop(running, (dt) => {
    const next = fallen + dt * (careful ? SLOW : FAST);
    if (preview) {
      setFallen(next > turning + PREVIEW_PAST ? PREVIEW_FROM : next);
      return;
    }
    setFallen(Math.min(next, until));
    if (next >= until) setRunning(false);
  });

  /** The tap opened with so many drops in the glass: to the drop that turns the dye, or on to the last. */
  const open = (from: number) => {
    setFallen(from);
    setUntil(from < turning ? turning : mostDrops(choice));
  };

  /** A whole number of drops, by hand: the tap closes. */
  const setDrops = (n: number) => {
    setRunning(false);
    setFallen(n);
  };
  /** Another acid, dye or strength: a fresh glass. */
  const change = (next: Flask) => {
    setChoice(next);
    setDrops(0);
  };

  // A check case's "Set it up": its flask with its drops in it.
  useCheckSetting("titration", (setting) => {
    if (preview) return false;
    const next = flaskFrom(flask, setting);
    setChoice(next);
    setDrops(next.drops);
    return true;
  });

  const scene = <SceneView flask={flask} shown={shown} part={fallen - drops} stream={running && !careful} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.titration.play.${key}`);
  const most = mostDrops(choice);
  /** At the end of the lye, a fresh glass. */
  const run = (on: boolean) => {
    if (on) open(drops >= most ? 0 : fallen);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={drops > 0} />
          <RestartButton onClick={() => open(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setDrops(Math.max(0, turning - SHORT))}>
            {p("before")}
          </Button>
          <Button size="sm" disabled={drops >= most} onClick={() => setDrops(drops + 1)}>
            {p("one")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TitrationChoices flask={flask} onFlask={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TitrationControls flask={flask} onFlask={change} onDrops={setDrops} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

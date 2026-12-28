import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IndigoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/indigo";
import { ExhibitFrame } from "./exhibit-frame";
import { IndigoComputed, IndigoModel, IndigoTrick } from "./indigo-sections";
import { VatView, YarnView } from "./indigo-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_S,
  BATH_G_L,
  DIP_S,
  figures,
  moment,
  MOST_DIPS,
  MOST_WEAR_UM,
  RING_UM,
  type IndigoFigures,
  type Moment,
  type Vat,
} from "./simulate/indigo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.indigo.play.status",
  widest: {
    air: { pc: "000" },
  },
};

/** The clock runs eight times as fast as the real one; a long dip is over in four seconds. */
const TIMES = 8;
const LONGEST_DIP_S = 4;
/** The share of a dip in which the trousers go down, and again come up. */
const EDGE = 0.15;
/** The preview begins with the third dip, and shows the finished trousers for three seconds. */
const PREVIEW = { rounds: 2, rest: 3 } as const;
/** Below this share of blue kept, a dip counts as one that dissolves the blue again. */
const KEPT_WELL = 0.9;
/** From this share on, all of a dip counts as blue: less than half a per cent is missing. */
const ALL_BLUE = 0.995;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const vatOf = ({ dips, dip_s, air_s, bath_g_l, ring_um, wear_um }: IndigoRequest): Vat => ({
  dips,
  dip_s,
  air_s,
  bath_g_l,
  ring_um,
  wear_um,
});

/** The vat a check case asks for, over the reader's. */
function vatFrom(current: Vat, setting: CheckSetting): Vat {
  const n = (key: keyof Vat) => settingNumber(setting, key, current[key]);
  return {
    dips: Math.round(n("dips")),
    dip_s: n("dip_s"),
    air_s: n("air_s"),
    bath_g_l: n("bath_g_l"),
    ring_um: n("ring_um"),
    wear_um: n("wear_um"),
  };
}

const roundOf = (vat: Vat) => vat.dip_s + vat.air_s;
const endOf = (vat: Vat) => vat.dips * roundOf(vat);

/** How deep the trousers hang in the vat, from 0 to 1. */
function sunkAt(vat: Vat, now: Moment, seconds: number): number {
  if (now.phase !== "dip") return 0;
  const into = seconds - (now.dip - 1) * roundOf(vat);
  const edge = EDGE * vat.dip_s;
  return clamp(Math.min(into, vat.dip_s - into) / edge, 0, 1);
}

/** The clock after `dt` real seconds, never past the end of a dip: a long one runs fast, and the air after it must not. */
function later(vat: Vat, now: Moment, seconds: number, dt: number): number {
  if (now.phase !== "dip") return seconds + TIMES * dt;
  const next = seconds + dt * Math.max(TIMES, vat.dip_s / LONGEST_DIP_S);
  // A hair past the end, so that rounding cannot hold the clock there.
  return Math.min(next, (now.dip - 1) * roundOf(vat) + vat.dip_s + 1e-6);
}

/**
 * The trousers that turn blue in the air (`experiments.indigo`): dips in a yellow vat, blue only as the air's oxygen comes in,
 * from the browser port (`simulate/indigo.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function IndigoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.indigo as IndigoRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="indigo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.indigo.at.vat")}</p>
          <p>{t("experiments.indigo.at.air")}</p>
          <p>{t("experiments.indigo.at.play")}</p>
        </>
      }
      whatHappens={<IndigoModel />}
      computed={<IndigoComputed />}
      sweetSpot={<IndigoTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IndigoPlay start={vatOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** Dip after dip from the third on, for the overview. */
export function IndigoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.indigo as IndigoRequest | undefined;
  return start ? <IndigoPlay start={vatOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the trousers are, and once they are finished, what came of it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  vat: Vat,
  now: Moment,
  shown: IndigoFigures,
  locale: string,
): string {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.indigo.play.status.${key}`, values);
  if (now.phase === "dip") return s("dip");
  if (now.phase === "air") return now.turned < 1 ? s("air", { pc: n(100 * now.turned) }) : s("blue");
  const lines = [s("done", { dye: n(shown.dye_g_kg, 1), light: n(shown.lightness) })];
  if (shown.turned < ALL_BLUE) lines.push(s("short", { pc: n(100 * (1 - shown.turned)) }));
  if (vat.dips > 1 && shown.kept < KEPT_WELL) lines.push(s("lost", { pc: n(100 * (1 - shown.kept)) }));
  if (shown.bare > 0) lines.push(s("bare", { pc: n(100 * shown.bare) }));
  return lines.join(" ");
}

/** The six sliders: how it is dyed, how deep the dye gets, and how much is worn off. */
function IndigoSliders({ vat, onVat, onWear }: { vat: Vat; onVat: (v: Vat) => void; onWear: (um: number) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.indigo.play.${key}`);
  return (
    <>
      <SliderField
        label={p("dips")}
        unit=""
        value={vat.dips}
        min={1}
        max={MOST_DIPS}
        step={1}
        digits={0}
        onChange={(v) => onVat({ ...vat, dips: clamp(Math.round(v), 1, MOST_DIPS) })}
      />
      <SliderField
        label={p("dip")}
        unit="s"
        value={vat.dip_s}
        min={DIP_S[0]}
        max={DIP_S[1]}
        step={1}
        digits={0}
        log
        hint={p("dip_hint")}
        onChange={(v) => onVat({ ...vat, dip_s: clamp(v, DIP_S[0], DIP_S[1]) })}
      />
      <SliderField
        label={p("air")}
        unit="s"
        value={vat.air_s}
        min={AIR_S[0]}
        max={AIR_S[1]}
        step={1}
        digits={0}
        marks={[60]}
        hint={p("air_hint")}
        onChange={(v) => onVat({ ...vat, air_s: clamp(v, AIR_S[0], AIR_S[1]) })}
      />
      <SliderField
        label={p("bath")}
        unit="g/L"
        value={vat.bath_g_l}
        min={BATH_G_L[0]}
        max={BATH_G_L[1]}
        step={0.1}
        digits={1}
        hint={p("bath_hint")}
        onChange={(v) => onVat({ ...vat, bath_g_l: clamp(v, BATH_G_L[0], BATH_G_L[1]) })}
      />
      <SliderField
        label={p("ring")}
        unit="µm"
        value={vat.ring_um}
        min={RING_UM[0]}
        max={RING_UM[1]}
        step={5}
        digits={0}
        marks={[40, 100]}
        hint={p("ring_hint")}
        onChange={(v) => onVat({ ...vat, ring_um: clamp(v, RING_UM[0], RING_UM[1]) })}
      />
      <SliderField
        label={p("wear")}
        unit="µm"
        value={vat.wear_um}
        min={0}
        max={MOST_WEAR_UM}
        step={5}
        digits={0}
        hint={p("wear_hint")}
        onChange={(v) => onWear(clamp(v, 0, MOST_WEAR_UM))}
      />
    </>
  );
}

/** What came of the whole work, whatever the moment shown. */
function IndigoTiles({ shown }: { shown: IndigoFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.indigo.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "blue", label: p("blue_tile"), value: shown.blue_s, digits: 0, unit: "s" },
        { key: "turned", label: p("turned_tile"), value: 100 * shown.turned, digits: 0, unit: "%" },
        { key: "dye", label: p("dye_tile"), value: shown.dye_g_kg, digits: 1, unit: "g/kg" },
        {
          key: "times",
          label: p("times_tile"),
          value: shown.shade / shown.shade_once,
          digits: 1,
          unit: "×",
          note: p("times_note"),
        },
        { key: "light", label: p("light_tile"), value: shown.lightness, digits: 0, note: p("light_note") },
        { key: "bare", label: p("bare_tile"), value: 100 * shown.bare, digits: 0, unit: "%" },
        { key: "air", label: p("litres_tile"), value: shown.air_l_kg, digits: 1, unit: "L" },
        { key: "minutes", label: p("minutes_tile"), value: shown.minutes, digits: 1, unit: "min" },
        { key: "hung", label: p("hung_tile"), value: shown.air_total_s / 60, digits: 1, unit: "min" },
      ]}
    />
  );
}

function IndigoPlay({ start, preview = false, paused = false }: { start: Vat } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [vat, setVat] = useState(start);
  const [seconds, setSeconds] = useState(preview ? PREVIEW.rounds * roundOf(start) : 0);
  const shown = useMemo(() => figures(vat), [vat]);
  const now = moment(vat, seconds);
  const end = endOf(vat);
  const over = now.phase === "done";

  useFrameLoop(running, (dt) => {
    const next = later(vat, now, seconds, dt);
    if (preview) {
      setSeconds(next < end + PREVIEW.rest * TIMES ? next : 0);
      return;
    }
    setSeconds(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Another vat: finished trousers stay finished, others go on where they were. */
  const change = (next: Vat) => {
    setVat(next);
    setSeconds(over ? endOf(next) : Math.min(seconds, endOf(next)));
  };
  /** Straight to the end, with `next`. */
  const finish = (next: Vat) => {
    setRunning(false);
    setVat(next);
    setSeconds(endOf(next));
  };

  // A check case's "Set it up": its vat, the trousers finished.
  useCheckSetting("indigo", (setting) => {
    if (preview) return false;
    finish(vatFrom(vat, setting));
    return true;
  });

  const scene = <VatView vat={vat} now={now} shown={shown} sunk={sunkAt(vat, now, seconds)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.indigo.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // They are finished: a new pair begins.
              if (on && over) setSeconds(0);
              setRunning(on);
            }}
            started={seconds > 0}
          />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={over} onClick={() => finish(vat)}>
            {p("finish")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <YarnView vat={vat} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("yarn_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <IndigoSliders vat={vat} onVat={change} onWear={(wear_um) => finish({ ...vat, wear_um })} />
          <StatusLine room={ROOM}>{statusOf(t, vat, now, shown, locale)}</StatusLine>
          <IndigoTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

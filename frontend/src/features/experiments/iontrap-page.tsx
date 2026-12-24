import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IontrapRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/iontrap";
import { ExhibitFrame } from "./exhibit-frame";
import { IontrapComputed, IontrapModel, IontrapTrick } from "./iontrap-sections";
import { EdgeView, SaddleView, TrackChart } from "./iontrap-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ALONG_MHZ,
  figures,
  IONS,
  LEAST_MHZ,
  LEAST_VOLTS,
  MOST_MHZ,
  MOST_VOLTS,
  track,
  type Field,
  type Ion,
  type Trap,
  type TrapFigures,
} from "./simulate/iontrap";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Flips of the field a second on the screen: slow enough to follow the saddle by eye. */
const FLIPS_A_SECOND = 1;
/** How long the run in a still field takes on the screen, in seconds. */
const STILL_S = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The trap a check case asks for, over the reader's. */
function trapFrom(current: Trap, setting: CheckSetting): Trap {
  return {
    ion: (setting.ion as Ion | undefined) ?? current.ion,
    field: (setting.field as Field | undefined) ?? current.field,
    volts: settingNumber(setting, "volts", current.volts),
    mhz: settingNumber(setting, "mhz", current.mhz),
  };
}

/**
 * An atom afloat (`experiments.iontrap`): one ion between four rods, let go in a field that
 * stands still or flips, from the browser port (`simulate/iontrap.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function IontrapPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.iontrap as IontrapRequest | undefined) ?? null;
  const [chosen, setTrap] = useState<Trap | null>(null);
  const trap = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="iontrap"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.iontrap.at.trap")}</p>
          <p>{t("experiments.iontrap.at.field")}</p>
          <p>{t("experiments.iontrap.at.you")}</p>
        </>
      }
      whatHappens={<IontrapModel />}
      computed={<IontrapComputed />}
      sweetSpot={<IontrapTrick start={start} />}
    >
      {defaults.isPending || !trap ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IontrapPlay trap={trap} onTrap={setTrap} />
      )}
    </ExhibitFrame>
  );
}

/** The ion held in the page's trap, for the overview. */
export function IontrapPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.iontrap as IontrapRequest | undefined;
  return start ? <IontrapPlay trap={start} preview paused={paused} /> : <PreviewPending />;
}

/** What becomes of the ion let go here: kept, too wide for the trap, thrown out, or lost at once. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  trap: Trap,
  shown: TrapFigures,
  locale: string,
) {
  const n = (v: number | null, digits: number) => formatNumber(v ?? 0, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.iontrap.play.status.${key}`, values);
  // Not named `ns`: i18next reads that option as the namespace to look the key up in.
  const time = n(shown.hit_ns, 0);
  if (trap.field === "still") return s("still", { time });
  if (!shown.holds) return s("lost", { time, q: n(shown.q, 3) });
  return shown.hit_ns === null ? s("held", { swing: n(shown.swing_mhz, 2) }) : s("wide", { time });
}

/** The field and the ion, above the views. */
function IontrapChoices({ trap, onTrap }: { trap: Trap; onTrap: (next: Trap) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iontrap.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("field")}
        labelPlacement="above"
        size="sm"
        value={trap.field}
        onChange={(field: Field) => onTrap({ ...trap, field })}
        options={(["still", "flip"] as const).map((value) => ({ value, label: p(`fields.${value}`) }))}
      />
      <ToggleGroup
        label={p("ion")}
        labelPlacement="above"
        size="sm"
        value={trap.ion}
        onChange={(ion: Ion) => onTrap({ ...trap, ion })}
        options={(Object.keys(IONS) as Ion[]).map((value) => ({ value, label: p(`ions.${value}`) }))}
      />
    </div>
  );
}

/** The voltage and the frequency, what is seen and the figures, in the column beside the views. */
function IontrapControls({ trap, onTrap, shown }: { trap: Trap; onTrap: (next: Trap) => void; shown: TrapFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.iontrap.play.${key}`, o);
  const none = shown.holds ? undefined : p("nothing");
  return (
    <>
      <SliderField
        label={p("volts")}
        unit="V"
        value={trap.volts}
        min={LEAST_VOLTS}
        max={MOST_VOLTS}
        step={10}
        digits={0}
        marks={[1600]}
        hint={p("volts_hint")}
        onChange={(v) => onTrap({ ...trap, volts: clamp(v, LEAST_VOLTS, MOST_VOLTS) })}
      />
      <SliderField
        label={p("mhz")}
        unit="MHz"
        value={trap.mhz}
        min={LEAST_MHZ}
        max={MOST_MHZ}
        step={0.5}
        digits={1}
        marks={[23.5]}
        hint={p("mhz_hint")}
        disabled={trap.field === "still"}
        onChange={(v) => onTrap({ ...trap, mhz: clamp(v, LEAST_MHZ, MOST_MHZ) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, trap, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "q", label: p("q"), value: trap.field === "flip" ? shown.q : null, digits: 3 },
          {
            key: "edge",
            label: p("edge"),
            value: trap.field === "flip" ? shown.edge_volts : null,
            digits: 0,
            unit: "V",
          },
          {
            key: "swing",
            label: p("swing"),
            value: shown.swing_mhz,
            digits: 2,
            unit: "MHz",
            note: none ?? p("swing_note", { simple: formatNumber(shown.simple_mhz ?? 0, 2, locale) }),
          },
          {
            key: "depth",
            label: p("depth"),
            value: shown.depth_ev,
            digits: (shown.depth_ev ?? 0) < 10 ? 2 : 0,
            unit: "eV",
            note: none,
          },
          {
            key: "pair",
            label: p("pair"),
            value: shown.holds ? shown.pair_um : null,
            digits: 1,
            unit: "µm",
            note: none ?? p("pair_note", { mhz: formatNumber(ALONG_MHZ, 1, locale) }),
          },
        ]}
      />
    </>
  );
}

function IontrapPlay({
  trap,
  onTrap,
  preview = false,
  paused = false,
}: { trap: Trap; onTrap?: (next: Trap) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** Flips of the field since the ion was let go. */
  const [clock, setClock] = useState(0);
  const path = useMemo(() => track(trap), [trap]);
  const shown = useMemo(() => figures(trap), [trap]);
  const last = path.x.length - 1;
  const end = path.hit ?? last * path.step;
  const rate = trap.field === "still" ? end / STILL_S : FLIPS_A_SECOND;

  useFrameLoop(running, (dt) => {
    const next = clock + dt * rate;
    if (next < end) setClock(next);
    // Held, the ion is let go afresh after the flips watched; lost, it stays where it hit.
    else if (path.hit === null) setClock(0);
    else {
      setClock(end);
      setRunning(false);
    }
  });

  const letGo = () => {
    setClock(0);
    setRunning(true);
  };
  /** Another trap: the ion is let go afresh, at rest for a reader who asked for reduced motion. */
  const change = (next: Trap) => {
    setClock(0);
    setRunning(startsRunning());
    onTrap?.(next);
  };

  // A check case's "Set it up": its ion, field, voltage and frequency.
  useCheckSetting("iontrap", (setting) => {
    if (preview || !onTrap) return false;
    change(trapFrom(trap, setting));
    return true;
  });

  const upTo = clock >= end ? last : Math.min(last, Math.floor(clock / path.step));
  const lean = trap.field === "still" ? 1 : Math.cos(2 * Math.PI * clock);
  const scene = <SaddleView lean={lean} path={path} upTo={upTo} />;
  if (preview || !onTrap) return scene;

  const p = (key: string) => t(`experiments.iontrap.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={letGo}>
            {p("let_go")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={(on: boolean) => {
              if (on && clock >= end) setClock(0);
              setRunning(on);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <IontrapChoices trap={trap} onTrap={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TrackChart trap={trap} path={path} upTo={upTo} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.iontrap.chart.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EdgeView trap={trap} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.iontrap.lanes.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <IontrapControls trap={trap} onTrap={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

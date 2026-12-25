import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { UltrasoundRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ultrasound";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CONTACTS,
  figures,
  LINE_MM,
  LINES,
  MHZ,
  type Contact,
  type Setup,
  type UltrasoundFigures,
} from "./simulate/ultrasound";
import { SIDE } from "./stage";
import { UltrasoundComputed, UltrasoundModel, UltrasoundTrick } from "./ultrasound-sections";
import { LENS_LAST, UltrasoundView } from "./ultrasound-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How many lines a second the probe scans by itself, and how long a single click is drawn, seconds. */
const LINES_PER_S = 12;
const CLICK_S = 4;
const LAST = LINES - 1;
/** The preview: from which line it begins, and how long the whole picture stands before it begins again, s. */
const PREVIEW_FROM = 60;
const PREVIEW_HOLD_S = 3;
/** With no picture running the probe stands over the blood. */
const RESTING_LINE = 28;
const CONTACT_NAMES = Object.keys(CONTACTS) as Contact[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The picture as it grows: the last line that stands, the probe's own place between lines, and a single
 *  click's time, s. */
interface Growth {
  to: number;
  at: number;
  click: number | null;
}

const EMPTY: Growth = { to: 0, at: 0, click: null };
const WHOLE: Growth = { to: LAST, at: RESTING_LINE, click: null };

const lineOf = (g: Growth) => Math.min(LAST, Math.floor(g.at));

/** `dt` seconds of the film later; the preview begins again once the picture has stood for a while. */
function later(g: Growth, dt: number, preview: boolean): Growth {
  if (g.click !== null) {
    const click = g.click + dt;
    return { ...g, click: click >= CLICK_S ? null : click };
  }
  const at = g.at + LINES_PER_S * dt;
  if (preview && at > LAST + PREVIEW_HOLD_S * LINES_PER_S) return EMPTY;
  return { ...g, at: preview ? at : Math.min(LAST, at), to: Math.max(g.to, Math.min(LAST, Math.floor(at))) };
}

/** The probe set down on a line by hand: every line it passes on the way is scanned. */
function movedTo(g: Growth, line: number): Growth {
  return { to: Math.max(g.to, line), at: line, click: null };
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.ultrasound.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The picture made of echoes (`experiments.ultrasound`): a probe over a made-up block, the picture its clicks
 * give line by line, and two lenses on pairs of wires, from the browser port (`simulate/ultrasound.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function UltrasoundPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ultrasound as UltrasoundRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ultrasound"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ultrasound.at.click")}</p>
          <p>{t("experiments.ultrasound.at.page")}</p>
        </>
      }
      whatHappens={<UltrasoundModel />}
      computed={<UltrasoundComputed />}
      sweetSpot={<UltrasoundTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <UltrasoundPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The picture growing from its middle on, for the overview. */
export function UltrasoundPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ultrasound as UltrasoundRequest | undefined;
  return start ? <UltrasoundPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: which pairs stand apart, and whether the lower wires are heard at all. */
function useStatus(contact: Contact, shown: UltrasoundFigures, to: number): string {
  const { p, n } = useWords();
  if (contact === "air") return p("status.air", { db: n(shown.skin_db, 0) });
  if (to < LENS_LAST) return p("status.growing");
  const gap = shown.finest_mm;
  const fine =
    gap === null ? p("status.none") : p("status.apart", { gap: n(gap, gap === 1 ? 0 : gap === 0.5 ? 1 : 2) });
  return `${fine} ${p(shown.deep_heard ? "status.deep" : "status.lost")}`;
}

function UltrasoundTiles({ shown }: { shown: UltrasoundFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "detail", label: p("detail_tile"), value: shown.detail_mm, digits: 2, unit: "mm" },
        { key: "reach", label: p("reach_tile"), value: shown.reach_mm, digits: 0, unit: "mm", note: p("reach_note") },
        { key: "pulse", label: p("pulse_tile"), value: shown.pulse_us, digits: 2, unit: "µs" },
        { key: "echo", label: p("echo_tile"), value: shown.echo_us, digits: 0, unit: "µs" },
        { key: "pictures", label: p("pictures_tile"), value: shown.pictures_s, digits: 0, note: p("pictures_note") },
      ]}
    />
  );
}

/** The click's pitch, the probe's place, what is between probe and skin, and the look inside. */
function UltrasoundControls({
  setup,
  open,
  onChange,
  onLine,
  onOpen,
}: {
  setup: Setup;
  open: boolean;
  onChange: (change: Partial<Setup>) => void;
  onLine: (line: number) => void;
  onOpen: (open: boolean) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("mhz")}
        unit="MHz"
        value={setup.mhz}
        min={MHZ[0]}
        max={MHZ[1]}
        step={0.5}
        digits={1}
        hint={p("mhz_hint")}
        onChange={(v) => onChange({ mhz: clamp(v, MHZ) })}
      />
      <SliderField
        label={p("line")}
        unit="mm"
        value={setup.line * LINE_MM}
        min={0}
        max={LAST * LINE_MM}
        step={LINE_MM}
        digits={1}
        hint={p("line_hint")}
        onChange={(v) => onLine(Math.round(clamp(v / LINE_MM, [0, LAST])))}
      />
      <ToggleGroup
        label={p("contact")}
        labelPlacement="above"
        size="sm"
        value={setup.contact}
        onChange={(contact: Contact) => onChange({ contact })}
        options={CONTACT_NAMES.map((contact) => ({ value: contact, label: p(`contacts.${contact}`) }))}
      />
      <Switch label={p("open")} description={p("open_note")} checked={open} onCheckedChange={onOpen} />
    </>
  );
}

function UltrasoundPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused });
  const { p } = useWords();
  const [setup, setSetup] = useState<Setup>(start);
  const [open, setOpen] = useState(false);
  const [growth, setGrowth] = useState<Growth>(() => {
    if (preview) return { ...EMPTY, to: PREVIEW_FROM, at: PREVIEW_FROM };
    return startsRunning() ? EMPTY : WHOLE;
  });
  const { mhz, contact } = setup;
  const now: Setup = { mhz, contact, line: lineOf(growth) };
  const shown = useMemo(() => figures({ mhz, contact, line: 0 }), [mhz, contact]);
  const status = useStatus(contact, shown, growth.to);
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  // The clock stops by itself once the picture is whole or the single click is back.
  useFrameLoop(running || growth.click !== null, (dt) => {
    const next = later(growth, dt, preview);
    setGrowth(next);
    if (!preview && next.click === null && next.at >= LAST) setRunning(false);
  });

  const run = (on: boolean) => {
    if (on) setGrowth((g) => (g.to >= LAST ? EMPTY : { ...g, click: null }));
    setRunning(on);
  };
  /** One click on the next line; on a whole picture, on the line where the probe stands. */
  const click = () => {
    setRunning(false);
    setGrowth((g) => {
      const next = movedTo(g, g.to < LAST ? g.to + 1 : lineOf(g));
      return startsRunning() ? { ...next, click: 0 } : next;
    });
  };

  // A check case's "Set it up": its click and contact, the probe on its line, the whole picture there.
  useCheckSetting("ultrasound", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      mhz: settingNumber(setting, "mhz", mhz),
      contact: CONTACT_NAMES.find((name) => name === setting.contact) ?? contact,
    });
    setGrowth({ ...WHOLE, at: settingNumber(setting, "line", RESTING_LINE) });
    return true;
  });

  const clickUs = growth.click === null ? null : (growth.click / CLICK_S) * shown.echo_us;
  const scene = <UltrasoundView setup={now} to={growth.to} clickUs={clickUs} open={open} />;
  if (preview) return scene;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setGrowth(EMPTY)} onRunningChange={setRunning} />
          <Button size="sm" onClick={click}>
            {p("click")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <UltrasoundControls
            setup={now}
            open={open}
            onChange={change}
            onLine={(line) => {
              setRunning(false);
              setGrowth((g) => movedTo(g, line));
            }}
            onOpen={setOpen}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <UltrasoundTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

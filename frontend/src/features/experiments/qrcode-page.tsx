import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { QrcodeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/qrcode";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { QrcodeComputed, QrcodeModel, QrcodeTrick } from "./qrcode-sections";
import { CodeView, LineView } from "./qrcode-views";
import {
  figures,
  largestRadius,
  LEVEL_KEYS,
  LINE_START,
  lineFigures,
  MARKS,
  NUMBER_MOST,
  POINTS,
  RADIUS_MOST,
  RADIUS_STEP,
  SIDE,
  TEXT_MOST,
  type Level,
  type LineFigures,
  type Mark,
  type QrFigures,
  type Setup,
} from "./simulate/qrcode";
import { SIDE as SIDE_LAYOUT } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the blot's smallest and largest radius, modules, and the time from one to the other and back. */
const SWELL = { least: 2, most: 7.4, period_s: 9 } as const;

/** The two numbers sent as a line, and what happened to its six points. */
interface Sent {
  a: number;
  b: number;
  marks: Mark[];
}

const LINE: Sent = { a: LINE_START[0], b: LINE_START[1], marks: new Array<Mark>(POINTS).fill("right") };

const setupOf = (start: QrcodeRequest): Setup => ({
  text: start.text,
  level: start.level,
  x: start.x,
  y: start.y,
  radius: start.radius,
  known: start.known,
});

/** What the field takes: the plain characters a code of this size holds at every level. */
const plain = (typed: string) =>
  [...typed]
    .filter((c) => c >= " " && c <= "~")
    .slice(0, TEXT_MOST)
    .join("");

const isLevel = (value: unknown): value is Level => LEVEL_KEYS.some((level) => level === value);

/** The code and blot a check case asks for, over the reader's own. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    text: typeof setting.text === "string" ? setting.text : current.text,
    level: isLevel(setting.level) ? setting.level : current.level,
    x: settingNumber(setting, "x", current.x),
    y: settingNumber(setting, "y", current.y),
    radius: settingNumber(setting, "radius", current.radius),
    known: settingNumber(setting, "known", current.known ? 1 : 0) === 1,
  };
}

/** The line a check case asks for: its numbers, and its points as "right,gone,…". */
function lineFrom(current: Sent, setting: CheckSetting): Sent {
  const asked = typeof setting.marks === "string" ? setting.marks.split(",") : [];
  const marks = asked.flatMap((name) => MARKS.filter((mark) => mark === name));
  return {
    a: settingNumber(setting, "a", current.a),
    b: settingNumber(setting, "b", current.b),
    marks: marks.length === POINTS ? marks : current.marks,
  };
}

/**
 * The code with a hole in it (`experiments.qrcode`): a real QR code under a blot one drags about, read back by the
 * standard's own error correction, and the idea behind it with two numbers and six points; from the browser port
 * (`simulate/qrcode.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function QrcodePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.qrcode as QrcodeRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const start = sent ? setupOf(sent) : null;
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="qrcode"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.qrcode.at.code")}</p>
          <p>{t("experiments.qrcode.at.play")}</p>
        </>
      }
      whatHappens={<QrcodeModel />}
      computed={<QrcodeComputed />}
      sweetSpot={<QrcodeTrick level={setup?.level ?? null} />}
    >
      {defaults.isPending || !start || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QrcodePlay start={start} setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The blot swelling until the code can no longer be read, and shrinking again, for the overview. */
export function QrcodePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.qrcode as QrcodeRequest | undefined;
  return sent ? <SwellingPreview start={setupOf(sent)} paused={paused} /> : <PreviewPending />;
}

function SwellingPreview({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const swell = (1 - Math.cos((2 * Math.PI * clock) / SWELL.period_s)) / 2;
  const setup = { ...start, radius: SWELL.least + (SWELL.most - SWELL.least) * swell };
  return <CodeView setup={setup} shown={figures(setup)} />;
}

function QrcodePlay({ start, setup, onSetup }: { start: Setup; setup: Setup; onSetup: (next: Setup) => void }) {
  const [line, setLine] = useState(LINE);
  // A check case's "Set it up": its code and blot, or its line.
  useCheckSetting("qrcode", (setting) => {
    onSetup(setupFrom(setup, setting));
    setLine(lineFrom(line, setting));
    return true;
  });
  return (
    <>
      <CodeCard start={start} setup={setup} onSetup={onSetup} />
      <LineCard line={line} onLine={setLine} />
    </>
  );
}

/** Which sentence says what the reader makes of the code now. */
function stateOf(setup: Setup, shown: QrFigures): string {
  if (shown.outcome === "refused") return setup.known ? "refused_known" : "refused";
  if (shown.outcome !== "read") return shown.outcome;
  if (setup.text === "") return "empty";
  return setup.known ? "read_known" : "read";
}

/** The code with its blot, the sliders, and what is left of it. */
function CodeCard({ start, setup, onSetup }: { start: Setup; setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.qrcode.play.${key}`, o);
  const shown = figures(setup);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RestartButton labels={{ restart: p("restart") }} onClick={() => onSetup(start)} />}
    >
      <div className={`${SIDE_LAYOUT.grid} ${SIDE_LAYOUT.cap["2xl"]}`}>
        <div className={`${SIDE_LAYOUT.top} space-y-3`}>
          <ToggleGroup
            label={p("level")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.level}
            onChange={(level: Level) => onSetup({ ...setup, level })}
            options={LEVEL_KEYS.map((value) => ({ value, label: value }))}
          />
        </div>
        <div className={`${SIDE_LAYOUT.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CodeView setup={setup} shown={shown} onPlace={(x, y) => onSetup({ ...setup, x, y })} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE_LAYOUT.column}>
          <CodeControls setup={setup} onSetup={onSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${stateOf(setup, shown)}`, { n: String(shown.against), limit: String(shown.limit) })}
          </p>
          <CodeFigures setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

function CodeControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.qrcode.play.${key}`, o);
  const slider = (key: "radius" | "x" | "y", most: number) => (
    <SliderField
      label={p(key)}
      unit=""
      value={setup[key]}
      min={0}
      max={most}
      step={RADIUS_STEP}
      digits={1}
      hint={p(`${key}_hint`)}
      onChange={(v) => onSetup({ ...setup, [key]: Math.min(most, Math.max(0, v)) })}
    />
  );
  return (
    <>
      {slider("radius", RADIUS_MOST)}
      <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, radius: largestRadius(setup) })}>
        {p("largest")}
      </Button>
      {slider("x", SIDE)}
      {slider("y", SIDE)}
      <Switch
        label={p("known")}
        description={p("known_hint")}
        checked={setup.known}
        onCheckedChange={(known: boolean) => onSetup({ ...setup, known })}
      />
      <Input
        label={p("text")}
        value={setup.text}
        hint={p("text_hint", { most: String(TEXT_MOST) })}
        onChange={(e) => onSetup({ ...setup, text: plain(e.target.value) })}
      />
    </>
  );
}

/** How much is covered, the bytes it touches and spoils, and how many may be. */
function CodeFigures({ setup, shown }: { setup: Setup; shown: QrFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.qrcode.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "share",
          label: p("share_tile"),
          value: 100 * shown.share,
          digits: 1,
          unit: "%",
          note: p("share_note", { n: String(shown.covered), all: String(SIDE ** 2) }),
        },
        { key: "hit", label: p("hit_tile"), value: shown.hit, digits: 0 },
        {
          key: "wrong",
          label: p("wrong_tile"),
          value: shown.wrong,
          digits: 0,
          tone: shown.outcome === "refused" ? "warning" : "neutral",
        },
        {
          key: "limit",
          label: p(setup.known ? "limit_known_tile" : "limit_tile"),
          value: shown.limit,
          digits: 0,
        },
      ]}
    />
  );
}

/** Two numbers as six points of a line: a tap covers a point, a second one falsifies it. */
function LineCard({ line, onLine }: { line: Sent; onLine: (next: Sent) => void }) {
  const { t } = useTranslation();
  const l = (key: string, o?: Record<string, string>) => t(`experiments.qrcode.line.${key}`, o);
  const shown: LineFigures = lineFigures(line.a, line.b, line.marks);
  const tap = (index: number) =>
    onLine({
      ...line,
      marks: line.marks.map((mark, i) => (i === index ? MARKS[(MARKS.indexOf(mark) + 1) % MARKS.length] : mark)),
    });
  const slider = (key: "a" | "b") => (
    <SliderField
      label={l(key)}
      unit=""
      value={line[key]}
      min={0}
      max={NUMBER_MOST}
      step={1}
      digits={0}
      hint={l(`${key}_hint`)}
      onChange={(v) => onLine({ ...line, [key]: Math.round(Math.min(NUMBER_MOST, Math.max(0, v))) })}
    />
  );
  return (
    <WidgetCard
      title={l("title")}
      hint={l("hint")}
      actions={
        <RestartButton labels={{ restart: l("restart") }} onClick={() => onLine({ ...line, marks: LINE.marks })} />
      }
    >
      <div className={`${SIDE_LAYOUT.grid} ${SIDE_LAYOUT.cap["2xl"]}`}>
        <div className={`${SIDE_LAYOUT.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2" data-no-dock>
            <LineView shown={shown} marks={line.marks} onTap={tap} />
            <figcaption className="text-center text-caption text-muted">{l("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE_LAYOUT.column}>
          {slider("a")}
          {slider("b")}
          <p className="text-sm font-medium text-primary" role="status">
            {l(`status.${shown.outcome}`, { a: String(shown.found?.[0] ?? ""), b: String(shown.found?.[1] ?? "") })}
          </p>
          <Figures
            tiles={[
              { key: "gone", label: l("gone_tile"), value: shown.gone, digits: 0 },
              { key: "off", label: l("off_tile"), value: shown.off, digits: 0 },
              {
                key: "used",
                label: l("used_tile"),
                value: shown.used,
                digits: 0,
                note: l("used_note", { n: String(shown.spare) }),
                tone: shown.used > shown.spare ? "warning" : "neutral",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

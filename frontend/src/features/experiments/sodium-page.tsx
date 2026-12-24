import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SodiumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sodium";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CENTRE_FROM_NM,
  CENTRE_TO_NM,
  figures,
  LAMPS,
  THINGS,
  WIDTH_FROM_NM,
  WIDTH_TO_NM,
  type Eye,
  type Lamp,
  type Look,
  type SodiumFigures,
  type Thing,
} from "./simulate/sodium";
import { SodiumComputed, SodiumModel, SodiumTrick } from "./sodium-sections";
import { LightView, SceneView } from "./sodium-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const EYES: Eye[] = ["camera", "used"];
/** Under this share of daylight's colour the page says none is left. */
const NO_COLOUR = 0.01;

/** The look a check case asks for, over the reader's. */
function lookFrom(current: Look, setting: CheckSetting): Look {
  return {
    lamp: LAMPS.find((lamp) => lamp === setting.lamp) ?? current.lamp,
    thing: THINGS.find((thing) => thing === setting.thing) ?? current.thing,
    centre_nm: settingNumber(setting, "centre_nm", current.centre_nm),
    width_nm: settingNumber(setting, "width_nm", current.width_nm),
  };
}

/**
 * The lamp that takes all colours (`experiments.sodium`): two shirts, a jug and fruit under
 * a sodium lamp, daylight, a white LED, a candle, a lamp of the same yellow mixed from red
 * and green, and one of the reader's own. From the browser port (`simulate/sodium.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SodiumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sodium as SodiumRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="sodium"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sodium.at.room")}</p>
          <p>{t("experiments.sodium.at.play")}</p>
          <p>{t("experiments.sodium.at.twin")}</p>
        </>
      }
      whatHappens={<SodiumModel />}
      computed={<SodiumComputed />}
      sweetSpot={<SodiumTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SodiumPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The table half under the sodium lamp and half by day, the border wandering, for the overview. */
export function SodiumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const start = defaults.data?.sodium as SodiumRequest | undefined;
  if (!start) return <PreviewPending />;
  return (
    <SceneView
      look={{ ...start, lamp: "sodium" }}
      other={{ ...start, lamp: "day" }}
      eye="camera"
      border={0.5 + 0.42 * Math.sin(0.8 * clock)}
    />
  );
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what the chosen lamp leaves of the colours, and why. */
function statusOf(s: Say, look: Look, shown: SodiumFigures, locale: string): string {
  const percent = (share: number) => formatNumber(100 * share, 0, locale);
  const [red, green, left] = [percent(shown.red.bright), percent(shown.green.bright), percent(shown.colour_left)];
  if (look.lamp !== "own") return s(look.lamp, { red, green, left });
  // Past daylight's own (a wide band about 480 nm): the measure's doing, so the line says it.
  if (Math.round(100 * shown.colour_left) > 100) return s("vivid", { left });
  if (shown.colour_left >= NO_COLOUR) return s("band", { left });
  return red === green ? s("equal", { red }) : s("single", { red, green });
}

/** Which lamp, and how the picture is seen, over the views. */
function SodiumChoices({
  look,
  onLook,
  eye,
  onEye,
}: {
  look: Look;
  onLook: (next: Look) => void;
  eye: Eye;
  onEye: (next: Eye) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sodium.play.${key}`);
  return (
    <>
      <ToggleGroup<Lamp>
        label={p("lamp")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={look.lamp}
        onChange={(lamp) => onLook({ ...look, lamp })}
        options={LAMPS.map((lamp) => ({ value: lamp, label: p(`lamps.${lamp}`) }))}
      />
      <ToggleGroup<Eye>
        label={p("eye")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={eye}
        onChange={onEye}
        options={EYES.map((name) => ({ value: name, label: p(`eyes.${name}`) }))}
      />
    </>
  );
}

/** The reader's own lamp, the thing whose light is followed, and the figures. */
function SodiumControls({ look, onLook, shown }: { look: Look; onLook: (next: Look) => void; shown: SodiumFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sodium.play.${key}`);
  const within = (v: number, from: number, to: number) => Math.min(to, Math.max(from, v));
  return (
    <>
      <SliderField
        label={p("centre")}
        unit="nm"
        value={look.centre_nm}
        min={CENTRE_FROM_NM}
        max={CENTRE_TO_NM}
        step={1}
        digits={0}
        marks={[520, 589]}
        hint={p("centre_hint")}
        onChange={(v) => onLook({ ...look, lamp: "own", centre_nm: within(v, CENTRE_FROM_NM, CENTRE_TO_NM) })}
      />
      <SliderField
        label={p("width")}
        unit="nm"
        value={look.width_nm}
        min={WIDTH_FROM_NM}
        max={WIDTH_TO_NM}
        step={1}
        digits={0}
        hint={p("width_hint")}
        onChange={(v) => onLook({ ...look, lamp: "own", width_nm: within(v, WIDTH_FROM_NM, WIDTH_TO_NM) })}
      />
      <ToggleGroup<Thing>
        label={p("thing")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={look.thing}
        onChange={(thing) => onLook({ ...look, thing })}
        options={THINGS.map((thing) => ({ value: thing, label: p(`things.${thing}`) }))}
      />
      <Figures
        tiles={[
          { key: "bright", label: p("bright"), value: 100 * shown.thing.bright, digits: 0, unit: "%" },
          { key: "chroma", label: p("chroma"), value: shown.thing.chroma, digits: 0, note: p("chroma_note") },
          {
            key: "left",
            label: p("left"),
            value: 100 * shown.colour_left,
            digits: 0,
            unit: "%",
            note: p("left_note"),
          },
        ]}
      />
    </>
  );
}

function SodiumPlay({ start }: { start: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [look, setLook] = useState(start);
  const [eye, setEye] = useState<Eye>("camera");
  const shown = figures(look);

  // A check case's "Set it up": its lamp and its thing.
  useCheckSetting("sodium", (setting) => {
    setLook(lookFrom(look, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.sodium.play.${key}`, o);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SodiumChoices look={look} onLook={setLook} eye={eye} onEye={setEye} />
          <p className="min-h-10 text-sm font-medium text-primary" role="status">
            {statusOf((key, o) => p(`status.${key}`, o), look, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView look={look} eye={eye} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LightView look={look} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sodium.curve.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SodiumControls look={look} onLook={setLook} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

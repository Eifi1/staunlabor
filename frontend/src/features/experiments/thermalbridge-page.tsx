import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ThermalbridgeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/thermalbridge";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  field,
  figures,
  HUMIDITY,
  INSIDE_C,
  MORE_CM,
  OUTSIDE_C,
  WIDTH_CM,
  WOOL_CM,
  type Bridge,
  type Wall,
  type WallFigures,
} from "./simulate/thermalbridge";
import { SIDE } from "./stage";
import { ThermalbridgeComputed, ThermalbridgeModel, ThermalbridgeTrick } from "./thermalbridge-sections";
import { FaceView, HelpView, WallView } from "./thermalbridge-views";
import { useExperimentsDefaults } from "./use-experiments";

/** What may run through the wall, and how thick such a thing usually is, cm: a post, a floor slab, a steel plate. */
const BRIDGES: readonly Bridge[] = ["concrete", "steel", "wood", "none"];
const USUAL_CM = { wood: 6, concrete: 20, steel: 1 } as const;
/** The preview: the wool grows from 5 to 40 cm, 5 cm a second, then rests. */
const PREVIEW = { from_cm: 5, cm_s: 5, loop_s: 9.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The temperatures and the figures of a wall, worked out once for each. */
function useWall(wall: Wall) {
  return useMemo(() => {
    const shown = field(wall);
    return { shown, figures: figures(wall, shown) };
  }, [wall]);
}

/** The wall a check case asks for, over the reader's. */
function wallFrom(current: Wall, setting: CheckSetting): Wall {
  const n = (key: Exclude<keyof Wall, "bridge">) => settingNumber(setting, key, current[key]);
  return {
    wool_cm: n("wool_cm"),
    bridge: BRIDGES.find((bridge) => bridge === setting.bridge) ?? current.bridge,
    width_cm: n("width_cm"),
    outside_c: n("outside_c"),
    inside_c: n("inside_c"),
    humidity: n("humidity"),
  };
}

/**
 * Heat finds the gap (`experiments.thermalbridge`): an insulated wall cut open, with a slab of concrete, a steel plate or a
 * wooden post through it; its temperatures, what more wool and what a closed gap save, and how cold it is inside. From the
 * browser port (`simulate/thermalbridge.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function ThermalbridgePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.thermalbridge as ThermalbridgeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="thermalbridge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.thermalbridge.at.wall")}</p>
          <p>{t("experiments.thermalbridge.at.gap")}</p>
          <p>{t("experiments.thermalbridge.at.computed")}</p>
        </>
      }
      whatHappens={<ThermalbridgeModel />}
      computed={<ThermalbridgeComputed />}
      sweetSpot={<ThermalbridgeTrick wall={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ThermalbridgePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wool growing round the slab, which stays cold, again and again, for the overview. */
export function ThermalbridgePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.thermalbridge as ThermalbridgeRequest | undefined;
  return start ? <ThermalbridgeLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ThermalbridgeLoop({ start, paused = false }: { start: Wall } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.loop_s));
  // Whole centimetres: a new picture five times a second, not sixty.
  const wool_cm = Math.min(WOOL_CM[1], Math.round(PREVIEW.from_cm + PREVIEW.cm_s * clock));
  const wall = useMemo(() => ({ ...start, wool_cm }), [start, wool_cm]);
  const { shown, figures: found } = useWall(wall);
  return <WallView wall={wall} shown={shown} figures={found} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: which of the two saves more, then how the coldest place inside fares. */
function statusOf(s: Say, wall: Wall, f: WallFigures, locale: string) {
  const n = (v: number) => formatNumber(v, 1, locale);
  const saved = { wool: n(f.wool_saves_w), closing: n(f.closing_saves_w), more: n(-f.closing_saves_w) };
  let help = "wool";
  if (wall.bridge === "none") help = "none";
  else if (f.closing_saves_w < 0) help = "better";
  else if (f.closing_saves_w > f.wool_saves_w) help = "closing";
  let face = "dry";
  if (f.coldest_c <= f.dew_c) face = "wet";
  else if (f.coldest_c <= f.mould_c) face = "damp";
  return `${s(help, saved)} ${s(face, { t: n(f.coldest_c) })}`;
}

/** The wool, the strip, the two airs and the humidity, what is seen and the figures, beside the views. */
function ThermalbridgeControls({
  wall,
  onWall,
  found,
}: {
  wall: Wall;
  onWall: (next: Wall) => void;
  found: WallFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.thermalbridge.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("wool")}
        unit="cm"
        value={wall.wool_cm}
        min={WOOL_CM[0]}
        max={WOOL_CM[1]}
        step={1}
        digits={0}
        marks={[10, 20]}
        onChange={(v) => onWall({ ...wall, wool_cm: clamp(v, WOOL_CM) })}
      />
      <SliderField
        label={p("width")}
        unit="cm"
        value={wall.width_cm}
        min={WIDTH_CM[0]}
        max={WIDTH_CM[1]}
        step={0.1}
        digits={1}
        disabled={wall.bridge === "none"}
        hint={p("width_hint")}
        onChange={(v) => onWall({ ...wall, width_cm: clamp(v, WIDTH_CM) })}
      />
      <SliderField
        label={p("outside")}
        unit="°C"
        value={wall.outside_c}
        min={OUTSIDE_C[0]}
        max={OUTSIDE_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onWall({ ...wall, outside_c: clamp(v, OUTSIDE_C) })}
      />
      <SliderField
        label={p("inside")}
        unit="°C"
        value={wall.inside_c}
        min={INSIDE_C[0]}
        max={INSIDE_C[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onWall({ ...wall, inside_c: clamp(v, INSIDE_C) })}
      />
      <SliderField
        label={p("humidity")}
        unit="%"
        value={wall.humidity}
        min={HUMIDITY[0]}
        max={HUMIDITY[1]}
        step={1}
        digits={0}
        hint={p("humidity_hint")}
        onChange={(v) => onWall({ ...wall, humidity: clamp(v, HUMIDITY) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), wall, found, locale)}
      </p>
      <Figures
        tiles={[
          { key: "heat", label: p("heat_tile"), value: found.heat_w, digits: 1, unit: "W" },
          { key: "strips", label: p("strips_tile"), value: found.strips_w, digits: 1, unit: "W" },
          { key: "face_share", label: p("face_share_tile"), value: found.face_share, digits: 1, unit: "%" },
          { key: "heat_share", label: p("heat_share_tile"), value: found.heat_share, digits: 1, unit: "%" },
          { key: "u", label: p("u_tile"), value: found.mean_u, digits: 2, unit: "W/(m²·K)" },
          { key: "psi", label: p("psi_tile"), value: found.psi, digits: 2, unit: "W/(m·K)" },
          { key: "plain_face", label: p("plain_face_tile"), value: found.plain_face_c, digits: 1, unit: "°C" },
          { key: "damp", label: p("damp_tile"), value: found.face_humidity, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function ThermalbridgePlay({ start }: { start: Wall }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [wall, setWall] = useState<Wall>(start);
  const { shown, figures: found } = useWall(wall);

  // A check case's "Set it up": its wall and its two airs.
  useCheckSetting("thermalbridge", (setting) => {
    setWall(wallFrom(wall, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.thermalbridge.play.${key}`, o);
  const pick = (bridge: Bridge) =>
    setWall({ ...wall, bridge, width_cm: bridge === "none" ? wall.width_cm : USUAL_CM[bridge] });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={wall.wool_cm + MORE_CM > WOOL_CM[1]}
            onClick={() => setWall({ ...wall, wool_cm: wall.wool_cm + MORE_CM })}
          >
            {p("more", { cm: formatNumber(MORE_CM, 0, locale) })}
          </Button>
          <Button size="sm" disabled={wall.bridge === "none"} onClick={() => pick("none")}>
            {p("close")}
          </Button>
          <RestartButton onClick={() => setWall(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("bridge")}
            labelPlacement="above"
            size="sm"
            value={wall.bridge}
            onChange={pick}
            options={BRIDGES.map((bridge) => ({ value: bridge, label: p(`bridges.${bridge}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <WallView wall={wall} shown={shown} figures={found} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HelpView figures={found} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.thermalbridge.help.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <FaceView wall={wall} shown={shown} figures={found} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.thermalbridge.face.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ThermalbridgeControls wall={wall} onWall={setWall} found={found} />
        </div>
      </div>
    </WidgetCard>
  );
}

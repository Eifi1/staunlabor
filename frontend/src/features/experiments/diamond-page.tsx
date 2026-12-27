import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DiamondRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/diamond";
import { DiamondComputed, DiamondModel, DiamondTrick } from "./diamond-sections";
import { CrystalView, MOST_PULL } from "./diamond-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CUTS,
  figures,
  isDiamond,
  SHEETS,
  SHEETS_PM,
  type CarbonFigures,
  type Cut,
  type Piece,
} from "./simulate/diamond";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How far the piece is turned at first and at most, degrees. */
const TURN = { start: 20, most: 90 } as const;
/** The preview: a piece parts and closes in so many seconds, graphite and diamond by turns. */
const PERIOD_S = 6;
const SHOW: readonly Cut[] = ["between", "face"];

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The same kind of cut in the other form: the easier of its two, or the harder. */
const OTHER: Record<Cut, Cut> = { between: "face", through: "cube", face: "between", cube: "through" };

/** The piece a check case asks for, over the reader's. */
function pieceFrom(current: Piece, setting: CheckSetting): Piece {
  return {
    cut: CUTS.find((cut) => cut === setting.cut) ?? current.cut,
    sheets_pm: clamp(settingNumber(setting, "sheets_pm", current.sheets_pm), SHEETS[0], SHEETS[1]),
  };
}

/**
 * Pencil or diamond (`experiments.diamond`): a piece of either crystal, cut along a plane and drawn apart, with the bonds that
 * break, from the browser port (`simulate/diamond.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function DiamondPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.diamond as DiamondRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="diamond"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.diamond.at.atoms")}</p>
          <p>{t("experiments.diamond.at.forms")}</p>
          <p>{t("experiments.diamond.at.play")}</p>
        </>
      }
      whatHappens={<DiamondModel />}
      computed={<DiamondComputed />}
      sweetSpot={<DiamondTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DiamondPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Graphite and diamond by turns, each drawn apart and closed again, for the overview. */
export function DiamondPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data ? <DiamondShow paused={paused} /> : <PreviewPending />;
}

function DiamondShow({ paused }: PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((now) => now + dt));
  const cut = SHOW[Math.floor(clock / PERIOD_S) % SHOW.length];
  const shown = useMemo(() => figures({ cut, sheets_pm: SHEETS_PM }), [cut]);
  const pull = (MOST_PULL / 2) * (1 - Math.cos((2 * Math.PI * clock) / PERIOD_S));
  return <CrystalView shown={shown} pull={pull} turn={TURN.start} />;
}

/** The hold between the sheets is small and has two digits, the cuts through bonds one, as in the text and the bars. */
const energyDigits = (cut: Cut) => (cut === "between" ? 2 : 1);

/** What pressed or parted sheets do to graphite's density, as a key of `play.status`. */
function pressedAs(sheets: number, level: number): string {
  if (level / sheets > 1.01) return "denser";
  if (level / sheets > 0.99) return "level";
  return sheets < SHEETS_PM ? "pressed" : "apart";
}

/** What the cut breaks and what that takes, in words. */
function DiamondStatus({ piece, shown }: { piece: Piece; shown: CarbonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string>) => t(`experiments.diamond.play.status.${key}`, o);
  const said =
    shown.energy === null || shown.times === null
      ? s(pressedAs(piece.sheets_pm, shown.level_pm), { density: formatNumber(shown.density, 2, locale) })
      : s(piece.cut, {
          energy: formatNumber(shown.energy, energyDigits(piece.cut), locale),
          bonds: formatNumber(shown.crossing, 1, locale),
          times: formatNumber(shown.times, 0, locale),
        });
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {said}
    </p>
  );
}

/** The crystal and its cut as buttons, then the sliders; the sheets' distance only where there are sheets. */
function DiamondControls({
  piece,
  onPiece,
  pull,
  onPull,
  turn,
  onTurn,
}: {
  piece: Piece;
  onPiece: (p: Piece) => void;
  pull: number;
  onPull: (v: number) => void;
  turn: number;
  onTurn: (v: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.diamond.play.${key}`);
  const diamond = isDiamond(piece.cut);
  const form = diamond ? "diamond" : "graphite";
  return (
    <>
      <ToggleGroup
        label={p("form")}
        labelPlacement="above"
        size="sm"
        value={form}
        onChange={(v: string) => (v === form ? undefined : onPiece({ ...piece, cut: OTHER[piece.cut] }))}
        options={(["graphite", "diamond"] as const).map((key) => ({ value: key, label: p(`forms.${key}`) }))}
      />
      <ToggleGroup
        label={p("cut")}
        labelPlacement="above"
        size="sm"
        value={piece.cut}
        onChange={(v: string) => onPiece({ ...piece, cut: CUTS.find((cut) => cut === v) ?? piece.cut })}
        options={CUTS.filter((cut) => isDiamond(cut) === diamond).map((cut) => ({
          value: cut,
          label: p(`cuts.${cut}`),
        }))}
      />
      <SliderField
        label={p("pull")}
        unit="pm"
        value={pull}
        min={0}
        max={MOST_PULL}
        step={5}
        digits={0}
        hint={p("pull_hint")}
        onChange={(v) => onPull(clamp(v, 0, MOST_PULL))}
      />
      {!diamond && (
        <SliderField
          label={p("sheets")}
          unit="pm"
          value={piece.sheets_pm}
          min={SHEETS[0]}
          max={SHEETS[1]}
          step={1}
          digits={0}
          marks={[SHEETS_PM]}
          hint={p("sheets_hint")}
          onChange={(v) => onPiece({ ...piece, sheets_pm: clamp(v, SHEETS[0], SHEETS[1]) })}
        />
      )}
      <SliderField
        label={p("turn")}
        unit="°"
        value={turn}
        min={-TURN.most}
        max={TURN.most}
        step={1}
        digits={0}
        onChange={(v) => onTurn(clamp(v, -TURN.most, TURN.most))}
      />
    </>
  );
}

function DiamondPlay({ start }: { start: Piece }) {
  const { t } = useTranslation();
  const [piece, setPiece] = useState(start);
  const [pull, setPull] = useState(0);
  const [turn, setTurn] = useState<number>(TURN.start);
  const shown = useMemo(() => figures(piece), [piece]);

  // A check case's "Set it up": its cut, the piece still whole.
  useCheckSetting("diamond", (setting) => {
    setPiece(pieceFrom(piece, setting));
    setPull(0);
    return true;
  });

  const p = (key: string) => t(`experiments.diamond.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CrystalView shown={shown} pull={pull} turn={turn} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DiamondControls piece={piece} onPiece={setPiece} pull={pull} onPull={setPull} turn={turn} onTurn={setTurn} />
          <DiamondStatus piece={piece} shown={shown} />
          <Figures
            tiles={[
              { key: "neighbours", label: p("neighbours_tile"), value: shown.neighbours, digits: 0 },
              { key: "bond", label: p("bond_tile"), value: shown.bond_pm, digits: 0, unit: "pm" },
              {
                key: "worth",
                label: p("worth_tile"),
                value: shown.bond_kj,
                digits: 0,
                unit: "kJ/mol",
                note: p("worth_note"),
              },
              { key: "density", label: p("density_tile"), value: shown.density, digits: 2, unit: "g/cm³" },
              { key: "crossing", label: p("crossing_tile"), value: shown.crossing, digits: 1, unit: "1/nm²" },
              {
                key: "energy",
                label: p("energy_tile"),
                value: shown.energy,
                digits: energyDigits(piece.cut),
                unit: "J/m²",
                note: shown.energy === null ? p("energy_unknown") : undefined,
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

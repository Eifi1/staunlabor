import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/leonardo";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { LeonardoComputed, LeonardoModel, LeonardoTrick } from "./leonardo-sections";
import { SideView, TopView, clamp, deg } from "./leonardo-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FEWEST_CROSSBARS,
  GRIP_DRY,
  HEAVIEST_WALKER_KG,
  LONGEST_M,
  SHORTEST_M,
  THICKEST_M,
  THINNEST_M,
  WOOD_KG_M3,
  forces,
  geometry,
  makeBridge,
  mostCrossbars,
  type Bridge,
} from "./simulate/leonardo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's thickest stick, a share of its length: thicker still, the arch
 *  bends so sharply that three crossbars already pass a half circle. */
const THICK_SHARE = 0.08;
/** The preview's walk from bank to bank and back, seconds. */
const PREVIEW_WALK_S = 10;

/** The thickest stick the page offers for a length. */
const thickest = (lengthM: number) => Math.min(THICKEST_M, THICK_SHARE * lengthM);

/** A bridge kept buildable: the thickness within the page's share, the crossbars within the half circle. */
function buildable(b: Bridge): Bridge {
  const length_m = clamp(b.length_m, SHORTEST_M, LONGEST_M);
  const thickness_m = clamp(b.thickness_m, THINNEST_M, thickest(length_m));
  const crossbars = clamp(Math.round(b.crossbars), FEWEST_CROSSBARS, mostCrossbars(length_m, thickness_m));
  return makeBridge({ ...b, length_m, thickness_m, crossbars });
}

/** The bridge a check case's setting asks for: all of it. */
function bridgeOf(current: Bridge, setting: CheckSetting): Bridge {
  return makeBridge({
    crossbars: Math.round(settingNumber(setting, "crossbars", current.crossbars)),
    length_m: settingNumber(setting, "length_m", current.length_m),
    thickness_m: settingNumber(setting, "thickness_m", current.thickness_m),
    wood_kg_m3: settingNumber(setting, "wood_kg_m3", current.wood_kg_m3),
    walker_kg: settingNumber(setting, "walker_kg", current.walker_kg),
    walker_at: settingNumber(setting, "walker_at", current.walker_at),
  });
}

/** The largest bridge of these sticks that holds on rough dry wood with the
 *  walker in the middle, and the widest the half circle allows. */
function limits(b: Bridge): { holds: number; holdsSpan: number; most: number; mostSpan: number } {
  const most = mostCrossbars(b.length_m, b.thickness_m);
  let holds = 0;
  let holdsSpan = 0;
  for (let n = FEWEST_CROSSBARS; n <= most; n++) {
    const next = makeBridge({ ...b, crossbars: n, walker_at: 0 });
    if (forces(next).needed_grip > GRIP_DRY[1]) break;
    holds = n;
    holdsSpan = geometry(next).span_m;
  }
  return { holds, holdsSpan, most, mostSpan: geometry(makeBridge({ ...b, crossbars: most, walker_at: 0 })).span_m };
}

/**
 * Leonardo's bridge (`experiments.leonardo`): equal sticks woven into an arch
 * that carries a walker, the forces from the browser port
 * (`simulate/leonardo.ts`, held to the engine by `simulate.test.ts`). No
 * route: the bridge comes with the defaults.
 */
export function LeonardoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leonardo;
  const [chosen, setBuild] = useState<Bridge | null>(null);
  const build: Bridge | null = chosen ?? (start ? makeBridge(start) : null);
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="leonardo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.leonardo.at.bridge")}</p>
          <p>{t("experiments.leonardo.at.build")}</p>
          <p>{t("experiments.leonardo.at.drawn")}</p>
        </>
      }
      whatHappens={<LeonardoModel build={build} />}
      computed={<LeonardoComputed />}
      sweetSpot={
        build ? <LeonardoTrick build={build} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LeonardoPlay build={build} onBuild={setBuild} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The page's bridge with the walker crossing it, bank to bank and back. */
export function LeonardoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.leonardo;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((s) => s + dt));
  if (!start) return <PreviewPending />;
  const at = -0.9 * Math.cos((2 * Math.PI * time) / PREVIEW_WALK_S);
  return <LeonardoPlay build={makeBridge({ ...start, walker_at: at })} preview paused={paused} />;
}

function LeonardoPlay({
  build,
  onBuild,
  held,
  preview = false,
}: {
  build: Bridge;
  onBuild?: (next: Bridge) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const g = useMemo(() => geometry(build), [build]);
  const f = useMemo(() => forces(build), [build]);
  const { crossbars, length_m, thickness_m, wood_kg_m3, walker_kg } = build;
  // Up to fifteen solves, so not again with every step of the walker: it stands in the middle for them.
  const limit = useMemo(
    () => (preview ? null : limits({ crossbars, length_m, thickness_m, wood_kg_m3, walker_kg, walker_at: 0 })),
    [preview, crossbars, length_m, thickness_m, wood_kg_m3, walker_kg],
  );
  const change = (next: Partial<Bridge>) => onBuild?.(buildable({ ...build, ...next }));

  // A check case's "Set it up": the whole bridge and the walker.
  useCheckSetting("leonardo", (setting) => {
    if (preview) return false;
    const next = bridgeOf(build, setting);
    if (!sameBuild(next, build)) onBuild?.(next);
    return true;
  });

  const side = <SideView bridge={build} g={g} f={f} onWalk={preview ? undefined : (at) => change({ walker_at: at })} />;
  if (preview || !limit) return side;

  const most = mostCrossbars(build.length_m, build.thickness_m);
  const grip = formatNumber(f.needed_grip, 2, locale);
  const status =
    f.verdict === "apart"
      ? t("experiments.leonardo.play.apart")
      : t(`experiments.leonardo.play.${f.verdict}`, {
          grip,
          low: formatNumber(GRIP_DRY[0], 2, locale),
          high: formatNumber(GRIP_DRY[1], 2, locale),
        });
  const tiles: Tile[] = [
    { key: "span", label: t("experiments.leonardo.figures.span"), value: g.span_m, digits: 2, unit: "m" },
    { key: "height", label: t("experiments.leonardo.figures.height"), value: g.height_m, digits: 2, unit: "m" },
    { key: "kink", label: t("experiments.leonardo.figures.kink"), value: deg(g.kink_rad), digits: 1, unit: "°" },
    {
      key: "wood",
      label: t("experiments.leonardo.figures.wood"),
      value: g.sticks * g.stick_kg,
      digits: 1,
      unit: "kg",
    },
    {
      key: "grip",
      label: t("experiments.leonardo.figures.grip"),
      value: Number.isFinite(f.needed_grip) ? f.needed_grip : null,
      digits: 2,
      tone: f.needed_grip > GRIP_DRY[1] ? "warning" : undefined,
      note: f.needed_grip > GRIP_DRY[1] ? t("experiments.leonardo.figures.grip_note") : undefined,
    },
    { key: "push", label: t("experiments.leonardo.figures.push"), value: f.left_push_n, digits: 0, unit: "N" },
    {
      key: "strongest",
      label: t("experiments.leonardo.figures.strongest"),
      value: Math.max(...f.normal_n),
      digits: 0,
      unit: "N",
    },
  ];
  return (
    <WidgetCard title={t("experiments.leonardo.play.title")} hint={t("experiments.leonardo.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {side}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leonardo.play.caption")}
            </figcaption>
          </figure>
          <p
            className={`text-sm font-medium ${f.verdict === "slips" || f.verdict === "apart" ? "text-danger" : "text-primary"}`}
            role="status"
          >
            {status}
          </p>
          <figure className="space-y-1">
            <TopView bridge={build} g={g} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leonardo.play.top_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.leonardo.play.sticks")}
            unit=""
            value={3 * build.crossbars}
            min={3 * FEWEST_CROSSBARS}
            max={3 * Math.max(most, FEWEST_CROSSBARS + 1)}
            step={3}
            digits={0}
            hint={t("experiments.leonardo.play.sticks_hint")}
            onChange={(v) => {
              change({ crossbars: Math.round(v / 3) });
              held?.show();
            }}
          />
          <SliderField
            label={t("experiments.leonardo.play.length")}
            unit="m"
            value={build.length_m}
            min={SHORTEST_M}
            max={LONGEST_M}
            step={0.01}
            digits={2}
            hint={t("experiments.leonardo.play.length_hint")}
            onChange={(v) => change({ length_m: v })}
          />
          <SliderField
            label={t("experiments.leonardo.play.thickness")}
            unit="cm"
            value={build.thickness_m * 100}
            min={THINNEST_M * 100}
            max={thickest(build.length_m) * 100}
            step={0.05}
            digits={2}
            hint={t("experiments.leonardo.play.thickness_hint")}
            onChange={(v) => change({ thickness_m: v / 100 })}
          />
          <SliderField
            label={t("experiments.leonardo.play.walker")}
            unit="kg"
            value={build.walker_kg}
            min={0}
            max={HEAVIEST_WALKER_KG}
            step={1}
            digits={0}
            hint={t("experiments.leonardo.play.walker_hint")}
            onChange={(v) => change({ walker_kg: v })}
          />
          <ToggleGroup
            label={t("experiments.leonardo.play.weight")}
            labelPlacement="above"
            size="sm"
            value={build.wood_kg_m3 > 0 ? "with" : "without"}
            onChange={(v: "with" | "without") => change({ wood_kg_m3: v === "with" ? WOOD_KG_M3 : 0 })}
            options={(["with", "without"] as const).map((v) => ({
              value: v,
              label: t(`experiments.leonardo.play.weights.${v}`),
            }))}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">
                {limit.holds === 0
                  ? t("experiments.leonardo.play.limit_none", { high: formatNumber(GRIP_DRY[1], 2, locale) })
                  : t(`experiments.leonardo.play.${limit.holds === limit.most ? "limit_all" : "limit"}`, {
                      sticks: 3 * limit.holds,
                      span: formatNumber(limit.holdsSpan, 2, locale),
                      most: 3 * limit.most,
                      widest: formatNumber(limit.mostSpan, 2, locale),
                    })}
              </p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

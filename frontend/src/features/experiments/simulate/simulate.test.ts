/**
 * The experiments' browser simulations against the engine they were ported from.
 *
 * `engine-cases.json` is the engine's own answer to a handful of cases, written
 * by `scripts/write-experiments-cases.py` and held to the engine by the
 * backend's `test_experiments_browser.py`; here the port runs the same cases
 * and must land on the same numbers — every figure, every name, and a thinned
 * copy of every curve — to a part in 10⁹ (the last bit of
 * a `pow` or a `cos`, which V8 and glibc are free to round differently).
 *
 * Then what a page does that a replay does not: step the ball by the hand's
 * acceleration frame by frame, and step the car by the buttons as held — each
 * the same arithmetic as the replay, which the last two tests show by driving
 * the frame paths with the replay's own inputs.
 */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import cases from "./engine-cases.json";
import * as adder from "./adder";
import * as atomclock from "./atomclock";
import * as ammonia from "./ammonia";
import * as camera from "./camera";
import * as glowstick from "./glowstick";
import * as mobius from "./mobius";
import * as sugarlight from "./sugarlight";
import * as photonkey from "./photonkey";
import * as primes from "./primes";
import * as queue from "./queue";
import * as jam from "./jam";
import * as queens from "./queens";
import * as halving from "./halving";
import * as bridges from "./bridges";
import * as babble from "./babble";
import * as balmer from "./balmer";
import * as barcode from "./barcode";
import * as pixels from "./pixels";
import * as flock from "./flock";
import * as truss from "./truss";
import * as turing from "./turing";
import * as entangled from "./entangled";
import * as enzyme from "./enzyme";
import * as copies from "./copies";
import * as peas from "./peas";
import * as moth from "./moth";
import * as geyser from "./geyser";
import * as cellar from "./cellar";
import * as raindrop from "./raindrop";
import * as avalanche from "./avalanche";
import * as lows from "./lows";
import * as fourcolours from "./fourcolours";
import * as thunder from "./thunder";
import * as core from "./core";
import * as cannon from "./cannon";
import * as chaos from "./chaos";
import * as differential from "./differential";
import * as eclipse from "./eclipse";
import * as diver from "./diver";
import * as ship from "./ship";
import * as colour from "./colour";
import * as rainbow from "./rainbow";
import * as sky from "./sky";
import * as slits from "./slits";
import * as polarizer from "./polarizer";
import * as contact from "./contact";
import * as coffee from "./coffee";
import * as jet from "./jet";
import * as beats from "./beats";
import * as doppler from "./doppler";
import * as buckling from "./buckling";
import * as cage from "./cage";
import * as stirling from "./stirling";
import * as strobe from "./strobe";
import * as pulfrich from "./pulfrich";
import * as pulleys from "./pulleys";
import * as moire from "./moire";
import * as unstir from "./unstir";
import * as convection from "./convection";
import * as wheels from "./wheels";
import * as rollers from "./rollers";
import * as slot from "./slot";
import * as coil from "./coil";
import * as shared from "./constants";
import * as numerics from "./numerics";
import { TO_DEG, TO_RAD, roundHalfEven } from "./python";
import * as cone from "./cone";
import * as coriolis from "./coriolis";
import * as coupled from "./coupled";
import * as cradle from "./cradle";
import * as well from "./well";
import * as resonance from "./resonance";
import * as gyroscope from "./gyroscope";
import * as arch from "./arch";
import * as bounce from "./bounce";
import * as lensing from "./lensing";
import * as levitation from "./levitation";
import * as circuit from "./circuit";
import * as vessel from "./vessel";
import * as leidenfrost from "./leidenfrost";
import * as chladni from "./chladni";
import * as electrolysis from "./electrolysis";
import * as electrons from "./electrons";
import * as elephant from "./elephant";
import * as film from "./film";
import * as foucault from "./foucault";
import * as galton from "./galton";
import * as needle from "./needle";
import * as brownian from "./brownian";
import * as decay from "./decay";
import * as dice from "./dice";
import * as snake from "./snake";
import * as forest from "./forest";
import * as bat from "./bat";
import * as waggle from "./waggle";
import * as wander from "./wander";
import * as mirage from "./mirage";
import * as caustic from "./caustic";
import * as kaleidoscope from "./kaleidoscope";
import * as harmonograph from "./harmonograph";
import * as kapitza from "./kapitza";
import * as kelvin from "./kelvin";
import * as maxwell from "./maxwell";
import * as metronomes from "./metronomes";
import * as overhang from "./overhang";
import * as packing from "./packing";
import * as isomers from "./isomers";
import * as molecules from "./molecules";
import * as orbitals from "./orbitals";
import * as parabola from "./parabola";
import * as peg from "./peg";
import * as gears from "./gears";
import * as damper from "./damper";
import * as washboard from "./washboard";
import * as microwave from "./microwave";
import * as silence from "./silence";
import * as waterfall from "./waterfall";
import * as phi from "./phi";
import * as transistor from "./transistor";
import * as periodic from "./periodic";
import * as mri from "./mri";
import * as hologram from "./hologram";
import * as sodium from "./sodium";
import * as lock from "./lock";
import * as lung from "./lung";
import * as planetary from "./planetary";
import * as strider from "./strider";
import * as sewing from "./sewing";
import * as press from "./press";
import * as pendulum from "./pendulum";
import * as pit from "./pit";
import * as platform from "./platform";
import * as plates from "./plates";
import * as smoke from "./smoke";
import * as sphere from "./sphere";
import * as slinky from "./slinky";
import * as orbit from "./orbit";
import * as reaction from "./reaction";
import * as ring from "./ring";
import * as beam from "./beam";
import * as inductor from "./inductor";
import * as lasso from "./lasso";
import * as rocket from "./rocket";
import * as oloid from "./oloid";
import * as waterBell from "./bell";
// Not `window`: the name would hide the browser's own in this module.
import * as skyWindow from "./window";
import * as eulerDisk from "./disk";
import * as spring from "./spring";
import * as string from "./string";
import * as rubens from "./rubens";
import * as glass from "./glass";
import * as shepard from "./shepard";
import * as siren from "./siren";
import * as theremin from "./theremin";
import * as whisper from "./whisper";
import * as rijke from "./rijke";
import * as waterwheel from "./waterwheel";
import * as wave from "./wave";
import * as mozart from "./mozart";
import * as swivel from "./swivel";
import * as forks from "./forks";
import * as dance from "./dance";
import * as pi from "./pi";
import * as mill from "./mill";
import * as leonardo from "./leonardo";
import * as pluck from "./pluck";
import * as drum from "./drum";
import * as terrella from "./terrella";
import * as trapezoid from "./trapezoid";
import * as room from "./room";
import * as pipes from "./pipes";
import * as thermal from "./thermal";
import * as bicycle from "./bicycle";
import * as cartpole from "./cartpole";
import * as cartpoleRun from "./cartpole-run";
import * as cartpoleSwing from "./cartpole-swing";
import * as moon from "./moon";
import * as sinking from "./sinking";
import * as doors from "./doors";
import * as album from "./album";
import * as guess from "./guess";
import * as egg from "./egg";
import * as blindspot from "./blindspot";
import * as ice from "./ice";
import * as hose from "./hose";
import * as ferrofluid from "./ferrofluid";
import * as mask from "./mask";
import * as billiards from "./billiards";
import * as ramp from "./ramp";
import * as front from "./front";
import * as launcher from "./launcher";
import * as compass from "./compass";
import * as tiles from "./tiles";
import * as chill from "./chill";
import * as shadows from "./shadows";
import * as teacup from "./teacup";
import * as rattleback from "./rattleback";
import * as cloud from "./cloud";
import * as sundial from "./sundial";
import * as hermann from "./hermann";
import * as echo from "./echo";
import * as ink from "./ink";
import * as superconductor from "./superconductor";
import * as bird from "./bird";
import * as coins from "./coins";
import * as depth from "./depth";
import * as tornado from "./tornado";
import * as birthday from "./birthday";
import * as vowels from "./vowels";
import * as penrose from "./penrose";
import * as couette from "./couette";
import * as tuningfork from "./tuningfork";
import * as wing from "./wing";
import * as windturbine from "./windturbine";
import * as xylophone from "./xylophone";
import * as graphite from "./graphite";
import * as caesar from "./caesar";
import * as voltaic from "./voltaic";
import * as rust from "./rust";
import * as vortex from "./vortex";
import * as magdeburg from "./magdeburg";
import * as feel from "./feel";
import * as stack from "./stack";
import * as shares from "./shares";
import * as tablecloth from "./tablecloth";
import * as pedal from "./pedal";
import * as dcMachine from "./dc-machine";
import * as pupil from "./pupil";
import * as hotspot from "./hotspot";
import * as solar from "./solar";
import * as conics from "./conics";
import * as tree from "./tree";
import * as triangles from "./triangles";
import * as hover from "./hover";
import * as chain from "./chain";
import * as wire from "./wire";
import * as whirl from "./whirl";
import * as drain from "./drain";
import * as arcs from "./arcs";
import * as piston from "./piston";
import * as ballistic from "./ballistic";
import * as dilemma from "./dilemma";
import * as bucket from "./bucket";
import * as bottles from "./bottles";
import * as rupert from "./rupert";
import * as bubbles from "./bubbles";
import * as heatpack from "./heatpack";
import * as vacuum from "./vacuum";
import * as jump from "./jump";
import * as cylinder from "./cylinder";
import * as faraday from "./faraday";
import * as rings from "./rings";
import * as goggles from "./goggles";
import * as spark from "./spark";
import * as pumping from "./pumping";
import * as loop from "./loop";
import * as racket from "./racket";
import * as tippe from "./tippe";
import * as blocks from "./blocks";
import * as capstan from "./capstan";
import * as girder from "./girder";
import * as runs from "./runs";
import * as parrondo from "./parrondo";
import * as bimetal from "./bimetal";
import * as acoustic from "./acoustic";
import * as catseye from "./catseye";
import * as stairs from "./stairs";
import * as secretary from "./secretary";
import * as wobbly from "./table";
import * as benford from "./benford";
import * as benfordLists from "./benford-lists";
import * as spar from "./spar";
import * as cloak from "./cloak";
import * as rubber from "./rubber";
import * as curie from "./curie";
import * as homopolar from "./homopolar";
import * as bungee from "./bungee";
import * as clutch from "./clutch";
import * as scale from "./scale";
import * as cat from "./cat";
import * as escapement from "./escapement";
import * as stone from "./stone";
import * as ram from "./ram";
import * as bone from "./bone";
import * as photometer from "./photometer";
import * as tensegrity from "./tensegrity";
import * as tension from "./tension";
import * as predator from "./predator";
import * as epidemic from "./epidemic";
import * as compost from "./compost";
import * as heart from "./heart";
import * as nerve from "./nerve";
import * as ants from "./ants";
import * as scaling from "./scaling";
import * as zebra from "./zebra";
import * as tides from "./tides";
import * as touch from "./touch";
import * as phases from "./phases";
import * as greenhouse from "./greenhouse";
import * as seasons from "./seasons";
import * as quake from "./quake";
import * as sorting from "./sorting";
import * as conway from "./conway";
import * as lights from "./lights";
import * as mountain from "./mountain";
import * as hanoi from "./hanoi";
import * as entropy from "./entropy";
import * as hamming from "./hamming";
import * as keys from "./keys";
import * as eratosthenes from "./eratosthenes";
import * as perceptron from "./perceptron";
import * as salesman from "./salesman";
import * as surfer from "./surfer";
import * as drift from "./drift";
import * as sunflower from "./sunflower";
import * as sleep from "./sleep";
import * as eye from "./eye";
import * as hawaii from "./hawaii";
import * as retrograde from "./retrograde";
import * as hubble from "./hubble";
import * as matching from "./matching";
import * as seats from "./seats";
import * as tunnel from "./tunnel";
import * as yeast from "./yeast";
import * as oxygen from "./oxygen";
import * as dose from "./dose";
import * as parallax from "./parallax";
import * as transit from "./transit";
import * as tsunami from "./tsunami";
import * as glacier from "./glacier";
import * as iceberg from "./iceberg";
import * as carbon from "./carbon";
import * as carbonCurve from "./carbon-curve";
import * as photoeffect from "./photoeffect";
import * as goldfoil from "./goldfoil";
import * as laser from "./laser";
import * as spin from "./spin";
import * as saltice from "./saltice";
import * as sandpile from "./sandpile";
import * as shielding from "./shielding";
import * as still from "./still";
import * as radon from "./radon";
import * as titration from "./titration";
import * as soap from "./soap";
import * as osmosis from "./osmosis";
import * as soda from "./soda";
import * as limescale from "./limescale";
import * as polymer from "./polymer";
import * as candle from "./candle";
import * as chromatography from "./chromatography";
import * as quantumdot from "./quantumdot";
import * as reactor from "./reactor";
import * as binding from "./binding";
import * as iontrap from "./iontrap";
import * as bragg from "./bragg";
import * as breath from "./breath";
import * as brakes from "./brakes";
import * as airbag from "./airbag";
import * as buffer from "./buffer";
import * as ozone from "./ozone";
import * as oilfilm from "./oilfilm";
import * as glow from "./glow";
import * as gomboc from "./gomboc";
import * as honeycomb from "./honeycomb";
import * as telescope from "./telescope";
import * as hulahoop from "./hulahoop";
import * as hourglass from "./hourglass";
import * as staging from "./staging";
import * as heatpump from "./heatpump";
import * as golfball from "./golfball";
import * as boomerang from "./boomerang";
import * as bow from "./bow";
import * as muscle from "./muscle";
import * as dominoes from "./dominoes";
import * as slingshot from "./slingshot";
import * as areas from "./areas";
import * as stroop from "./stroop";
import * as weber from "./weber";
import * as choice from "./choice";
import * as reverb from "./reverb";
import * as afterimage from "./afterimage";
import * as linkage from "./linkage";
import * as lithium from "./lithium";
import * as petrolEngine from "./engine";
import * as flywheel from "./flywheel";
import * as uncertainty from "./uncertainty";
import * as governor from "./governor";
import * as trebuchet from "./trebuchet";
import * as mains from "./mains";
import * as rotor from "./rotor";
import * as gyrocompass from "./gyrocompass";
import * as worldmap from "./worldmap";
import * as worldmapOutlines from "./worldmap-outlines";
import * as shower from "./shower";
import * as powerline from "./powerline";
import * as gps from "./gps";
import * as reservoir from "./reservoir";
import * as resistance from "./resistance";
import * as temperament from "./temperament";
import * as timbre from "./timbre";
import * as lightsail from "./lightsail";
import * as oximeter from "./oximeter";
import * as fusion from "./fusion";
import * as moonbrake from "./moonbrake";
import * as masking from "./masking";
import * as decibel from "./decibel";
import * as maze from "./maze";
import * as nim from "./nim";
import * as locate from "./locate";
import * as nuclideMasses from "./nuclide-masses";
import * as zip from "./zip";
import * as codon from "./codon";
import * as impossible from "./impossible";
import * as boom from "./boom";
import * as samegrey from "./samegrey";
import * as pulsar from "./pulsar";
import * as cruising from "./cruising";
import * as sail from "./sail";
import * as precession from "./precession";
import * as iceage from "./iceage";
import * as iceageSeries from "./iceage-series";
import * as sweetspot from "./sweetspot";
import * as massspec from "./massspec";
import * as positron from "./positron";
import * as roche from "./roche";
import * as transformer from "./transformer";
import * as descent from "./descent";
import * as quartz from "./quartz";
import * as snowflake from "./snowflake";
import * as siphon from "./siphon";
import * as regression from "./regression";
import * as thermos from "./thermos";

interface Thinned {
  length: number;
  at: number[];
  values: number[];
}

/** By its own keys: `"at" in []` and `"values" in []` are true of every array. */
const isThinned = (value: unknown): value is Thinned =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).sort().join() === "at,length,values";

const close = (a: number, b: number, scale = 0) =>
  Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), scale) + 1e-300;

/** A number (or a name) the engine answered, where it stands, the port's
 *  value there, and the scale of the curve it is a point of (0 off a curve). */
interface Leaf {
  where: string;
  engine: unknown;
  port: unknown;
  scale: number;
}

/** The engine's answer and the port's walked together: every leaf to
 *  compare, and every place the two differ in shape (a missing key, a curve
 *  of another length), which no leaf can show. One walk for `differences` and
 *  `worst`, so a curve is scaled the same way in both. */
function compared(engine: unknown, port: unknown): { leaves: Leaf[]; shape: string[] } {
  const leaves: Leaf[] = [];
  const shape: string[] = [];
  const walk = (e: unknown, p: unknown, where: string) => {
    if (isThinned(e)) {
      if (!Array.isArray(p)) return void shape.push(`${where}: not a curve here`);
      if (p.length !== e.length) return void shape.push(`${where}: ${p.length} points here, ${e.length} in the engine`);
      const scale = Math.max(...e.values.map(Math.abs));
      e.at.forEach((i, k) => leaves.push({ where: `${where}[${i}]`, engine: e.values[k], port: p[i], scale }));
    } else if (Array.isArray(e)) {
      if (!Array.isArray(p) || p.length !== e.length)
        return void shape.push(`${where}: ${JSON.stringify(p)?.slice(0, 80)} here`);
      e.forEach((item, i) => walk(item, p[i], `${where}[${i}]`));
    } else if (typeof e === "object" && e !== null) {
      if (typeof p !== "object" || p === null) return void shape.push(`${where}: ${String(p)} here`);
      const a = Object.keys(e).sort();
      const b = Object.keys(p).sort();
      if (a.join() !== b.join())
        return void shape.push(`${where}: keys ${b.join(", ")} here, ${a.join(", ")} in the engine`);
      for (const key of a)
        walk((e as Record<string, unknown>)[key], (p as Record<string, unknown>)[key], `${where}.${key}`);
    } else {
      leaves.push({ where, engine: e, port: p, scale: 0 });
    }
  };
  walk(engine, port, "");
  return { leaves, shape };
}

/** Every place the port and the engine disagree, by path. */
function differences(engine: unknown, port: unknown): string[] {
  const { leaves, shape } = compared(engine, port);
  return [
    ...shape,
    ...leaves.flatMap(({ where, engine: e, port: p, scale }) => {
      const same = typeof e === "number" && typeof p === "number" ? close(p, e, scale) : e === p;
      return same ? [] : [`${where}: ${String(p)} here, ${String(e)} in the engine`];
    }),
  ];
}

/** The largest relative difference over every number the cases compare. */
function worst(engine: unknown, port: unknown): number {
  return compared(engine, port).leaves.reduce(
    (most, { engine: e, port: p, scale }) =>
      typeof e === "number" && typeof p === "number"
        ? Math.max(most, Math.abs(e - p) / Math.max(Math.abs(e), Math.abs(p), scale, 1e-300))
        : most,
    0,
  );
}

/**
 * Every constant the engine wrote for a module against the port's of the
 * same name: the port's own, else the first of the shared modules named
 * after it that has one (`constants.ts`, `numerics.ts`), as the engine's
 * module imports it from `constants.py` or `numerics.py`. Keyed
 * by what the engine wrote, so a constant the engine gains is compared
 * without a line here; one the port does without (it is only the server's)
 * is named in `notPorted`, and stays unported.
 */
function expectEngineConstants(ports: object[], engine: Record<string, unknown>, notPorted: string[] = []) {
  const sources = ports as Record<string, unknown>[];
  for (const [name, value] of Object.entries(engine)) {
    const source = sources.find((s) => name in s);
    if (notPorted.includes(name)) {
      expect(source, `${name} is ported after all: take it out of notPorted`).toBeUndefined();
      continue;
    }
    expect(source, `${name}: not in the port`).toBeDefined();
    expect(differences(value, source![name]), name).toEqual([]);
  }
}

const visitorOf = (v: (typeof cases.coil)[number]["visitor"]): coil.Visitor => {
  if (v === null) return null;
  if (v.kind === "scripted")
    return { kind: "scripted", presses: (v as { presses: unknown }).presses as coil.Scripted["presses"] };
  const rule = v as { window_m: number; late_s: number; reversed: boolean };
  return { kind: "rule", window_m: rule.window_m, late_s: rule.late_s, reversed: rule.reversed };
};

const sphereRun = (c: (typeof cases.sphere)[number]) =>
  sphere.run(
    c.sphere as sphere.SphereParameters,
    c.drive as sphere.Drive,
    c.start_angle_deg,
    c.start_speed_m_s,
    c.step_s,
  );

const coilRun = (c: (typeof cases.coil)[number]) =>
  coil.run(c.exhibit as coil.CoilExhibit, visitorOf(c.visitor), c.duration_s, c.start_x_m, c.start_speed_m_s);

describe("the port", () => {
  it("runs on the engine's constants", () => {
    expectEngineConstants([sphere, shared], cases.constants.sphere);
    expectEngineConstants([coil, shared], cases.constants.coil);
  });

  it.each(cases.sphere.map((c) => [c.name, c] as const))("runs the ball as the engine does: %s", (_name, c) => {
    expect(differences(c.run, sphereRun(c))).toEqual([]);
  });

  it.each(cases.coil.map((c) => [c.name, c] as const))("runs the car as the engine does: %s", (_name, c) => {
    expect(differences(c.run, coilRun(c))).toEqual([]);
  });

  it("draws the timing curve as the engine does", () => {
    const t = cases.timing;
    const port = coil.timingCurve(t.exhibit as coil.CoilExhibit, t.speed_m_s, t.lates_s);
    expect(differences(t.points, port)).toEqual([]);
  });

  it("runs on the pit's constants", () => {
    expectEngineConstants([pit, shared], cases.constants.pit);
  });

  // Balls knocking into balls is chaotic: a last bit rounded the other way
  // would part the two runs within a second. So the pit is held to the engine
  // exactly, every number the cases keep, to the end where they lie still.
  it.each(cases.pit.map((c) => [c.name, c] as const))(
    "lands and heaps the balls as the engine does: %s",
    (_name, c) => {
      const ran = pit.run(c.basin, c.radius_m, c.inertia, c.entries);
      expect(differences(c.run, ran)).toEqual([]);
      expect(worst(c.run, ran)).toBe(0);
      expect(ran.still).toBe(true);
    },
  );

  it("agrees with the engine far inside the margin", () => {
    // Not a second assertion of the same thing: the number the docs quote.
    const all = [
      ...cases.sphere.map((c) => worst(c.run, sphereRun(c))),
      ...cases.coil.map((c) => worst(c.run, coilRun(c))),
    ];
    expect(Math.max(...all)).toBeLessThan(1e-9);
  });
});

describe("the cases", () => {
  it("cross every branch the page can reach", () => {
    expect(cases.sphere.some((c) => c.run.left_the_wall)).toBe(true);
    expect(cases.sphere.some((c) => c.drive.path === "line")).toBe(true);
    expect(cases.sphere.some((c) => c.sphere.ball === "hollow")).toBe(true);
    expect(cases.coil.some((c) => c.run.tops > 0 && c.exhibit.coil.turns === 1600)).toBe(true);
    expect(cases.coil.some((c) => c.exhibit.idle === "open")).toBe(true);
    expect(cases.coil.some((c) => c.visitor?.kind === "scripted")).toBe(true);
  });
});

describe("a page's frames", () => {
  it("step the ball by the hand's acceleration exactly as the replay does", () => {
    // The replay's drive, handed to the frame path one step at a time: the
    // acceleration the drive gives at each Runge–Kutta stage. A page hands it
    // the finger's acceleration held over the step instead.
    const s: sphere.SphereParameters = {
      shell_radius_m: 0.2,
      ball_radius_m: 0.02,
      ball: "solid",
      rolling_resistance: 0.005,
    };
    const d: sphere.Drive = { radius_m: 0.02, start_hz: 0.7, end_hz: 2.0, sweep_s: 2.0, hold_s: 0.0, path: "circle" };
    const replay = sphere.run(s, d);
    let y = sphere.startState(s);
    const steps = 2000;
    for (let i = 0; i < steps; i++)
      y = sphere.step(s, (t) => sphere.shellAcceleration(d, t), i * sphere.STEP_S, y, sphere.STEP_S);
    expect(sphere.angleOf(s, y)).toBe(replay.final_angle_deg);
  });

  it("hold a still hand as no hand at all", () => {
    const s: sphere.SphereParameters = {
      shell_radius_m: 0.2,
      ball_radius_m: 0.02,
      ball: "solid",
      rolling_resistance: 0,
    };
    let y = sphere.startState(s, 40.0);
    for (let i = 0; i < 500; i++) y = sphere.handStep(s, y, 0, 0);
    const replay = sphere.run(
      s,
      { radius_m: 0, start_hz: 0, end_hz: 0, sweep_s: 0, hold_s: 0.5, path: "circle" },
      40.0,
    );
    expect(sphere.angleOf(s, y)).toBe(replay.final_angle_deg);
  });

  it("step the car by the buttons as held exactly as the replay does", () => {
    const c = cases.coil.find((k) => k.name === "the rule")!;
    const ex = c.exhibit as coil.CoilExhibit;
    const visitor = visitorOf(c.visitor);
    const sim = coil.start(ex);
    const steps = 5000;
    for (let n = 0; n < steps; n++) {
      const press = coil.pressOf(visitor, n * coil.STEP_S, sim.y[0], sim.y[1], sim.crossedAt);
      coil.frame(ex, sim, press);
    }
    const replay = coil.run(ex, visitor, steps * coil.STEP_S);
    expect(sim.y[0]).toBe(replay.x_m[replay.x_m.length - 1]);
    expect(coil.account(ex, sim)).toEqual(replay.energy);
  });

  it("refuse what the engine refuses", () => {
    const s: sphere.SphereParameters = {
      shell_radius_m: 0.02,
      ball_radius_m: 0.02,
      ball: "solid",
      rolling_resistance: 0,
    };
    expect(() => sphere.run(s, { radius_m: 0, start_hz: 0, end_hz: 1, sweep_s: 0, hold_s: 1, path: "circle" })).toThrow(
      RangeError,
    );
    const ex = cases.coil[0].exhibit as coil.CoilExhibit;
    expect(() => coil.run({ ...ex, supply_v: 0 }, null, 1)).toThrow(RangeError);
    expect(() => coil.run(ex, null, 1, 5.0)).toThrow(RangeError);
  });
});

describe("the platform's port", () => {
  it("runs on the engine's constants", () => {
    expectEngineConstants([platform], cases.constants.platform);
  });

  it.each(cases.platform.map((c) => [c.name, c] as const))("replays %s as the engine does", (_name, c) => {
    const port = platform.run(c.body, c.platform, c.start, c.momentum, c.moves, c.duration_s);
    expect(differences(c.run, port)).toEqual([]);
  });

  it("sums a posture's inertia, part by part, and its pull as the engine does", () => {
    for (const c of cases.inertia) {
      expect(differences(c.inertia, platform.inertia(c.body, c.platform, c.posture))).toEqual([]);
      expect(differences(c.pull_n_at_2pi, platform.pullN(c.body, c.posture, 2 * Math.PI))).toEqual([]);
    }
  });

  it("stops at zero and never turns back", () => {
    expect(platform.frictionStep(0.2, 0.5, 1)).toBe(0);
    expect(platform.frictionStep(-0.2, 0.5, 1)).toBe(0);
    expect(platform.frictionStep(-1, 0.5, 1)).toBe(-0.5);
  });
});

describe("the elephant's port", () => {
  it("runs on the engine's constants", () => {
    // ν is the server's alone: the figures the page fetches (`elephant.py`).
    expectEngineConstants([elephant, shared], cases.constants.elephant, ["NU"]);
  });

  it.each(cases.elephant.map((c) => [c.name, c] as const))("replays %s as the engine does", (_name, c) => {
    expect(differences(c.run, elephant.run(c.elephant, c.moves, c.duration_s))).toEqual([]);
  });

  it("sums the cross-section, pushes the ball and steps it as the engine does, behind the opening too", () => {
    for (const c of cases.elephant_points) {
      expect(differences(c.cover, elephant.cover(c.elephant, c.s_m, c.e_m))).toEqual([]);
      const state = c.state as elephant.State;
      expect(differences(c.acceleration, elephant.acceleration(c.elephant, c.tilt_deg, state))).toEqual([]);
      expect(differences(c.step, elephant.step(c.elephant, c.tilt_deg, state))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const el = cases.elephant[0].elephant;
    expect(() => elephant.run({ ...el, jet: { ...el.jet, opening_m: 0.2 } }, [], 1)).toThrow(/wider than the opening/);
    expect(() => elephant.run({ ...el, ball: { ...el.ball, mass_kg: 0.001 } }, [], 1)).toThrow(/rises on its own/);
    expect(() => elephant.run(el, [], 61)).toThrow(/a run lasts/);
  });
});

describe("the smoke ring's port", () => {
  it("runs on the engine's constants", () => {
    // The press's sampling step is the server's alone: the page samples its own presses.
    expectEngineConstants([smoke], cases.constants.smoke, ["STEP_S"]);
  });

  it.each(cases.smoke.map((c) => [c.name, c] as const))("makes the ring of %s as the engine does", (_name, c) => {
    const exhibit = c.exhibit as smoke.SmokeExhibit;
    const ring = smoke.ringOf(exhibit, c.times, c.depths);
    expect(differences(c.ring, ring)).toEqual([]);
    if (c.flight && "flight_s" in c) {
      expect(differences(c.flight, smoke.flight(exhibit, ring, c.flight_s as number))).toEqual([]);
    }
  });

  it("presses as smoothly as the engine samples a press", () => {
    const c = cases.smoke.find((x) => x.name === "half a second")!;
    expect(
      differences(
        c.depths,
        c.times.map((t) => smoke.pressDepth(0.08, 0.5, t)),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const exhibit = cases.smoke[0].exhibit as smoke.SmokeExhibit;
    expect(() => smoke.ringOf(exhibit, [0, 1], [0, 0.2])).toThrow(/goes down between/);
    expect(() => smoke.ringOf(exhibit, [0], [0])).toThrow(/at least two samples/);
  });
});

describe("the ball cannon's port", () => {
  it("runs on the engine's constants", () => {
    expectEngineConstants([cannon, shared], cases.constants.cannon);
  });

  /** The engine's `drop`, from what the page runs: a `Dropping` ended at
   *  `durationS` and stepped to its end in one go. */
  const dropWhole = (stack: cannon.BallStack, durationS: number) => {
    const dropping = new cannon.Dropping(stack);
    dropping.end(durationS);
    dropping.advance();
    return dropping.result();
  };

  it.each(cases.cannon.map((c) => [c.name, c] as const))("drops %s as the engine does", (_name, c) => {
    const stack = c.stack as cannon.BallStack;
    expect(differences(c.drop, dropWhole(stack, c.duration_s))).toEqual([]);
    expect(differences(c.impact_m_s, cannon.impactSpeed(stack))).toEqual([]);
    expect(differences(c.launch, new cannon.Launching(stack).advance())).toEqual([]);
  });

  // The page computes a drop a slice a frame, the launch first, the drop kept
  // behind it until the launch says when it ends (`cannon-playing.ts`): sliced
  // anyhow, both answer the engine's whole run.
  it.each(cases.cannon.map((c) => [c.name, c] as const))("drops %s in slices as the engine does", (_name, c) => {
    const stack = c.stack as cannon.BallStack;
    const launching = new cannon.Launching(stack);
    const dropping = new cannon.Dropping(stack);
    dropping.end(c.duration_s);
    let up: cannon.Launch | null = null;
    for (let slice = 1; !(up && dropping.done); slice = (slice % 7) + 1) {
      up ??= launching.advance(slice * 3);
      dropping.advance(slice * 5, up ? Infinity : launching.t);
    }
    expect(differences(c.launch, up)).toEqual([]);
    expect(differences(c.drop, dropping.result())).toEqual([]);
  });

  it("ends a sliced drop where it is, but never behind itself", () => {
    const stack = cases.cannon[0].stack as cannon.BallStack;
    const dropping = new cannon.Dropping(stack);
    dropping.advance(101);
    expect(() => dropping.end(0.01)).toThrow(/past that/);
    dropping.end(dropping.runS);
    expect(dropping.done).toBe(true);
    expect(differences(dropWhole(stack, 101 * cannon.STEP_S), dropping.result())).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const stack = cases.cannon[0].stack as cannon.BallStack;
    expect(() => new cannon.Dropping({ ...stack, balls: [] })).toThrow(/one to five/);
    const six = Array.from({ length: 6 }, () => stack.balls[0]);
    expect(() => new cannon.Dropping({ ...stack, balls: six })).toThrow(/one to five/);
    expect(() => new cannon.Launching({ ...stack, balls: six })).toThrow(/one to five/);
    expect(() => new cannon.Dropping({ ...stack, drop_m: 5 })).toThrow(/dropped from/);
    expect(() => new cannon.Launching({ ...stack, youngs_mpa: 1000 })).toThrow(/Young/);
    expect(() => new cannon.Dropping(stack).end(30)).toThrow(/drop lasts/);
  });
});

describe("the pendulum's port", () => {
  it("runs on the engine's constants", () => {
    expectEngineConstants([pendulum, shared, numerics], cases.constants.pendulum);
  });

  it("computes Jacobi's functions as the engine does", () => {
    for (const p of cases.jacobi) expect(differences(p.sncndn, pendulum.jacobi(p.u, p.m))).toEqual([]);
  });

  it("puts the exact pendulum where the engine does, a minute in as well", () => {
    for (const p of cases.pendulum_angles) {
      expect(differences(p.angle_deg, pendulum.angleDeg(p.length_m, p.amplitude_deg, p.t))).toEqual([]);
      expect(differences(p.period_s, pendulum.periodS(p.length_m, p.amplitude_deg))).toEqual([]);
    }
  });

  it.each(cases.swing.map((c) => [c.name, c] as const))("steps %s as the engine does", (_name, c) => {
    const step = "step_s" in c ? c.step_s : undefined;
    const damping = "damping_per_s" in c ? c.damping_per_s : undefined;
    const port = pendulum.swing(c.length_m, c.amplitude_deg, c.duration_s, damping, step);
    expect(differences(c.run, port)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => pendulum.smallPeriodS(0)).toThrow(RangeError);
    expect(() => pendulum.periodFactor(180)).toThrow(RangeError);
    expect(() => pendulum.swing(1, 10, 1000)).toThrow(RangeError);
    expect(() => pendulum.swing(1, 10, 1, -1)).toThrow(RangeError);
    expect(() => pendulum.jacobi(1, 1.5)).toThrow(RangeError);
    expect(() => pendulum.ellipk(1)).toThrow(RangeError);
    expect(() => pendulum.lengthFor(0)).toThrow(RangeError);
    expect(() => pendulum.agm(0, 1)).toThrow(RangeError);
  });
});

describe("the pendulum wave's port", () => {
  it.each(cases.wave.map((c) => [c.name, c] as const))("tunes and lags %s as the engine does", (_name, c) => {
    expect(differences(c.lengths_m, wave.lengthsM(c.wave))).toEqual([]);
    expect(differences(c.lag_deg, wave.lagDeg(c.wave))).toEqual([]);
    expect(differences(c.spread_deg, wave.spreadDeg(c.wave))).toEqual([]);
  });
});

describe("the harmonograph's port", () => {
  it.each(cases.harmonograph.map((c) => [c.name, c] as const))("draws %s as the engine does", (_name, c) => {
    const h = c.h as harmonograph.Harmonograph;
    expect(differences(c.start, [harmonograph.start(h.pen), harmonograph.start(h.board)])).toEqual([]);
    expect(differences(c.figures, harmonograph.figures(h))).toEqual([]);
    expect(differences(c.run, harmonograph.draw(h, c.duration_s, c.step_s))).toEqual([]);
  });

  it("draws frame by frame what it draws in one go", () => {
    const h = cases.harmonograph[0].h as harmonograph.Harmonograph;
    const whole = harmonograph.draw(h, 2);
    const state = harmonograph.startDrawing(h);
    const points: Array<[number, number]> = [harmonograph.penAt(h, state)];
    // Frames of uneven length, as a browser's are.
    for (const steps of [7, 300, 13, 680, 1000]) {
      harmonograph.advance(h, state, steps, undefined, (s) => {
        if (s.i % 20 === 0) points.push(harmonograph.penAt(h, s));
      });
    }
    expect(points.map((p) => p[0])).toEqual(whole.x_m);
    expect(points.map((p) => p[1])).toEqual(whole.y_m);
  });

  it("refuses what the engine refuses", () => {
    const h = cases.harmonograph[0].h as harmonograph.Harmonograph;
    expect(() => harmonograph.draw(h, 1000)).toThrow(RangeError);
    expect(() => harmonograph.draw(h, 1, 0.02)).toThrow(RangeError);
  });
});

describe("the double cone's port", () => {
  it.each(cases.cone.map((c) => [c.name, c] as const))("rolls %s as the engine does", (_name, c) => {
    const ex = c.ex as cone.ConeExhibit;
    expect(differences(c.slope, cone.axisSlope(ex))).toEqual([]);
    expect(differences(c.contact_factor, cone.contactFactor(ex))).toEqual([]);
    expect(differences(c.threshold_deg, cone.thresholdDeg(ex))).toEqual([]);
    const points = c.points.map((p) => ({
      x_m: p.x_m,
      axis_m: cone.axisHeightM(ex, p.x_m),
      rail_m: cone.railHeightM(ex, p.x_m),
      contact_radius_m: cone.contactRadiusM(ex, p.x_m),
      acceleration: cone.acceleration(ex, p.x_m, 0.4),
    }));
    expect(differences(c.points, points)).toEqual([]);
    expect(differences(c.run, cone.roll(ex, c.start_x_m, c.duration_s, c.step_s))).toEqual([]);
  });

  it("lays the cone where it can roll from, and says when the rails would let it fall through", () => {
    const ex = cases.cone[0].ex as cone.ConeExhibit;
    // Where its contact first lies on the rails, as the engine lays it: 3 mm up.
    expect(cone.startFor(ex)).toBe(cases.cone[0].start_x_m);
    expect(cone.startFor(ex)).toBeCloseTo(0.0031, 4);
    expect(cone.startFor({ ...ex, rails: { ...ex.rails, slope_deg: 10 } })).toBeCloseTo(0.2996, 4);
    expect(cone.refusal(ex)).toBeNull();
    expect(cone.refusal({ ...ex, rails: { ...ex.rails, length_m: 0.5 } })).toBe("fall_through");
    expect(() => cone.roll(ex, 0.5, 1)).toThrow(RangeError);
  });
});

describe("the water parabola's port", () => {
  it("shapes the surface as the engine does, wet, dry, spilling and at rest", () => {
    for (const c of cases.parabola_surfaces) {
      expect(differences(c.dry_rate, parabola.dryRate(c.v))).toEqual([]);
      expect(differences(c.spill_rate, parabola.spillRate(c.v))).toEqual([]);
      const rates = c.surfaces.map((s) => s.rate_rad_s);
      expect(
        differences(
          c.surfaces,
          rates.map((r) => parabola.surface(c.v, r)),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.profiles,
          rates.map((r) => parabola.profile(c.v, r)),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.spin_up_s,
          rates.map((r) => parabola.spinUpTimeS(c.v, r)),
        ),
      ).toEqual([]);
    }
  });

  it.each(cases.parabola_spins.map((c) => [c.name, c] as const))("lets the water follow, %s", (_name, c) => {
    const run = parabola.spin(c.v, c.vessel_rate, c.duration_s, c.start_rate, c.step_s);
    expect(differences(c.run, run)).toEqual([]);
  });

  it("steps frame by frame as the replay does", () => {
    const v = cases.parabola_spins[0].v;
    const whole = parabola.spin(v, 10, 1);
    let rate = 0;
    for (let i = 0; i < 100; i++) rate = parabola.spinStep(v, 10, rate, i * parabola.SPIN_STEP_S);
    expect(rate).toBe(whole.water_rate[whole.water_rate.length - 1]);
  });
});

describe("the coupled pendulums' port", () => {
  it.each(cases.coupled.map((c) => [c.name, c] as const))("swings %s as the engine does", (_name, c) => {
    const cp = c.cp as coupled.CoupledPendulums;
    expect(differences(c.mode_rates, coupled.modeRates(cp))).toEqual([]);
    expect(differences(c.beat_s, coupled.beatS(cp))).toEqual([]);
    expect(differences(c.exchange_share, coupled.exchangeShare(cp))).toEqual([]);
    const run = coupled.swing(cp, c.start as coupled.Start, c.amplitude_deg, 4.0, c.step_s);
    expect(differences(c.run, run)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => coupled.startState("one", 80)).toThrow(RangeError);
    expect(() => coupled.swing(cases.coupled[0].cp as coupled.CoupledPendulums, "one", 5, 1000)).toThrow(RangeError);
  });
});

describe("the metronomes' port", () => {
  it.each(cases.metronomes.map((c) => [c.name, c] as const))("swings %s as the engine does", (_name, c) => {
    const mt = c.mt as metronomes.Metronomes;
    const start = c.start as metronomes.Start;
    expect(differences(c.detunings, metronomes.detunings(mt))).toEqual([]);
    expect(differences(c.moving_kg, metronomes.movingKg(mt))).toEqual([]);
    expect(differences(c.board_scale_m, metronomes.boardScaleM(mt))).toEqual([]);
    expect(differences(c.coupling, metronomes.coupling(mt))).toEqual([]);
    expect(differences(c.start_state, metronomes.startState(start, mt.count))).toEqual([]);
    expect(differences(c.run, metronomes.run(mt, start, 4.0, c.step_s))).toEqual([]);
  });

  it("steps three started and two held as the engine does, the hand's way, and finds them in step when it does", () => {
    const hand = cases.metronomes_hand;
    const mt = cases.metronomes[0].mt as metronomes.Metronomes;
    const running = hand.running;
    const f = metronomes.rhs(mt, running);
    let y = metronomes.startState("scattered", 5).map((v, i) => (running[i % 5] ? v : 0.0));
    expect(differences(hand.first_rates, f(0.0, y))).toEqual([]);
    const h = metronomes.STEP_S * metronomes.RATE_PER_S;
    for (let k = 0; k < roundHalfEven(2.0 / metronomes.STEP_S); k++) y = numerics.rk4(f, k * h, y, h);
    expect(differences(hand.last, y)).toEqual([]);
    expect(differences(hand.order, metronomes.order(y, running))).toEqual([]);
    expect(differences(hand.board_m, metronomes.boardM(mt, y))).toEqual([]);
    expect(
      differences(
        hand.phase,
        [0, 1, 2, 3, 4].map((i) => metronomes.phase(y[i], y[5 + i])),
      ),
    ).toEqual([]);
    const long = metronomes.run(mt, "scattered", 70.0);
    expect(differences(hand.long_order, long.order)).toEqual([]);
    expect(metronomes.inStepS(long)).toBe(hand.in_step_s);
    expect(metronomes.inStepS(long, 0.95)).toBe(hand.in_step_95_s);
  });

  it("lets a metronome go from its full swing and holds a stopped one upright", () => {
    const y = metronomes.release(new Array<number>(4).fill(0), 1);
    expect(y).toEqual([0, 2 * metronomes.THETA0_RAD, 0, 0]);
    expect(metronomes.hold(y, 1)).toEqual([0, 0, 0, 0]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => metronomes.startState("together", 8)).toThrow(RangeError);
    expect(() => metronomes.rhs(cases.metronomes[0].mt as metronomes.Metronomes, [true])).toThrow(RangeError);
    expect(() => metronomes.run(cases.metronomes[0].mt as metronomes.Metronomes, "scattered", 1000)).toThrow(
      RangeError,
    );
  });
});

describe("the falling slinky's port (slinky)", () => {
  const c = cases.slinky;

  it("keeps the engine's constants", () => {
    // LEAST_OPEN bounds the slinky the server takes; the page's sliders stay
    // far inside it.
    expectEngineConstants([slinky], c.constants, ["LEAST_OPEN"]);
  });

  it.each(c.builds.map((b) => [b.s.mass_kg, b] as const))(
    "hangs, collapses and falls the %s kg slinky as the engine does",
    (_mass, b) => {
      const s = b.s as slinky.Slinky;
      const hung = slinky.hanging(s);
      expect(
        differences(
          {
            open_share: b.open_share,
            hanging_length_m: b.hanging_length_m,
            hanging_centre_m: b.hanging_centre_m,
            collapse_s: b.collapse_s,
            masses_kg: b.masses_kg,
            contact: b.contact,
            step_s: b.step_s,
            hanging: b.hanging,
            centre_m: b.centre_m,
            bottom_leaves_s: b.bottom_leaves_s,
            run: b.run,
          },
          {
            open_share: slinky.openShare(s),
            hanging_length_m: slinky.hangingLengthM(s),
            hanging_centre_m: slinky.hangingCentreM(s),
            collapse_s: slinky.collapseS(s),
            masses_kg: slinky.massesKg(s),
            contact: slinky.contact(s),
            step_s: slinky.stepS(s),
            hanging: hung,
            centre_m: slinky.centreM(s, hung),
            bottom_leaves_s: slinky.bottomLeavesS(s),
            run: slinky.run(s, c.run_collapses * slinky.collapseS(s)),
          },
        ),
      ).toEqual([]);
    },
  );

  it("refuses a run of nothing or past four collapse times", () => {
    const s = c.builds[0].s as slinky.Slinky;
    expect(() => slinky.run(s, 0)).toThrow(RangeError);
    expect(() => slinky.run(s, 5 * slinky.collapseS(s))).toThrow(RangeError);
  });
});

/** The engine's sampling and longest run (`lasso.py`), for the replay below. */
const LASSO_SAMPLE_STEPS = 20;
const LASSO_MAX_RUN_S = 60.0;

/** The engine's `LassoRun`. */
interface LassoRun {
  t: number[];
  centre_x_m: number[];
  bottom_n: number[];
  landed_s: number | null;
  x: number[];
  u: number[];
}

/** The loop from `start`, stepped for `durationS`: tapped at `tapS` at the
 *  point, thrown at `throwS`, stopped where it lands. The engine's `run`, put
 *  together here from the very steps the page takes (the port keeps only what
 *  the page uses), so the replay holds the page's stepping to the engine. */
function lassoRun(
  l: lasso.Lasso,
  durationS: number,
  tapS: number | null = null,
  throwS: number | null = null,
  tapXM: number = lasso.TAP_X_M,
  tapYM: number = lasso.TAP_Y_M,
): LassoRun {
  if (!(durationS > 0 && durationS <= LASSO_MAX_RUN_S))
    throw new RangeError(`a run lasts more than nothing and at most ${LASSO_MAX_RUN_S} s`);
  const hangingA = lasso.accelerations(l, true);
  const flyingA = lasso.accelerations(l, false);
  let [x, u] = lasso.start(l);
  const tapStep = lasso.stepAt(tapS);
  const throwStep = lasso.stepAt(throwS);
  const steps = roundHalfEven(durationS / lasso.STEP_S);
  let flying = false;
  let landedS: number | null = null;
  const out: LassoRun = { t: [], centre_x_m: [], bottom_n: [], landed_s: null, x: [], u: [] };
  for (let i = 0; i <= steps; i++) {
    if (i % LASSO_SAMPLE_STEPS === 0) {
      out.t.push(i * lasso.STEP_S);
      out.centre_x_m.push(lasso.centreM(x)[0]);
      out.bottom_n.push(lasso.bottomN(l, x));
    }
    if (i === steps) break;
    if (i === tapStep) u = lasso.tap(x, u, tapXM, tapYM);
    if (i === throwStep) {
      u = lasso.throwLoop(u);
      flying = true;
    }
    [x, u] = numerics.rk4SecondOrder(flying ? flyingA : hangingA, x, u, lasso.STEP_S);
    if (flying && lasso.landed(x)) {
      landedS = (i + 1) * lasso.STEP_S;
      break;
    }
  }
  return { ...out, landed_s: landedS, x, u };
}

describe("the lasso chain's port (lasso)", () => {
  const c = cases.lasso;

  it("keeps the engine's constants", () => {
    expectEngineConstants([lasso], c.constants);
  });

  it.each(c.builds.map((b) => [JSON.stringify(b.lasso), b] as const))(
    "hangs, taps, throws and runs the chain %s as the engine does",
    (_name, b) => {
      const l = b.lasso as lasso.Lasso;
      const [x, u] = lasso.start(l);
      const r = c.run;
      expect(
        differences(
          {
            pull_n: b.pull_n,
            wave_speed_m_s: b.wave_speed_m_s,
            spacing_m: b.spacing_m,
            link_n_m: b.link_n_m,
            hanging: b.hanging,
            start: b.start,
            on_wheel: b.on_wheel,
            flying: b.flying,
            bottom_n: b.bottom_n,
            nearest: b.nearest,
            tapped: b.tapped,
            thrown: b.thrown,
            centre_m: b.centre_m,
            run: b.run,
          },
          {
            pull_n: lasso.pullN(l),
            wave_speed_m_s: lasso.waveSpeedMS(lasso.pullN(l), l.density_kg_m),
            spacing_m: lasso.spacingM(l),
            link_n_m: lasso.linkNM(l),
            hanging: lasso.hanging(lasso.spacingM(l) * lasso.BEADS),
            start: { x, u },
            on_wheel: lasso.accelerations(l, true)(x, u),
            flying: lasso.accelerations(l, false)(x, u),
            bottom_n: lasso.bottomN(l, x),
            nearest: lasso.nearest(x, lasso.TAP_X_M, lasso.TAP_Y_M),
            tapped: lasso.tap(x, u, lasso.TAP_X_M, lasso.TAP_Y_M),
            thrown: lasso.throwLoop(u),
            centre_m: lasso.centreM(x),
            run: lassoRun(l, r.duration_s, r.tap_s, r.throw_s),
          },
        ),
      ).toEqual([]);
    },
  );

  it("flies the thrown loop until it lands, as the engine does", () => {
    const f = c.flight;
    const l = c.builds[0].lasso as lasso.Lasso;
    expect(differences(f.run, lassoRun(l, f.duration_s, f.tap_s, f.throw_s))).toEqual([]);
  });

  it("refuses a run of nothing and a tap far from the chain", () => {
    const l = c.builds[0].lasso as lasso.Lasso;
    const [x, u] = lasso.start(l);
    expect(() => lassoRun(l, 0)).toThrow(RangeError);
    expect(() => lasso.tap(x, u, 2, 2)).toThrow(RangeError);
  });
});

describe("Newton's cannon's port (orbit)", () => {
  const c = cases.orbit;
  const { EARTH_RADIUS_M: earth, GM_M3_S2: gm } = orbit;

  // The engine's closed forms the page shows none of (`newton_cannon.py`),
  // written out here on the port's constants: the circle's lap, the grazing
  // shot, and the energy and the angular momentum a kilogram.
  const circularPeriodS = (heightM: number) => 2 * Math.PI * Math.sqrt((earth + heightM) ** 3 / gm);
  const grazingSpeedMS = (heightM: number) => {
    const r = earth + heightM;
    return Math.sqrt((2 * gm * earth) / (r * (r + earth)));
  };
  const energyPerKg = ([x, z, vx, vz]: orbit.State) => 0.5 * (vx * vx + vz * vz) - gm / Math.hypot(x, z);
  const angularMomentumPerKg = ([x, z, vx, vz]: orbit.State) => x * vz - z * vx;

  /** The engine's `run`, built from the page's `advance`: the shot stepped
   *  until it lands, leaves the picture or the time is up, sampled as the
   *  engine samples. */
  function runFrom(cannon: orbit.Cannon, durationS: number) {
    const every = c.constants.SAMPLE_EVERY;
    const steps = roundHalfEven(durationS / orbit.STEP_S);
    const out = { t: [] as number[], x_m: [] as number[], y_m: [] as number[] };
    const laps: orbit.Lap[] = [];
    let flight = orbit.begin(cannon);
    const sample = (f: orbit.Flight) => {
      out.t.push(f.t);
      out.x_m.push(f.y[0]);
      out.y_m.push(f.y[1]);
    };
    for (let i = 0; i <= steps; i++) {
      if (i % every === 0) sample(flight);
      if (flight.outcome !== "flying" || i === steps) break;
      const [next, lap] = orbit.advance(flight);
      flight = next;
      if (lap) laps.push(lap);
    }
    if (out.t.at(-1) !== flight.t) sample(flight);
    return { ...out, laps, outcome: flight.outcome, end_s: flight.t, ground_m: orbit.groundM(flight) };
  }

  it("keeps the engine's constants", () => {
    // The run's sampling and its longest duration are the server's: the page
    // steps the flight with `advance` and keeps its own trail.
    expectEngineConstants([orbit], c.constants, ["MAX_S", "SAMPLE_EVERY"]);
  });

  it.each(c.heights.map((h) => [h.height_m, h] as const))(
    "marks the circle, the escape and the grazing shot from %s m as the engine does",
    (_h, h) => {
      expect(
        differences(h, {
          height_m: h.height_m,
          circular_m_s: orbit.circularSpeedMS(h.height_m),
          escape_m_s: orbit.escapeSpeedMS(h.height_m),
          period_s: circularPeriodS(h.height_m),
          grazing_m_s: grazingSpeedMS(h.height_m),
        }),
      ).toEqual([]);
    },
  );

  it.each(c.shots.map((s) => [`${s.c.speed_m_s} m/s from ${s.c.height_m} m`, s] as const))(
    "flies the shot at %s as the engine does",
    (_name, s) => {
      const cannon = s.c as orbit.Cannon;
      const start = orbit.begin(cannon).y;
      expect(
        differences(
          { far_side_m: s.far_side_m, period_s: s.period_s, energy: s.energy, angular: s.angular, run: s.run },
          {
            far_side_m: orbit.farSideM(cannon),
            period_s: orbit.periodS(cannon),
            energy: energyPerKg(start),
            angular: angularMomentumPerKg(start),
            run: runFrom(cannon, c.run_s),
          },
        ),
      ).toEqual([]);
    },
  );

  it("steps the page's flight to where the engine's run ends", () => {
    for (const s of c.shots) {
      let flight = orbit.begin(s.c as orbit.Cannon);
      while (flight.outcome === "flying" && flight.t < c.run_s) flight = orbit.advance(flight)[0];
      expect(flight.outcome).toBe(s.run.outcome);
      expect(Math.abs(flight.t - s.run.end_s)).toBeLessThan(1e-9 * c.run_s);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(orbit.refusal({ height_m: 200e3, speed_m_s: 6000 })).toBeNull();
    expect(orbit.refusal({ height_m: c.constants.MAX_HEIGHT_M + 1, speed_m_s: 6000 })).toBe("height");
    expect(orbit.refusal({ height_m: 200e3, speed_m_s: c.constants.MAX_SPEED_M_S + 1 })).toBe("speed");
  });
});

describe("the pulsing reaction's port (reaction)", () => {
  const c = cases.reaction;

  it("spells the engine's constants", () => {
    expectEngineConstants([reaction], c.constants);
  });

  it.each(c.builds.map((b) => [JSON.stringify(b.r), b] as const))(
    "rests, turns and flashes the beaker %s as the engine does",
    (_name, b) => {
      const r = b.r as reaction.Reaction;
      const eps = reaction.epsilon(r);
      const shown = b.run === null ? null : reaction.run(r, c.run_tau);
      expect(
        differences(b, {
          r: b.r,
          epsilon: eps,
          tau_s: reaction.tauS(r),
          steady: reaction.steadyX(r.f, reaction.Q),
          jacobian: reaction.jacobian(r.f, eps, reaction.Q),
          eigenvalues: reaction.eigenvalues(r.f, eps, reaction.Q),
          growth: reaction.growth(r),
          onset: reaction.onset(r) ?? [],
          run: shown,
          period_tau: shown && reaction.periodTau(shown),
          behaviour: shown && reaction.behaviour(r, shown),
        }),
      ).toEqual([]);
    },
  );

  it("takes each implicit step to the engine's root", () => {
    const eps = reaction.epsilon({ f: 1, kc: 1 });
    for (const s of c.steps)
      expect(differences(s.step, reaction.implicitStep(1.0, eps, reaction.Q, s.x0, s.z0, s.h))).toEqual([]);
    for (const [f, z, share] of c.shares) expect(reaction.blueShare(f, z)).toBeCloseTo(share, 12);
  });

  it("spreads a tap and a wipe through the small layer as the engine does", () => {
    const l = c.layer;
    const layer = { ...reaction.LAYER, cells: l.cells };
    const state = reaction.layerStart(layer);
    reaction.layerPoke(layer, state, l.poke[0], l.poke[1]);
    for (let k = 0; k < l.steps; k++) reaction.layerStep(layer, state);
    expect(differences(l.poked, { x: Array.from(state.x), z: Array.from(state.z) })).toEqual([]);
    reaction.layerWipe(layer, state, l.wipe[0], l.wipe[1]);
    for (let k = 0; k < l.steps; k++) reaction.layerStep(layer, state);
    expect(differences(l.wiped, { x: Array.from(state.x), z: Array.from(state.z) })).toEqual([]);
    expect(differences(l.inside, Array.from(state.inside))).toEqual([]);
    expect(state.t).toBeCloseTo(l.t, 12);
  });

  it("refuses what the engine refuses", () => {
    const r = { f: 1, kc: 1 };
    expect(() => reaction.run(r, 0)).toThrow(RangeError);
    expect(() => reaction.run(r, reaction.MAX_TAU + 1)).toThrow(RangeError);
    expect(() => reaction.run(r, 1, 0.02)).toThrow(RangeError);
  });
});

describe("the Wilberforce spring's port", () => {
  it.each(cases.spring.map((c) => [c.name, c] as const))("bobs and twists %s as the engine does", (_name, c) => {
    const s = c.s as spring.WilberforceSpring;
    expect(differences(c.inertia_kg_m2, spring.inertiaKgM2(s))).toEqual([]);
    expect(differences(c.alone_rates, spring.aloneRates(s))).toEqual([]);
    expect(differences(c.mode_rates, spring.modeRates(s))).toEqual([]);
    expect(differences(c.beat_s, spring.beatS(s))).toEqual([]);
    expect(differences(c.exchange_share, spring.exchangeShare(s))).toEqual([]);
    expect(differences(c.tuned_radius_m, spring.tunedRadiusM(s))).toEqual([]);
    if (c.start !== null) {
      const [pull, twist] = spring.startState(s, c.start as spring.Start);
      expect(differences([c.pull_m, c.twist_rad], [pull, twist])).toEqual([]);
    }
    const run = spring.run(s, c.pull_m, c.twist_rad, 4.0, c.step_s);
    expect(differences(c.run, run)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const s = cases.spring[0].s as spring.WilberforceSpring;
    expect(() => spring.run(s, 0.07, 0, 1)).toThrow(RangeError);
    expect(() => spring.run(s, 0, 4, 1)).toThrow(RangeError);
    expect(() => spring.run(s, 0.02, 0, 1000)).toThrow(RangeError);
  });
});

describe("Galileo's pendulum's port", () => {
  it.each(cases.peg.map((c) => [c.name, c] as const))("swings %s as the engine does", (_name, c) => {
    expect(peg.outcome(c.p)).toBe(c.outcome);
    expect(differences(c.slack_height_m, peg.slackHeightM(c.p))).toEqual([]);
    expect(differences(c.run, peg.run(c.p, c.duration_s, c.step_s))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(peg.refusal({ length_m: 1, peg_depth_m: 1.2, start_deg: 30 })).toBe("peg");
    expect(() => peg.run(cases.peg[0].p, 1000)).toThrow(RangeError);
  });
});

describe("Maxwell's wheel's port", () => {
  it.each(cases.maxwell.map((c) => [c.name, c] as const))("rolls %s as the engine does", (_name, c) => {
    const w = c.w as maxwell.MaxwellWheel;
    expect(differences(c.bounces, maxwell.bounces(w, 4))).toEqual([]);
    expect(differences(c.run, maxwell.run(w, c.duration_s, c.samples))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const w = cases.maxwell[0].w as maxwell.MaxwellWheel;
    expect(maxwell.refusal({ ...w, axle_radius_m: 0.1 })).toBe("axle");
    expect(() => maxwell.stateAt(w, -1)).toThrow(RangeError);
  });
});

describe("the chaotic pendulum's port", () => {
  it.each(cases.chaos.map((c) => [c.name, c] as const))("swings %s as the engine does", (_name, c) => {
    const dp = c.dp as chaos.DoublePendulum;
    const [a, b] = c.start;
    expect(differences(c.mode_rates, chaos.modeRates(dp))).toEqual([]);
    expect(differences(c.step_for, chaos.stepFor(dp, a, b))).toEqual([]);
    expect(differences(c.lyapunov, chaos.lyapunov(dp, a, b, c.lyapunov_s, 1e-4, undefined, c.step_s))).toEqual([]);
    const port = chaos.run(dp, a, b, c.duration_s, c.nudge_deg, c.step_s);
    // The drift is a difference of two energies a few hundred millionths apart:
    // its last digits are rounding, so it is held absolutely, the rest exactly.
    expect(differences({ ...c.run, energy_drift: 0 }, { ...port, energy_drift: 0 })).toEqual([]);
    expect(Math.abs(port.energy_drift - c.run.energy_drift)).toBeLessThan(1e-12);
  });

  it("refuses what the engine refuses", () => {
    const dp = cases.chaos[0].dp as chaos.DoublePendulum;
    expect(() => chaos.run(dp, 200, 10, 1)).toThrow(RangeError);
    expect(() => chaos.run(dp, 10, 10, 1, 0)).toThrow(RangeError);
  });
});

/** The engine's `kapitza.run`, built from the port's `advance`, the page's
 *  frame loop: let go at rest, sampled as the engine samples. */
function runFrom(k: kapitza.KapitzaPendulum, startDeg: number, durationS: number, stepS: number) {
  const steps = roundHalfEven(durationS / stepS);
  const every = numerics.sampleEvery(stepS);
  const out = { t: [] as number[], theta_deg: [] as number[], pivot_m: [] as number[] };
  let y = kapitza.startState(startDeg);
  for (let i = 0; i <= steps; i += every) {
    out.t.push(i * stepS);
    out.theta_deg.push(y[0] * TO_DEG);
    out.pivot_m.push(kapitza.pivotM(k, i * stepS));
    y = kapitza.advance(k, y, i, Math.min(every, steps - i), stepS);
  }
  return out;
}

describe("Kapitza's pendulum's port", () => {
  it.each(cases.kapitza.map((c) => [c.name, c] as const))("shakes %s as the engine does", (_name, c) => {
    const k = c.k as kapitza.KapitzaPendulum;
    // What the case was asked, as it was asked; the rest the port's answers.
    const port = {
      name: c.name,
      k: c.k,
      start_deg: c.start_deg,
      duration_s: c.duration_s,
      step_s: c.step_s,
      step_for: kapitza.stepFor(k),
      kapitza_hz: kapitza.kapitzaFrequencyHz(k),
      own_hz: kapitza.ownFrequencyHz(k),
      slow_top: kapitza.slowRateTop(k),
      stable_top: kapitza.stable(k, "top"),
      stable_bottom: kapitza.stable(k, "bottom"),
      potential: cases.inputs.kapitza_angles.map((a) => kapitza.effectivePotential(k, a * TO_RAD)),
      floquet:
        c.floquet === null
          ? null
          : {
              monodromy_top: kapitza.monodromy(k, "top"),
              multipliers_top: kapitza.multipliers(k, "top"),
              multipliers_bottom: kapitza.multipliers(k, "bottom"),
              least_hz: kapitza.leastFrequencyHz(k),
              band_hz: kapitza.swingUpBandHz(k),
            },
      run: runFrom(k, c.start_deg, c.duration_s, c.step_s),
    };
    expect(differences(c, port)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const k = cases.kapitza[0].k as kapitza.KapitzaPendulum;
    expect(kapitza.refusal({ ...k, amplitude_m: 0.07 })).not.toBeNull();
    expect(kapitza.refusal({ ...k, frequency_hz: 250 })).not.toBeNull();
    expect(() => kapitza.startState(190)).toThrow(RangeError);
    expect(() => kapitza.monodromy({ ...k, frequency_hz: 0 })).toThrow(RangeError);
  });
});

describe("the waterwheel's port", () => {
  it.each(cases.waterwheel.map((c) => [c.name, c] as const))("turns %s as the engine does", (_name, c) => {
    const w = c.w as waterwheel.WaterWheel;
    expect(waterwheel.regime(w)).toBe(c.regime);
    expect(waterwheel.behaviour(w, waterwheel.run(w, c.duration_s, c.step_tau))).toBe(c.behaviour);
    expect(differences(c.hopf_rho, waterwheel.hopfRho(w))).toEqual([]);
    const levels = Array.from({ length: 8 }, (_, k) => waterwheel.cupLevel(w, 3.0, 20.0, k * 0.785));
    expect(differences(c.levels, levels)).toEqual([]);
    expect(differences(c.run, waterwheel.run(w, c.duration_s, c.step_tau))).toEqual([]);
  });

  it("steps frame by frame as the replay does", () => {
    const w = cases.waterwheel[2].w as waterwheel.WaterWheel;
    const whole = waterwheel.run(w, 5);
    const state = waterwheel.startWheel();
    for (let i = 0; i < Math.round((5 * w.leak_per_s) / waterwheel.STEP_TAU); i++) waterwheel.stepWheel(w, state);
    expect(state.y[0]).toBe(whole.x[whole.x.length - 1]);
    expect(state.angle / (2 * Math.PI)).toBe(whole.turns[whole.turns.length - 1]);
  });
});

describe("Foucault's pendulum's port", () => {
  it("swings and turns as the engine does, from the pole to the south", () => {
    const times = cases.inputs.foucault_times;
    for (const c of cases.foucault) {
      expect(differences(c.degrees_per_hour, foucault.degreesPerHour(c.p))).toEqual([]);
      expect(differences(c.full_turn_h, foucault.fullTurnH(c.p))).toEqual([]);
      expect(differences(c.period_s, foucault.periodS(c.p))).toEqual([]);
      // A day in, the angle's last digits are rounding; held a part in 10⁸.
      times.forEach((t, i) => {
        const [x, y] = foucault.position(c.p, t);
        expect(Math.abs(x - c.positions[i][0])).toBeLessThan(1e-8 * c.p.amplitude_m);
        expect(Math.abs(y - c.positions[i][1])).toBeLessThan(1e-8 * c.p.amplitude_m);
      });
      expect(
        differences(
          c.planes,
          times.map((t) => foucault.planeDeg(c.p, t)),
        ),
      ).toEqual([]);
      expect(differences(c.curve, foucault.latitudeCurve(c.p))).toEqual([]);
    }
  });
});

describe("the Coriolis carousel's port", () => {
  it("throws, turns and finds the lead as the engine does", () => {
    for (const c of cases.coriolis) {
      const th = c.throw as coriolis.Throw;
      expect(differences(c.lead_deg, coriolis.leadDeg(c.c, th.speed_m_s, th.body))).toEqual([]);
      expect(differences(c.path, coriolis.path(c.c, th))).toEqual([]);
    }
  });
});

/** The engine's `run`, sampled from the port's steps as the engine samples
 *  its own (every `every` steps, as the case says), each ball's angle in degrees. */
function cradleRun(c: (typeof cases.cradle)[number]) {
  let [th, w] = cradle.start(c.cr, c.pull);
  const steps = roundHalfEven(c.duration_s / cradle.STEP_S);
  const out = { t: [] as number[], angles_deg: th.map(() => [] as number[]) };
  for (let i = 0; i <= steps; i++) {
    if (i % c.every === 0) {
      out.t.push(i * cradle.STEP_S);
      th.forEach((a, b) => out.angles_deg[b].push(a * TO_DEG));
    }
    if (i < steps) [th, w] = cradle.step(c.cr, th, w);
  }
  return out;
}

describe("Newton's cradle's port", () => {
  it("meets and swings as the engine does", () => {
    for (const c of cases.cradle) {
      expect(differences(c.impact, cradle.impact(c.cr, c.pull))).toEqual([]);
      expect(differences(c.run, cradleRun(c))).toEqual([]);
    }
  });
});

/** The engine's `run`, sampled from the port's steps as the engine samples its
 *  own: every `every` steps, and the moment the ride ends. */
function wellRun(c: (typeof cases.well)[number]) {
  const f = c.f;
  let ride = well.begin(f, c.launch);
  const steps = roundHalfEven(c.duration_s / well.STEP_S);
  const out = { t: [] as number[], r_m: [] as number[], phi_rad: [] as number[], laps: [] as well.Lap[] };
  for (let i = 0; i <= steps; i++) {
    if (i % c.every === 0) {
      out.t.push(ride.t);
      out.r_m.push(ride.y[0]);
      out.phi_rad.push(ride.y[2]);
    }
    if (ride.outcome !== "rolling" || i === steps) break;
    const [next, lap] = well.advance(f, ride);
    ride = next;
    if (lap) out.laps.push(lap);
  }
  if (out.t[out.t.length - 1] !== ride.t) {
    out.t.push(ride.t);
    out.r_m.push(ride.y[0]);
    out.phi_rad.push(ride.y[2]);
  }
  return { ...out, outcome: ride.outcome, end_s: ride.t };
}

describe("the gravity well's port", () => {
  it("rolls, laps and ends as the engine does", () => {
    for (const c of cases.well) {
      const circular = c.circular.map(([r]: number[]) => [r, well.circularSpeed(c.f, r), well.circularPeriod(c.f, r)]);
      expect(differences(c.circular, circular)).toEqual([]);
      expect(differences(c.run, wellRun(c))).toEqual([]);
    }
  });
});

/** The engine's `run`, sampled from the port's steps as the engine samples its
 *  own: every `every` steps, the drive moving by the sweep. */
function resonanceRun(c: (typeof cases.resonance)[number]) {
  const { rack, drive_hz: driveHz, sweep_hz_per_s: sweep } = c;
  let s = resonance.start(rack);
  const steps = roundHalfEven(c.duration_s / resonance.STEP_S);
  const out = { t: [] as number[], drive_hz: [] as number[], tips_m: rack.lengths_m.map(() => [] as number[]) };
  for (let i = 0; i <= steps; i++) {
    const f = driveHz + sweep * i * resonance.STEP_S;
    if (i % c.every === 0) {
      out.t.push(s.t);
      out.drive_hz.push(f);
      s.q.forEach((q, rod) => out.tips_m[rod].push(q));
    }
    if (i < steps) s = resonance.step(rack, s, f);
  }
  return out;
}

describe("the resonance rods' port", () => {
  it("has the engine's mode, frequencies and swings", () => {
    const k = cases.resonance_constants;
    expect(
      differences(k, {
        BETA1: resonance.BETA1,
        GAMMA: resonance.GAMMA,
        LAMBDA: resonance.LAMBDA,
        G: shared.G,
        shape: k.shape.map((_: number, i: number) => resonance.shape(i / 10)),
      }),
    ).toEqual([]);
    for (const c of cases.resonance) {
      const lengths: number[] = c.rack.lengths_m;
      expect(
        differences(
          c.natural_hz,
          lengths.map((L) => resonance.naturalHz(c.rack, L)),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.steady_m,
          lengths.map((L) => resonance.steadyM(c.rack, L, c.drive_hz)),
        ),
      ).toEqual([]);
      expect(differences(c.run, resonanceRun(c))).toEqual([]);
    }
  });
});

/** The engine's `run`, sampled from the port's steps as the engine samples its
 *  own: every `every` steps, stopping where the axle hangs down. */
function gyroscopeRun(c: (typeof cases.gyroscope)[number]) {
  const w = c.wheel;
  const started = gyroscope.start(w, c.release);
  let y = started[0];
  const m = started[1];
  const steps = roundHalfEven(c.duration_s / gyroscope.STEP_S);
  const out = {
    t: [] as number[],
    tilt_deg: [] as number[],
    turn_deg: [] as number[],
    dropped_s: null as number | null,
  };
  for (let i = 0; i <= steps; i++) {
    if (i % c.every === 0) {
      out.t.push(i * gyroscope.STEP_S);
      out.tilt_deg.push(gyroscope.tiltDeg(y));
      out.turn_deg.push(y[2] * TO_DEG);
    }
    if (gyroscope.tiltDeg(y) >= gyroscope.HANGING_DEG) {
      out.dropped_s = i * gyroscope.STEP_S;
      break;
    }
    if (i < steps) y = gyroscope.step(w, m, y);
  }
  return out;
}

describe("the gyroscope wheel's port", () => {
  it("starts, turns, nods and drops as the engine does", () => {
    for (const c of cases.gyroscope) {
      const [y, m] = gyroscope.start(c.wheel, c.release);
      expect(differences({ start: c.start, motion: c.motion }, { start: y, motion: m })).toEqual([]);
      if (c.rates.length) {
        const rates = [
          gyroscope.precessionRadS(c.wheel),
          gyroscope.nutationRadS(c.wheel),
          gyroscope.suitcaseTorqueNM(c.wheel, 90.0),
        ];
        expect(differences(c.rates, rates)).toEqual([]);
      }
      expect(differences(c.run, gyroscopeRun(c))).toEqual([]);
    }
  });
});

describe("the floating top's port", () => {
  it("finds the field, the window and the balance as the engine does", () => {
    const heights = cases.inputs.levitation_heights;
    for (const c of cases.levitation) {
      expect(
        differences(
          c.field,
          heights.map((z) => levitation.axisField(c.base, z)),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.lift_kg,
          heights.map((z) => levitation.liftKg(c.base, c.top, z, c.warming_k)),
        ),
      ).toEqual([]);
      expect(heights.map((z) => levitation.holds(c.base, z))).toEqual(c.holds);
      expect(differences(c.hover, levitation.hover(c.base, c.top, c.warming_k))).toEqual([]);
    }
    expect(new Set(cases.levitation.map((c) => c.hover.state))).toEqual(new Set(["hovers", "lands", "slides"]));
  });

  it("finds no window over a ring that holds no top, as the engine refuses it", () => {
    expect(() =>
      levitation.window({ inner_radius_m: 0.3, outer_radius_m: 0.5, height_m: 0.015, magnetisation_a_m: 3.2e5 }),
    ).toThrow(RangeError);
  });
});

describe("the slow LC circuit's port", () => {
  it("swings, creeps or stands between as the engine does, charge, current, energies and figures", () => {
    const times = cases.inputs.circuit_times;
    for (const c of cases.circuit) {
      expect(circuit.regime(c.circuit)).toBe(c.regime);
      expect(differences(c.rates, circuit.rates(c.circuit))).toEqual([]);
      expect(
        differences(
          c.states,
          times.map((t) => circuit.state(c.circuit, t)),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.energies,
          times.map((t) => circuit.energies(c.circuit, t)),
        ),
      ).toEqual([]);
      expect(differences(c.figures, circuit.figures(c.circuit))).toEqual([]);
    }
    expect(new Set(cases.circuit.map((c) => c.regime))).toEqual(new Set(["swings", "critical", "creeps"]));
  });

  it("holds the charged capacitor before the switch is thrown", () => {
    const build = cases.circuit[0].circuit;
    expect(circuit.state(build, -1)).toEqual(circuit.state(build, 0));
    expect(circuit.state(build, 0)[1]).toBe(0);
  });
});

describe("why a geyser takes breaks' port (geyser)", () => {
  const c = cases.geyser;

  it("has the engine's constants, boiling curve and threshold", () => {
    expectEngineConstants([geyser], c.constants);
    const boiling = c.boiling.map(([z]) => [z, geyser.boilingC(z)]);
    expect(differences(c.boiling, boiling)).toEqual([]);
    const threshold = c.threshold.map(([z]) => [z, geyser.thresholdW(z)]);
    expect(differences(c.threshold, threshold)).toEqual([]);
  });

  it("fills, heats and empties the shaft as the engine does", () => {
    for (const one of c.shafts) {
      const shaft = one.shaft as geyser.Shaft;
      const way = geyser.cycle(shaft);
      const times = [one.full_s, one.boils_s, one.erupts_s, one.kept];
      expect(differences(times, [way.full_s, way.boils_s, way.erupts_s, way.states.length])).toEqual([]);
      const states = one.states.map(([t]) => [t, geyser.stateAt(way, t as number)]);
      expect(differences(one.states, states)).toEqual([]);
      const erupting = one.erupting.map(([x]) => [x, geyser.erupting(shaft, way, x as number)]);
      expect(differences(one.erupting, erupting)).toEqual([]);
      expect(differences(one.figures, geyser.figures(shaft, way))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.shafts[0].shaft as geyser.Shaft;
    expect(() => geyser.cycle({ ...page, depth_m: 5 })).toThrow(/6 to 20 m deep/);
    expect(() => geyser.cycle({ ...page, power_w: 1e6 })).toThrow(/100000 to 900000 W/);
    expect(() => geyser.cycle({ ...page, inflow_m3_s: Number.NaN })).toThrow(/0.002 to 0.015/);
  });
});

describe("the port of the year's warmth in the ground (cellar)", () => {
  const c = cases.cellar;

  it("has the engine's constants and the old thermometers", () => {
    expectEngineConstants([cellar], c.constants);
    expect(differences(c.readings, cellar.readings())).toEqual([]);
    expect(
      differences(
        c.left,
        c.left.map(([days]) => [days, cellar.leftAfter(days)]),
      ),
    ).toEqual([]);
  });

  it("sinks the year into the ground as the engine does", () => {
    for (const one of c.grounds) {
      expect(differences(one.figures, cellar.figures(one.ground))).toEqual([]);
      const temperatures = one.temperatures.map(([z, day]) => [z, day, cellar.temperatureC(one.ground, z, day)]);
      expect(differences(one.temperatures, temperatures)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.grounds[0].ground;
    expect(() => cellar.figures({ ...page, diffusivity_m2_s: 0 })).toThrow(/diffusivity/);
    expect(() => cellar.figures({ ...page, mean_c: 0.5 })).toThrow(/1 to 15 °C/);
    expect(() => cellar.figures({ ...page, swing_k: Number.NaN })).toThrow(/2 to 15 K/);
    expect(() => cellar.figures({ ...page, depth_m: 16 })).toThrow(/0 to 15 m deep/);
  });
});

describe("the draining vessel's port", () => {
  /** The engine's `run`, replayed through the page's own clock: every hole
   *  plugged, each plug at the first step that starts at or after its moment,
   *  one `advance` a step, a sample every so many steps. */
  function replay(c: (typeof cases.vessel)[number]) {
    const v = c.vessel;
    const pending = [...c.plugs].sort((a, b) => a.at_s - b.at_s);
    const opened = v.holes_m.map(() => false);
    const steps = Math.ceil(c.duration_s / vessel.STEP_S - 1e-9);
    const every = Math.max(1, Math.round(1 / (cases.inputs.vessel.samples_per_s * vessel.STEP_S)));
    const out = { t_s: [] as number[], level_m: [] as number[], outflow_l_min: [] as number[] };
    const ranges: number[][] = v.holes_m.map(() => []);
    let state = vessel.filled(v);
    for (let n = 0; n <= steps; n++) {
      const t = n * vessel.STEP_S;
      while (pending.length && pending[0].at_s <= t) {
        const plug = pending.shift()!;
        opened[plug.hole] = plug.opened;
      }
      if (n % every === 0 || n === steps) {
        out.t_s.push(t);
        out.level_m.push(state.level_m);
        out.outflow_l_min.push(vessel.outflow(v, state.level_m, opened));
        v.holes_m.forEach((y, i) => ranges[i].push(opened[i] ? vessel.jetRange(v, state.level_m, y) : 0.0));
      }
      if (n < steps) state = vessel.advance(v, state, opened, (n + 1) * vessel.STEP_S);
    }
    return { ...out, ranges_m: ranges };
  }

  it("drains as the engine does under the hand's plugs: the level, the outflow, the jets and the figures", () => {
    const { levels, times } = cases.inputs.vessel;
    for (const c of cases.vessel) {
      const v = c.vessel;
      expect(differences(c.figures, vessel.figures(v))).toEqual([]);
      expect(
        differences(
          c.ranges,
          levels.map((h) => v.holes_m.map((y) => vessel.jetRange(v, h, y))),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.exact,
          v.holes_m.map((y) => times.map((t) => vessel.levelExact(v, y, t))),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.drain_s,
          v.holes_m.map((y) => vessel.drainTime(v, y)),
        ),
      ).toEqual([]);
      expect(differences(c.run, replay(c))).toEqual([]);
    }
  });

  it("steps by frames of any length to the bit of whole steps, a frame never splitting a step", () => {
    const v = cases.vessel[0].vessel;
    const opened = [true, false, true];
    let framed = vessel.filled(v);
    let stepped = vessel.filled(v);
    // Frames of 1/60 s, every seventh a dropped one of 50 ms, as a browser gives them.
    let clock = 0;
    for (let frame = 0; clock < 20; frame++) {
      clock = Math.min(20, clock + (frame % 7 === 3 ? 0.05 : 1 / 60));
      framed = vessel.advance(v, framed, opened, clock);
    }
    for (let n = 0; n < 4000; n++)
      stepped = { steps: n + 1, level_m: vessel.step(v, stepped.level_m, opened, vessel.STEP_S) };
    expect(framed).toEqual(stepped);
  });
});

describe("the dancing drop's port", () => {
  const c = cases.leidenfrost;
  const { temps, radii } = c;
  const alive = radii.filter((r) => r > 0);

  /** The engine's `run`, replayed through the page's own clock: the drop let
   *  fall at naught, each turn of the knob at the first step that starts at
   *  or after its moment, one `advance` a step, a sample every so many steps. */
  function replay(k: (typeof c.runs)[number]) {
    const h = k.hotplate as leidenfrost.Hotplate;
    const pending = [...k.turns].sort((a, b) => a.at_s - b.at_s);
    let plate = k.plate_c;
    const steps = Math.ceil(k.duration_s / leidenfrost.STEP_S - 1e-9);
    const every = Math.max(1, Math.round(1 / (c.samples_per_s * leidenfrost.STEP_S)));
    const out = { t_s: [] as number[], radius_m: [] as number[], plate_c: [] as number[] };
    let state = leidenfrost.dropped(h);
    for (let n = 0; n <= steps; n++) {
      const t = n * leidenfrost.STEP_S;
      while (pending.length && pending[0].at_s <= t) plate = pending.shift()!.plate_c;
      if (n % every === 0 || n === steps) {
        out.t_s.push(t);
        out.radius_m.push(state.radius_m);
        out.plate_c.push(plate);
      }
      if (n < steps) state = leidenfrost.advance(h, state, plate, (n + 1) * leidenfrost.STEP_S);
    }
    return { ...out, gone_s: state.gone_s };
  }

  it("holds the engine's constants, the water's and the vapour's table", () => {
    expectEngineConstants([leidenfrost, shared], c.constants);
    expect(differences(c.capillary_m, leidenfrost.capillaryLengthM())).toEqual([]);
  });

  it("finds the film, the vapour, the evaporation number and the touching speed as the engine does", () => {
    expect(
      differences(
        c.plates,
        temps.map((t) => ({
          temp_c: t,
          film_c: leidenfrost.filmC(t),
          vapour: leidenfrost.vapour(t),
          evaporation_number: leidenfrost.evaporationNumber(t),
          contact_speed_m_s: leidenfrost.contactSpeedMS(t),
          film_m: radii.map((r) => leidenfrost.filmM(t, r)),
          film_share: alive.map((r) => leidenfrost.filmShare(t, r)),
        })),
      ),
    ).toEqual([]);
  });

  it("floats, shrinks, steps and lives as long as the engine says on every plate", () => {
    for (const k of c.hotplates) {
      const h = k.hotplate as leidenfrost.Hotplate;
      expect(
        differences(k, {
          hotplate: h,
          floats: temps.map((t) => leidenfrost.floats(h, t)),
          lifetime_s: temps.map((t) => leidenfrost.lifetimeS(h, t)),
          lifetime_small_s: temps.map((t) => leidenfrost.lifetimeS(h, t, 0.0005)),
          shrink_m_s: temps.map((t) => alive.map((r) => leidenfrost.shrinkMS(h, t, r))),
          flux_w_m2: temps.map((t) => alive.map((r) => leidenfrost.undersideFluxWM2(h, t, r))),
          figures: temps.map((t) => leidenfrost.figures(h, t)),
          steps: k.steps.map((s) => ({ ...s, step: leidenfrost.step(h, s.plate_c, s.radius_m, s.dt_s) })),
        }),
      ).toEqual([]);
    }
  });

  it("runs the engine's runs through the page's clock, the hand turning the knob", () => {
    for (const k of c.runs) expect(differences(k.run, replay(k))).toEqual([]);
  });

  it("steps by frames of any length to the bit of whole steps, a frame never splitting a step", () => {
    const h = c.runs[0].hotplate as leidenfrost.Hotplate;
    let framed = leidenfrost.dropped(h);
    let stepped = leidenfrost.dropped(h);
    // Frames of 1/60 s, every seventh a dropped one of 50 ms, as a browser gives them.
    let clock = 0;
    for (let frame = 0; clock < 20; frame++) {
      clock = Math.min(20, clock + (frame % 7 === 3 ? 0.05 : 1 / 60));
      framed = leidenfrost.advance(h, framed, 250, clock);
    }
    for (let n = 0; n < 2000; n++) stepped = leidenfrost.advance(h, stepped, 250, (n + 1) * leidenfrost.STEP_S);
    expect(framed).toEqual(stepped);
  });
});

describe("the falling plates' port", () => {
  it("brakes, falls and draws the currents as the engine does", () => {
    const { times, depths, points, terms } = cases.inputs.plates;
    for (const c of cases.plates) {
      const column = c.column as plates.MagnetColumn;
      const plate = c.plate as plates.Plate;
      expect(differences(c.teeth, plates.teeth(plate))).toEqual([]);
      expect(differences(c.mass_kg, plates.massKg(plate))).toEqual([]);
      expect(differences(c.brake, plates.brake(column, plate))).toEqual([]);
      expect(
        differences(
          c.brake_at,
          depths.map((s) => plates.brakeAt(column, plate, s)),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.motion,
          times.map((t) => plates.motion(column, plate, t)),
        ),
      ).toEqual([]);
      expect(differences(c.figures, plates.figures(column, plate))).toEqual([]);
      expect(
        differences(
          c.stream,
          depths.flatMap((s) => points.map(([x, y]) => plates.stream(column, plate, s, 0.3, x, y, terms))),
        ),
      ).toEqual([]);
    }
  });

  it("holds the plate at the top before it is let go", () => {
    const { column, plate } = cases.plates[0] as { column: plates.MagnetColumn; plate: plates.Plate };
    expect(plates.motion(column, plate, -1)).toEqual([0, 0]);
  });
});

describe("the bouncing ball's port", () => {
  it("strikes, flies and comes to rest as the engine does", () => {
    const times = cases.inputs.bounce_times;
    for (const c of cases.bounce) {
      const ball = c.ball as bounce.BouncingBall;
      const run = bounce.bounces(ball, c.height_m);
      expect(differences(c.terminal_m_s, bounce.terminalSpeed(ball))).toEqual([]);
      expect(differences(c.run, run)).toEqual([]);
      expect(
        differences(
          c.states,
          times.map((t) => bounce.state(ball, c.height_m, run, t)),
        ),
      ).toEqual([]);
      expect(differences(c.figures, bounce.figures(ball, c.height_m))).toEqual([]);
    }
  });

  it("holds the ball over the plate before it is let go", () => {
    const { ball, height_m } = cases.bounce[0] as { ball: bounce.BouncingBall; height_m: number };
    expect(bounce.state(ball, height_m, bounce.bounces(ball, height_m), -1)).toEqual([height_m, 0]);
  });
});

describe("the overhang's port", () => {
  it("finds each layer's footing, the furthest and the even stacks and the blocks a reach takes as the engine does", () => {
    const c = cases.overhang;
    expect(
      differences(
        c.harmonic,
        c.harmonic.map((_, i) => overhang.harmonic(i + 1)),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.even,
        c.even.map((_, i) => overhang.even(i + 1)),
      ),
    ).toEqual([]);
    for (const s of c.stacks) {
      expect(differences(s.layers, overhang.layers(s.lefts))).toEqual([]);
      expect(overhang.holds(s.lefts)).toBe(s.holds);
      expect(differences(s.overhang, overhang.overhang(s.lefts))).toEqual([]);
    }
    for (const [reach, blocks] of c.blocks_for) expect(overhang.blocksFor(reach)).toBe(blocks);
  });
});

describe("the Cartesian diver's port", () => {
  it("shrinks the bubble, finds the hover depth and steps as the engine does", () => {
    const { squeezes, depths } = cases.inputs.diver;
    for (const c of cases.diver) {
      const d = c.diver as diver.Diver;
      const b = c.bottle as diver.Bottle;
      // The engine's run: let go at rest, a steady squeeze, every step's depth and speed.
      const steps: [number, number][] = [[c.start_m, 0]];
      for (let i = 0; i < 1500; i++) steps.push(diver.step(d, b, ...steps[i], c.squeeze_pa));
      expect(
        differences(c.run, {
          depth_m: steps.map((s) => s[0]),
          speed_m_s: steps.map((s) => s[1]),
        }),
      ).toEqual([]);
      expect(
        differences(
          c.hover_m,
          squeezes.map((s) => diver.hoverDepthM(d, s)),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.bubble_m3,
          squeezes.map((s) => depths.map((z) => diver.bubbleM3(d, z, s))),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.lift_n,
          squeezes.map((s) => depths.map((z) => diver.liftN(d, z, s))),
        ),
      ).toEqual([]);
      expect(differences(c.figures, diver.figures(d, b))).toEqual([]);
    }
  });
});

describe("the ship's port", () => {
  it("floats, finds the centre of buoyancy, rolls and draws the curve as the engine does", () => {
    const { steps, angles_deg: angles } = cases.inputs.ship;
    for (const c of cases.ship) {
      const hull = c.hull as ship.Hull;
      const weight = c.weight as ship.Weight;
      // The engine's run: let go at rest at the start's heel, every step's heel and rate.
      const states: [number, number][] = [[c.start_deg * (Math.PI / 180), 0]];
      for (let i = 0; i < steps; i++) states.push(ship.step(hull, weight, c.damping_per_s, ...states[i]));
      expect(differences(c.run, { phi: states.map((s) => s[0]), rate: states.map((s) => s[1]) })).toEqual([]);
      const rad = angles.map((a) => a * (Math.PI / 180));
      expect(differences(c.arm_m, ship.curveM(hull, weight, angles))).toEqual([]);
      expect(
        differences(
          c.centre,
          rad.map((a) => ship.buoyancyCentre(hull, weight, a)),
        ),
      ).toEqual([]);
      expect(
        differences(
          c.waterline,
          rad.map((a) => ship.waterline(ship.section(hull), ship.displacedM2(hull, weight), a)),
        ),
      ).toEqual([]);
      expect(differences(c.gravity_m, ship.gravityM(hull, weight))).toEqual([]);
      expect(differences(c.inertia_kg_m2, ship.inertiaKgM2(hull, weight))).toEqual([]);
      expect(differences(c.figures, ship.figures(hull, weight))).toEqual([]);
    }
  });
});

describe("the colour port", () => {
  it("weighs a spectrum by the observer and shows it as the engine does", () => {
    const c = cases.colour;
    const wavelengths = cases.inputs.colour_wavelengths;
    expect(
      differences(
        c.matching,
        wavelengths.map((nm) => colour.matching(nm)),
      ),
    ).toEqual([]);
    const filters: Record<string, number[]> = {
      red: colour.WAVELENGTHS_NM.map((nm) => 1 / (1 + Math.exp(-(nm - 600) / 15))),
      rayleigh: colour.WAVELENGTHS_NM.map((nm) => (450 / nm) ** 4),
      line: colour.WAVELENGTHS_NM.map((nm) => (nm === 520 ? 1.0 : 0.0)),
    };
    for (const l of c.lamps) {
      const spectrum = colour.lamp(l.kelvin);
      const xyz = colour.tristimulus(spectrum);
      expect(
        differences(l, {
          kelvin: l.kelvin,
          spectrum,
          xyz,
          rgb: colour.linearRgb(xyz),
          seen: Object.fromEntries(Object.entries(filters).map(([name, f]) => [name, colour.seen(spectrum, f)])),
        }),
      ).toEqual([]);
    }
    for (const s of c.screen) expect(differences(s.shown, colour.onScreen(s.rgb))).toEqual([]);
  });
});

describe("the glass-bead rainbow's port", () => {
  it("traces the rays, spreads their light and colours the ring as the engine does", () => {
    const { impacts, wavelengths } = cases.inputs.rainbow;
    for (const c of cases.rainbow) {
      const bead = c.bead as rainbow.Bead;
      const n = rainbow.indexAt(bead, rainbow.SODIUM_NM);
      const ring = rainbow.ring(bead);
      expect(
        differences(c, {
          bead: c.bead,
          index: wavelengths.map((nm) => rainbow.indexAt(bead, nm)),
          exit: impacts.map((b) => rainbow.exitAngle(n, b)),
          share: impacts.map((b) => rainbow.rayShare(n, b)),
          paths: impacts.map((b) => rainbow.trace(n, b)),
          rainbow: [rainbow.rainbowImpact(n), rainbow.rainbowAngle(n)],
          profiles: wavelengths.map((nm) => rainbow.profile(bead, nm)),
          ring: { r: ring.map((x) => x[0]), g: ring.map((x) => x[1]), b: ring.map((x) => x[2]) },
          figures: rainbow.figures(bead),
        }),
      ).toEqual([]);
    }
  });
});

describe("the blue sky's port", () => {
  it("scatters the lamp's light along the tube and the sun's through the air and its ozone as the engine does", () => {
    const lamp = colour.lamp(sky.LAMP_K);
    const sun = colour.lamp(sky.SUN_K);
    for (const c of cases.sky.tubes) {
      const tube = c.tube as sky.Tube;
      const places = [0.0, tube.length_m / 4, tube.length_m / 2, tube.length_m];
      expect(
        differences(c, {
          tube: c.tube,
          side: places.map((at) => sky.sideLight(tube, at)),
          side_hue: places.map((at) => sky.hue(lamp, sky.sideLight(tube, at))),
          side_brightness: places.map((at) => sky.brightness(lamp, sky.sideLight(tube, at))),
          end: sky.endLight(tube),
          end_hue: sky.hue(lamp, sky.endLight(tube)),
          figures: sky.figures(tube),
        }),
      ).toEqual([]);
    }
    for (const c of cases.sky.sun) {
      const h = c.height_deg;
      const ozone = c.ozone;
      expect(
        differences(c, {
          height_deg: h,
          ozone,
          air_mass: sky.airMass(h),
          ozone_light: sky.ozoneLight(h),
          sun: sky.sunLight(h, ozone),
          sun_hue: sky.hue(sun, sky.sunLight(h, ozone)),
          sun_brightness: sky.brightness(sun, sky.sunLight(h, ozone)),
          sky: sky.skyLight(h, ozone),
          sky_hue: sky.hue(sun, sky.skyLight(h, ozone)),
        }),
      ).toEqual([]);
    }
    // Without the argument, the sky has its ozone, as in the engine.
    expect(sky.skyLight(0)).toEqual(sky.skyLight(0, true));
    for (const c of cases.sky.down) expect(differences(c.light, sky.scatteredDown(c.tau, c.m))).toEqual([]);
  });
});

describe("the soap film's port", () => {
  it("finds the tear, the equal areas and both catenoids where the engine does, a hair either side of each", () => {
    const c = cases.film;
    expect(
      differences(c.constants, {
        tangent_t: film.TANGENT_T,
        tear_ratio: film.TEAR_RATIO,
        equal_t: film.EQUAL_T,
        equal_ratio: film.EQUAL_RATIO,
      }),
    ).toEqual([]);
    expect(
      differences(
        c.spans,
        c.spans.map(([t]) => [t, film.span(t)]),
      ),
    ).toEqual([]);
    for (const k of c.cases) {
      const both = film.catenoids(k.rings);
      expect(differences(k.catenoids, both)).toEqual([]);
      expect(film.tears(k.rings)).toBe(k.tears);
      expect(differences(k.figures, film.figures(k.rings))).toEqual([]);
      const profile =
        both && both.map((cat) => c.zs.map((z) => film.radiusAt(cat.neck_m, (z * k.rings.distance_m) / 2)));
      expect(differences(k.profile, profile)).toEqual([]);
    }
  });
});

describe("the double slit's port", () => {
  it("lights the wall behind two slits, and one, under a laser and white light as the engine does", () => {
    const nms = cases.inputs.slits_nm;
    for (const c of cases.slits) {
      const s = c.slits as slits.Slits;
      const span = (1.5 * 700e-9 * s.distance_m) / s.width_m;
      const ys = Array.from({ length: 81 }, (_, k) => span * ((2 * k) / 80 - 1));
      const channels = (pattern: number[][]) => ({
        r: pattern.map((p) => p[0]),
        g: pattern.map((p) => p[1]),
        b: pattern.map((p) => p[2]),
      });
      expect(
        differences(c, {
          slits: c.slits,
          both: nms.map((nm) => ys.map((y) => slits.intensity(s, nm, y))),
          one: nms.map((nm) => ys.map((y) => slits.intensity(s, nm, y, false))),
          dark: nms.map((nm) => [0, 1, 2, 3].map((k) => slits.darkM(s, nm, k))),
          laser: nms.map((nm) => slits.laserColour(nm)),
          laser_both: channels(slits.laserPattern(s, 532.0, ys)),
          laser_one: channels(slits.laserPattern(s, 650.0, ys, false)),
          white_both: channels(slits.whitePattern(s, ys)),
          white_one: channels(slits.whitePattern(s, ys, false)),
          figures: nms.map((nm) => slits.figures(s, nm)),
        }),
      ).toEqual([]);
    }
  });
});

describe("the Faraday cage's port", () => {
  it("relaxes every cage and reads its field between the grid's points as the engine does", () => {
    const points = cases.cage.points as [number, number][];
    for (const c of cases.cage.cages) {
      const relaxed = cage.relax(c.bars);
      const early = cage.start(c.bars);
      const changes = [0, 1, 2].map(() => cage.sweep(c.bars, early));
      // The engine's default cage, 1 m and 100 kV/m, with the case's bars.
      const shown: Partial<cage.CageFigures> = cage.figures({ radius_m: 1.0, bars: c.bars, field_v_m: 1e5 });
      delete shown.last_change_v;
      expect(
        differences(c, {
          bars: c.bars,
          held: cage.held(c.bars),
          first_changes: changes,
          after_three: Array.from(early.slice(0, cage.ROWS * cage.COLUMNS)),
          phi: Array.from(relaxed.phi),
          radial: Array.from(relaxed.radial),
          turning: Array.from(relaxed.turning),
          settled_after: relaxed.settled_after,
          centre: cage.centreShare(relaxed),
          surface: cage.surfaceShare(relaxed),
          fields: points.map(([x, y]) => cage.field(relaxed, x, y)),
          figures: shown,
        }),
      ).toEqual([]);
    }
  });
});

describe("the stroboscope's port", () => {
  it("sees every wheel's spokes and mark turn, stand and take a flash rate as the engine does", () => {
    const c = cases.strobe;
    expectEngineConstants([strobe], c.constants);
    const sweep = c.sweep_hz;
    for (const w of c.wheels) {
      const wheel = w.wheel as strobe.Strobe;
      const f = strobe.turnHz(wheel.rpm);
      expect(
        differences(w, {
          wheel: w.wheel,
          figures: strobe.figures(wheel),
          seen_hz: sweep.map((rate) => strobe.seenHz(f, rate, wheel.spokes)),
          mark_hz: sweep.map((rate) => strobe.seenHz(f, rate, 1)),
          steps: sweep.map((rate) => strobe.seenStep(f, rate, wheel.spokes)),
          angles_deg: c.flashes.map((j) => strobe.angleDeg(f, wheel.flash_hz, j)),
          still_wide_hz: strobe.stillFlashHz(f, wheel.spokes, 0.5, 1000.0, 12),
        }),
      ).toEqual([]);
    }
  });
});

describe("the Pulfrich pendulum's port", () => {
  it("sees every pendulum's bob with each eye, where their lines cross and the oval they make, as the engine does", () => {
    const c = cases.pulfrich;
    expectEngineConstants([pulfrich], c.constants);
    for (const k of c.pendulums) {
      const p = k.pendulum as pulfrich.Pulfrich;
      expect(
        differences(k, {
          pendulum: k.pendulum,
          figures: pulfrich.figures(p),
          eyes: c.times.map((t) => pulfrich.eyesSeeM(p, t)),
          seen: c.times.map((t) => pulfrich.seenM(p, t)),
          depth: c.times.map((t) => pulfrich.depthM(p, t)),
          path: pulfrich.pathM(p),
          turn_m2: pulfrich.turnM2(p),
          light_share: pulfrich.lightShare(p.density),
        }),
      ).toEqual([]);
    }
    for (const x of c.crossings) {
      const [left, right, distance, eyes] = x.at;
      expect(differences(x.crossing, pulfrich.crossingM(left, right, distance, eyes))).toEqual([]);
    }
  });

  it("refuses lines of sight that part, as the engine does", () => {
    // The left eye's picture 7 cm left of the right eye's, the eyes 6.3 cm apart.
    expect(() => pulfrich.crossingM(-0.07, 0.0, 2.0)).toThrow(RangeError);
  });
});

describe("the moiré's port", () => {
  // The light seen from afar, ½ − |δ − n|, is the engine's alone (the page
  // draws the lines and lets the eye see it): written out here on the port's
  // shift δ, with Python's `math.floor(v + 0.5)` for the nearest whole n.
  const nearest = (value: number) => Math.floor(value + 0.5);
  const seen = (sheets: moire.Moire, x: number, y: number) => {
    const d = moire.shift(sheets, x, y);
    return 0.5 - Math.abs(d - nearest(d));
  };

  it("counts the lines, the light seen from afar and the bands of every pair of sheets as the engine does", () => {
    const c = cases.moire;
    expectEngineConstants([moire], c.constants);
    const places = c.places as [number, number][];
    for (const s of c.sheets) {
      const sheets = s.sheets as moire.Moire;
      expect(
        differences(s, {
          sheets: s.sheets,
          figures: moire.figures(sheets),
          gradient: moire.gradient(sheets),
          dark_m: moire.darkBandsM(sheets, c.reach_m),
          bottom: places.map(([x, y]) => moire.bottomLines(sheets, x, y)),
          top: places.map(([x, y]) => moire.topLines(sheets, x, y)),
          shift: places.map(([x, y]) => moire.shift(sheets, x, y)),
          seen: places.map(([x, y]) => seen(sheets, x, y)),
          sweep_m: c.angles_deg.map((deg) => moire.spacingM({ ...sheets, angle_deg: deg })),
        }),
      ).toEqual([]);
    }
    expect(c.nearest.map(([v]) => [v, nearest(v)])).toEqual(c.nearest);
  });
});

describe("the square wheels' port", () => {
  // The road's slope is the engine's alone (its pose and the port's take the
  // tangent themselves): written out here on the port's bump and place in it.
  const roadSlope = (wheel: wheels.Wheel, name: wheels.Road, x: number) =>
    name === "flat" ? 0.0 : -Math.sinh(wheels.arc(wheel, x)[1] / wheel.inradius_m);

  it("lays every road, sets every wheel on it and finds the triangle's cut as the engine does", () => {
    const c = cases.wheels;
    // The sides the server takes; the page offers 3 to 6, inside them.
    expectEngineConstants([wheels], c.constants, ["FEWEST_SIDES", "MOST_SIDES"]);
    for (const w of c.wheels) {
      const wheel = w.wheel as wheels.Wheel;
      const road = (name: wheels.Road) => {
        const places = w.roads[name].places;
        const poses = places.map((x) => wheels.pose(wheel, name, x));
        const corners = poses.flatMap((p) => wheels.corners(wheel, p));
        return {
          bump_m: wheels.bumpM(wheel, name),
          places,
          road: places.map((x) => wheels.roadM(wheel, name, x)),
          slope: places.map((x) => roadSlope(wheel, name, x)),
          axle_m: poses.map((p) => p.axle_m),
          turn_rad: poses.map((p) => p.turn_rad),
          contact_x_m: poses.map((p) => p.contact_x_m),
          contact_m: poses.map((p) => p.contact_m),
          corner_x: corners.map(([x]) => x),
          corner_y: corners.map(([, y]) => y),
          reach: poses.map((p) => wheels.reachM(wheel, p.turn_rad)),
          cut: places.map((x) => wheels.cutM(wheel, name, x)),
        };
      };
      expect(
        differences(w, {
          wheel: w.wheel,
          side_m: wheels.sideM(wheel),
          corner_m: wheels.cornerM(wheel),
          half_bump_m: wheels.halfBumpM(wheel),
          figures: wheels.figures(wheel),
          cut: wheels.deepestCut(wheel),
          roads: { catenary: road("catenary"), flat: road("flat") },
        }),
      ).toEqual([]);
    }
  });
});

describe("the rollers' port", () => {
  it("lays every roller under the board, pushes it and draws it as the engine does", () => {
    const c = cases.rollers;
    expectEngineConstants([rollers], c.constants);
    for (const k of c.rollers) {
      const roller = k.roller as rollers.Roller;
      const directions = k.directions;
      const start = (s: (typeof k.starts)[number]) => {
        const poses = s.pushes.map((push) => rollers.pose(roller, push, s.start, 0.4));
        const drawn = poses
          .filter((_, i) => i % 4 === 0)
          .flatMap((p) => rollers.placed(p, rollers.outline(roller, 30)));
        return {
          start: s.start,
          pushes: s.pushes,
          turn: s.pushes.map((push) => rollers.turnRad(roller, s.start, push)),
          turn_rad: poses.map((p) => p.turn_rad),
          centre_x_m: poses.map((p) => p.centre_x_m),
          centre_m: poses.map((p) => p.centre_m),
          contact_x_m: poses.map((p) => p.contact_x_m),
          top_x_m: poses.map((p) => p.top_x_m),
          board_m: poses.map((p) => p.board_m),
          drawn_x: drawn.map(([x]) => x),
          drawn_y: drawn.map(([, y]) => y),
        };
      };
      const shape = rollers.outline(roller, 40);
      expect(
        differences(k, {
          roller: k.roller,
          directions,
          h: directions.map((t) => rollers.support(roller, t)[0]),
          slope: directions.map((t) => rollers.support(roller, t)[1]),
          // The width across a direction, the engine's `width_m`: the support
          // function's two sides, as the port's pose adds them for the board.
          width: directions.map((t) => rollers.support(roller, t)[0] + rollers.support(roller, t + Math.PI)[0]),
          rolled: directions.map((t) => rollers.rolledM(roller, t)),
          outline_x: shape.map(([x]) => x),
          outline_y: shape.map(([, y]) => y),
          area_m2: rollers.areaM2(roller),
          figures: rollers.figures(roller),
          starts: k.starts.map(start),
        }),
      ).toEqual([]);
    }
  });
});

describe("the hyperbolic slot's port (slot)", () => {
  it("turns every rod, meets the pane, cuts its section and measures the room as the engine does", () => {
    const c = cases.slot;
    expectEngineConstants([slot], c.constants);
    for (const k of c.rods) {
      const rod = k.rod as slot.Rod;
      const along = [-0.5, -0.1, 0.0, 0.07, 0.4];
      const heights = [-0.3, -0.25, -0.1, 0.0, 0.02, 0.25];
      const about = k.about.x.map((x, i) => [x, k.about.z[i]] as const);
      const turned = (t: (typeof k.turns)[number]) => {
        const turn = t.turn_deg * TO_RAD;
        const s = slot.section(rod, turn);
        const points = along.map((a) => slot.axisPoint(rod, turn, a));
        const drawn = s === null ? [] : slot.outline(s, 12);
        return {
          turn_deg: t.turn_deg,
          axis_x: points.map((p) => p[0]),
          axis_y: points.map((p) => p[1]),
          axis_z: points.map((p) => p[2]),
          crossing: slot.crossing(rod, turn),
          in_pane: slot.inPane(rod, turn),
          section: s,
          outline_x: drawn.map(([x]) => x),
          outline_z: drawn.map(([, z]) => z),
          room: { hyperbola: slot.roomM(rod, "hyperbola", turn), arc: slot.roomM(rod, "arc", turn) },
        };
      };
      const edge = (name: slot.Slot) => {
        const [inner, outer] = slot.edges(rod, name, 11);
        return {
          inner: { x: inner.map(([x]) => x), z: inner.map(([, z]) => z) },
          outer: { x: outer.map(([x]) => x), z: outer.map(([, z]) => z) },
        };
      };
      expect(
        differences(k, {
          rod: k.rod,
          half_width_m: slot.halfWidthM(rod),
          semi_axis_m: slot.semiAxisM(rod),
          bend_m: slot.bendM(rod),
          through_rad: slot.throughRad(rod),
          arc: slot.arc(rod),
          radius: heights.map((z) => slot.radiusM(rod, z)),
          turns: k.turns.map(turned),
          about: {
            x: k.about.x,
            z: k.about.z,
            nearest: about.map(([x, z]) => slot.nearest(rod, x, z)),
            off: {
              hyperbola: about.map(([x, z]) => slot.offMiddleM(rod, "hyperbola", x, z)),
              arc: about.map(([x, z]) => slot.offMiddleM(rod, "arc", x, z)),
            },
            on_pane: about.map(([x, z]) => slot.onPane(x, z)),
          },
          edges: { hyperbola: edge("hyperbola"), arc: edge("arc") },
          figures: slot.figures(rod),
        }),
      ).toEqual([]);
    }
  });
});

describe("unstirring's port", () => {
  const c = cases.unstir;
  /** A step: the cylinder's turn, rad, and how long it took, s. */
  type Move = [number, number];
  const moves = c.moves as Move[];

  /** The engine's `run`, built from the page's `step`: the drop through `moves`. */
  const runFrom = (couette: unstir.Couette, through: readonly Move[], ink: unstir.Ink) =>
    through.reduce((now, [turn, dt]) => unstir.step(couette, now, turn, dt), ink);

  // What the page does without, written out here as the engine has it: its
  // steady crank (the page turns by the browser's frames), the Couette
  // profile's A and B and the liquid's speed v = A·r + B/r (the page draws
  // only the shares), and the wander each way, the drop's spread over √2.
  const cranked = (turns: number, pace: number, frame: number): Move[] => {
    const total = turns * 2 * Math.PI;
    const per = (total < 0 || Object.is(total, -0) ? -1 : 1) * pace * frame;
    const whole = Math.floor(Math.abs(total) / Math.abs(per));
    const out: Move[] = Array.from({ length: whole }, () => [per, frame]);
    const rest = total - whole * per;
    if (rest !== 0) out.push([rest, Math.abs(rest) / pace]);
    return out;
  };
  const coefficients = (couette: unstir.Couette, rate: number): [number, number] => {
    const inner2 = couette.inner_m ** 2;
    const outer2 = couette.outer_m ** 2;
    return [(-rate * inner2) / (outer2 - inner2), (rate * inner2 * outer2) / (outer2 - inner2)];
  };
  const speedMS = (couette: unstir.Couette, rate: number, r: number) => {
    const [a, b] = coefficients(couette, rate);
    return a * r + b / r;
  };
  const wanderedM = (a: unstir.Ink, b: unstir.Ink) => unstir.apartM(a, b) / Math.sqrt(2);

  it("has the engine's constants, generator, walls and crank", () => {
    // Glycerine's density comes with the defaults the page fetches; the crank's
    // frame is the server's (the page steps the browser's); the most points
    // bound what the server takes; Taylor's 1708 is the texts'.
    expectEngineConstants([unstir], c.constants, ["GLYCERINE_KG_M3", "FRAME_S", "MOST_PARTICLES", "TAYLOR_CRITICAL"]);
    for (const d of c.draws) {
      let state = d.seed;
      const values: number[] = [];
      for (let i = 0; i < d.values.length; i++) {
        let x: number;
        [state, x] = unstir.uniform(state);
        values.push(x);
      }
      expect(values).toEqual(d.values);
      expect(state).toBe(d.state);
    }
    expect(
      differences(
        c.reflects,
        c.reflects.map(([r, inner, outer]) => [r, inner, outer, unstir.reflect(r, inner, outer)]),
      ),
    ).toEqual([]);
    for (const k of c.cranks) {
      const crank = cranked(k.turns, k.pace, k.frame);
      expect(
        differences({ turn: k.turn, dt: k.dt }, { turn: crank.map((m) => m[0]), dt: crank.map((m) => m[1]) }),
      ).toEqual([]);
    }
  });

  it.each(c.couettes.map((k) => [k.couette.viscosity_pa_s, k] as const))(
    "turns, kicks and measures the drop as the engine does, at %s Pa·s",
    (_viscosity, k) => {
      const couette = k.couette as unstir.Couette;
      const first = unstir.start(couette);
      let ink = first;
      let from = 0;
      const snapshots = k.snapshots.map((s) => {
        ink = runFrom(couette, moves.slice(from, s.until), ink);
        from = s.until;
        return { until: s.until, ink, apart_m: unstir.apartM(first, ink), wandered_m: wanderedM(first, ink) };
      });
      expect(
        differences(k, {
          couette: k.couette,
          figures: unstir.figures(couette),
          places_m: k.places_m,
          shares: k.places_m.map((r) => unstir.share(couette, r)),
          speeds_m_s: c.rates.map((rate) => k.places_m.map((r) => speedMS(couette, rate, r))),
          coefficients: c.rates.map((rate) => coefficients(couette, rate)),
          reynolds: c.rates.map((rate) => unstir.reynolds(couette, rate)),
          taylor: c.rates.map((rate) => unstir.taylor(couette, rate)),
          wander_m: c.times.map((t) => unstir.wanderM(couette, t)),
          start: first,
          snapshots,
        }),
      ).toEqual([]);
    },
  );

  it("steps the drop frame by frame through all the moves at once to the engine's last snapshot", () => {
    const k = c.couettes[0];
    const couette = k.couette as unstir.Couette;
    const last = k.snapshots[k.snapshots.length - 1];
    let ink = unstir.start(couette);
    for (const [turn, dt] of moves.slice(0, last.until)) ink = unstir.step(couette, ink, turn, dt);
    expect(differences(last.ink, ink)).toEqual([]);
  });
});

describe("the convection cells' port (convection)", () => {
  const c = cases.convection;

  /** The engine's `run`, built from the page's `step`: the amplitude every
   *  `stepS` for `seconds`, from the disturbance. */
  const runFrom = (layer: convection.Layer, seconds: number, stepS: number) => {
    const f = convection.figures(layer);
    const out = [convection.SEED];
    for (let i = 0; i < Math.round(seconds / stepS); i++) {
      out.push(convection.step(out[out.length - 1], f.epsilon, stepS / f.settle_s));
    }
    return out;
  };

  it("keeps the engine's constants: Gelest's three oils, the disturbance, the solver's steps", () => {
    expectEngineConstants([convection], c.constants);
  });

  it("finds each top's threshold, the rolls' shape and time and the neutral curve as the engine does", () => {
    for (const k of c.tops) {
      const top = k.top as convection.Top;
      expect(
        differences(
          { onset: k.onset, shape: k.shape, neutral: k.neutral },
          {
            onset: convection.onset(top),
            shape: convection.shape(top),
            neutral: c.wavenumbers.map((a) => convection.neutralRayleigh(top, a)),
          },
        ),
      ).toEqual([]);
    }
  });

  it("gives every layer the engine's figures and grows its rolls from the disturbance as it does", () => {
    for (const k of c.layers) {
      const layer = k.layer as convection.Layer;
      expect(
        differences(
          { figures: k.figures, run: k.run },
          { figures: convection.figures(layer), run: runFrom(layer, c.run_s, c.step_s) },
        ),
      ).toEqual([]);
    }
  });

  it("steps the amplitude exactly: dying, at the threshold, growing, long dead and far past it", () => {
    expect(
      differences(
        c.steps,
        c.steps.map(({ amplitude, eps, time_tau }) => ({
          amplitude,
          eps,
          time_tau,
          after: convection.step(amplitude, eps, time_tau),
        })),
      ),
    ).toEqual([]);
  });

  it("refuses what is no exhibit, as the engine does", () => {
    const layer = c.layers[0].layer as convection.Layer;
    expect(() => convection.figures({ ...layer, depth_m: 0.001 })).toThrow(/2 to 20 mm/);
    expect(() => convection.figures({ ...layer, heating_k: 41 })).toThrow(/0 to 40 K/);
    expect(() => convection.figures({ ...layer, oil: "olive" as convection.OilName })).toThrow(/oil is one of/);
    expect(() => convection.onset("sieve" as convection.Top)).toThrow(/top is one of/);
    expect(() => convection.neutralRayleigh("lid", 0.1)).toThrow(/wavenumber/);
    expect(() => convection.step(0, 0.1, 1)).toThrow(/positive/);
    expect(() => convection.step(0.1, 0.1, -1)).toThrow(/forward/);
  });
});

describe("the third polarising filter's port", () => {
  it("lets each filter of a stack, ideal or real, pass the light the engine does", () => {
    for (const c of cases.polarizer) {
      const sheet = c.sheet as polarizer.Sheet;
      expect(
        differences(c, {
          sheet: c.sheet,
          stacks: c.stacks.map((s) => ({ angles: s.angles, through: polarizer.through(s.angles, sheet) })),
          three: c.three.map((t) => ({
            last_deg: t.last_deg,
            middles: t.middles,
            light: t.middles.map((m) => polarizer.three(m, sheet, t.last_deg)),
          })),
          between: c.between.map((b) => ({
            between: b.between,
            angles: polarizer.evenly(b.between),
            light: polarizer.stacked(b.between, sheet),
          })),
          figures: polarizer.figures(sheet),
        }),
      ).toEqual([]);
    }
  });

  it("keeps the engine's sheets", () => {
    expect(cases.polarizer.map((c) => c.sheet).slice(0, 2)).toEqual([polarizer.IDEAL, polarizer.POLAROID]);
  });
});

describe("cold or warm?'s port", () => {
  const { times } = cases.contact;
  /** The engine's blocks: the page has them from the defaults it fetches. */
  const materials = cases.contact.materials as Record<contact.MaterialName, contact.Material>;

  /** The engine's `figures` of a table, made of what the page calls for one
   *  block at a time: every block's touch and melting time, and the
   *  aluminium's and the plastic's minute. */
  function figuresOf(table: contact.Table) {
    const ordered = contact.MATERIAL_NAMES.map((name) => materials[name]);
    const { aluminium, plastic } = materials;
    return {
      touches: ordered.map((m) => ({
        effusivity: contact.effusivity(m),
        finger_c: contact.fingerC(m, table),
        first_second_j_m2: contact.fingerHeatJM2(m, table, 1.0),
      })),
      melt_s: ordered.map((m) => contact.meltTimeS(m, table)),
      aluminium_minute_m: contact.meltedM(aluminium, table, 60.0),
      plastic_minute_m: contact.meltedM(plastic, table, 60.0),
      plastic_over_aluminium: contact.meltTimeS(plastic, table) / contact.meltTimeS(aluminium, table),
      aluminium_depth_minute_m: contact.depthM(aluminium, 60.0),
      plastic_depth_minute_m: contact.depthM(plastic, 60.0),
    };
  }

  // The flux e·ΔT/√(π·t) is the engine's alone (the page writes it as an
  // equation): written out here on the port's effusivity.
  const fluxWM2 = (m: contact.Material, blockC: number, surfaceC: number, tS: number) =>
    (contact.effusivity(m) * (blockC - surfaceC)) / Math.sqrt(Math.PI * tS);

  it("finds the fingertip, the heat, the depth and the ice on every block as the engine does", () => {
    for (const c of cases.contact.tables) {
      const table = c.table as contact.Table;
      expect(
        differences(c, {
          table: c.table,
          figures: figuresOf(table),
          blocks: c.blocks.map((b) => {
            const m = materials[b.name as contact.MaterialName];
            return {
              name: b.name,
              effusivity: contact.effusivity(m),
              diffusivity: contact.diffusivity(m),
              finger_c: contact.fingerC(m, table),
              finger_heat_j_m2: times.map((s) => contact.fingerHeatJM2(m, table, s)),
              heat_j_m2: times.map((s) => contact.heatJM2(m, table.room_c, contact.ICE_C, s)),
              flux_w_m2: times.filter((s) => s > 0).map((s) => fluxWM2(m, table.room_c, contact.ICE_C, s)),
              depth_m: times.map((s) => contact.depthM(m, s)),
              melted_m: times.map((s) => contact.meltedM(m, table, s)),
              melted_share: times.map((s) => contact.meltedShare(m, table, s)),
              melt_s: contact.meltTimeS(m, table),
              melt_mm_s: contact.meltTimeS(m, table, 1e-3),
            };
          }),
        }),
      ).toEqual([]);
    }
  });

  it("keeps the engine's constants and the order of its blocks", () => {
    expect(Object.keys(cases.contact.materials)).toEqual(contact.MATERIAL_NAMES);
    // The room, the hand and the cube are the exhibit's table, which comes
    // with the defaults the page fetches, as do its blocks and its skin.
    expectEngineConstants([contact], cases.contact.constants, ["ROOM_C", "HAND_C", "CUBE_M"]);
  });
});

describe("milk now or later?'s port", () => {
  it("cools the black coffee, warms the milk, pours and counts the heat given off as the engine does", () => {
    for (const c of cases.coffee) {
      const cups = c.cups as coffee.Cups;
      expect(
        differences(c, {
          cups: c.cups,
          figures: coffee.figures(cups),
          times: c.times,
          black_c: c.times.map((t) => coffee.blackC(cups, t)),
          milk_c: c.times.map((t) => coffee.milkC(cups, t)),
          pours: c.pours.map((p) => ({
            pour_s: p.pour_s,
            mug_c: c.times.map((t) => coffee.mugC(cups, p.pour_s, t)),
            lost_j: c.times.map((t) => coffee.lostJ(cups, p.pour_s, t)),
          })),
        }),
      ).toEqual([]);
    }
  });

  it("knows every place the milk waits, in the engine's order", () => {
    expect([...new Set(cases.coffee.map((c) => c.cups.milk))]).toEqual(coffee.MILKS);
  });
});

describe("the water jet's port", () => {
  it("bends the jet, traces the beam through it and lets its light out as the engine does", () => {
    const { along, cosines } = cases.inputs.jet;
    for (const c of cases.jet) {
      const j = c.jet as jet.Jet;
      const land = jet.landingM(j);
      expect(
        differences(c, {
          jet: c.jet,
          speed_m_s: jet.speedMS(j),
          bend_radius_m: jet.bendRadiusM(j),
          landing_m: land,
          critical: jet.criticalAngle(j.index),
          axis: along.map((s) => jet.axisY(j, s * land)),
          normal: along.map((s) => jet.axisNormal(j, s * land)),
          reflectance: cosines.map((cos) => jet.reflectance(j.index, cos)),
          beams: c.beams.map(({ tilt_deg }) => {
            const b = jet.beam(j, tilt_deg);
            return { tilt_deg, beam: b, figures: jet.figuresOf(j, b) };
          }),
        }),
      ).toEqual([]);
    }
  });
});

describe("the standing string's port", () => {
  it("answers the cord's tones, its steady swing and its stepped modes as the engine does", () => {
    const c = cases.string;
    expect(c.constants).toEqual({
      MODES: string.MODES,
      VIBRATOR_HZ: string.VIBRATOR_HZ,
      MAX_DRIVE_HZ: string.MAX_DRIVE_HZ,
      MAX_STEP_S: string.MAX_STEP_S,
    });
    for (const k of c.cords) {
      const cord = k.cord as string.Cord;
      const f1 = string.modeHz(cord, 1);
      const drives = [0.3, 1.0, 1.5, 3.0, 4.6].map((share) => share * f1);
      const xs = c.points.map((p) => cord.length_m * p);
      let s = string.start();
      const frames = k.run.frames.map((frame) => {
        for (let i = 0; i < frame.count; i++) s = string.step(cord, s, frame.drive_hz, frame.dt);
        return {
          drive_hz: frame.drive_hz,
          dt: frame.dt,
          count: frame.count,
          t: s.t,
          theta: s.theta,
          q: s.q,
          v: s.v,
          place_m: xs.map((x) => string.placeM(cord, s, x)),
          rate_m_s: xs.map((x) => string.rateMS(cord, s, frame.drive_hz, x)),
          swing_m: xs.map((x) => string.swingM(cord, s, frame.drive_hz, x)),
          strobe_m: xs.map((x) => string.strobeM(cord, s, frame.drive_hz, x, c.phase)),
        };
      });
      expect(
        differences(k, {
          cord: k.cord,
          wave_speed_m_s: string.waveSpeedMS(cord),
          modes_hz: [1, 2, 3, 4, 5, 6].map((n) => string.modeHz(cord, n)),
          drives_hz: drives,
          half_waves: drives.map((f) => string.halfWaves(cord, f)),
          pulls_n: [0.5, 1, 2.5, 3].map((n) => string.pullN(cord, string.VIBRATOR_HZ, n)),
          wavenumber: drives.map((f) => [...string.wavenumber(cord, f)]),
          widest_m: drives.map((f) => string.widestM(cord, f)),
          run: { frames },
        }),
      ).toEqual([]);
    }
  });

  it("refuses a drive past its range and a step longer than a frame", () => {
    const cord = cases.string.cords[0].cord as string.Cord;
    expect(() => string.step(cord, string.start(), 0, 0.01)).toThrow();
    expect(() => string.step(cord, string.start(), 10, 0.06)).toThrow();
    expect(() => string.modeHz(cord, 0)).toThrow();
  });
});

describe("the beats' port", () => {
  it("detunes a fork with its rider and sounds the pair as the engine does", () => {
    const c = cases.beats;
    expect(
      differences(
        c.shape,
        Array.from({ length: 11 }, (_, k) => beats.modeShape(k / 10)),
      ),
    ).toEqual([]);
    const { span_s: span, steps } = cases.inputs.beats_times;
    const times = Array.from({ length: steps + 1 }, (_, k) => (span * k) / steps);
    for (const f of c.forks) {
      const fork = f.fork as beats.Fork;
      const second = beats.frequencyHz(fork, f.riders[2].rider as beats.Rider);
      expect(
        differences(f, {
          fork: f.fork,
          riders: f.riders.map((r) => ({
            rider: r.rider,
            hz: beats.frequencyHz(fork, r.rider as beats.Rider),
            figures: beats.figures(fork, r.rider as beats.Rider),
          })),
          loudness: times.map((t) => beats.loudness(fork.frequency_hz, second, fork.decay_s, t)),
          sound: times.map((t) => beats.sound(fork.frequency_hz, second, fork.decay_s, t)),
        }),
      ).toEqual([]);
    }
  });
});

describe("the Doppler port", () => {
  // The pitch at an angle, f·c/|c − v·cos θ|, is the engine's alone (the page
  // hears the pitch from `heard`): written out here on the case's pass.
  const pitchHz = (p: doppler.Pass, cosTheta: number) =>
    (p.tone_hz * p.sound_m_s) / Math.abs(p.sound_m_s - p.speed_m_s * cosTheta);

  it("sends the fronts, finds when what is heard left the horn and its pitch as the engine does", () => {
    const c = cases.doppler;
    // The exhibit's speed comes with the defaults the page fetches.
    expectEngineConstants([doppler], c.constants, ["EXHIBIT_SPEED_M_S"]);
    for (const k of c.passes) {
      const p = k.pass as doppler.Pass;
      expect(
        differences(k, {
          pass: k.pass,
          mach: doppler.mach(p),
          figures: doppler.figures(p),
          window: doppler.windowS(p),
          emitted: c.times.map((t) => doppler.emittedS(p, t)),
          heard: c.times.map((t) => doppler.heard(p, t)),
          arrival: c.sent.map((s) => doppler.arrivalS(p, s)),
          position: c.times.map((t) => doppler.positionM(p, t)),
          pitch: c.cosines.map((cos) => pitchHz(p, cos)),
          fronts: c.fronts_at.map((t) => doppler.fronts(p, t, doppler.ROAD_M * 2)),
        }),
      ).toEqual([]);
    }
  });

  it("refuses fronts at no interval", () => {
    const fast = cases.doppler.passes[4].pass as doppler.Pass;
    expect(() => doppler.fronts(fast, 0, 10, 0)).toThrow();
  });
});

describe("Rubens' flame tube's port (rubens)", () => {
  const c = cases.rubens;

  it("keeps the engine's constants, the flow's dip and its turn among them", () => {
    expectEngineConstants([rubens], c.constants);
  });

  it("averages the root over a swing and finds the elliptic integrals as the engine does", () => {
    expect(differences(c.flows, c.ratios.map(rubens.flow))).toEqual([]);
    expect(differences(c.elliptic, c.parameters.map(rubens.elliptic))).toEqual([]);
  });

  it("sounds every pipe at every tone, and lights its flames, as the engine does", () => {
    for (const k of c.tubes) {
      const tube = k.tube as rubens.Tube;
      const xs = c.places.map((share) => share * tube.length_m);
      const burning = rubens.burns(tube);
      expect(
        differences(
          { holes: k.holes, modes_hz: k.modes_hz, tones: k.tones },
          {
            holes: rubens.holesM(tube),
            modes_hz: [1, 2, 3, 4, 5, 6].map((n) => rubens.modeHz(tube, n)),
            tones: k.tones.map(({ hz }) => ({
              hz,
              half_waves: rubens.halfWaves(tube, hz),
              half_wave_m: rubens.halfWaveM(tube, hz),
              wavenumber: rubens.wavenumber(tube, hz),
              amplitude_pa: xs.map((x) => rubens.amplitudePa(tube, hz, x)),
              pressure: xs.map((x) => rubens.pressure(tube, hz, x)),
              strobe_pa: xs.map((x) => rubens.pressurePa(tube, hz, x, c.phase)),
              flames: burning ? rubens.flames(tube, hz) : null,
              tall: burning ? rubens.tallFlames(tube, hz) : null,
              figures: rubens.figures(tube, hz),
            })),
          },
        ),
      ).toEqual([]);
    }
  });

  it("refuses a tone off the loudspeaker's range, flames in air and a swing below nothing", () => {
    const air = c.tubes[3].tube as rubens.Tube;
    expect(air.gas).toBe("air");
    expect(() => rubens.flames(air, 300)).toThrow(/does not burn/);
    expect(() => rubens.wavenumber(air, 19.9)).toThrow();
    expect(() => rubens.flow(-0.1)).toThrow();
    expect(() => rubens.elliptic(1)).toThrow();
  });
});

describe("the singing glass's port (glass)", () => {
  const c = cases.glass;

  it("keeps the engine's constants: the glass, the water, French's coupling and his base", () => {
    expectEngineConstants([glass], c.constants);
  });

  it("sings every glass at every fill, its ring in every mode, as the engine does", () => {
    const modes = Array.from({ length: glass.HIGHEST_MODE - glass.MODE + 1 }, (_, k) => glass.MODE + k);
    for (const k of c.glasses) {
      const g = k.glass as glass.Glass;
      expect(
        differences(
          { rings_hz: k.rings_hz, empty_hz: k.empty_hz, load: k.load, tones_hz: k.tones_hz, figures: k.figures },
          {
            rings_hz: modes.map((n) => glass.ringHz(g, n)),
            empty_hz: glass.emptyHz(g),
            load: glass.load(g),
            tones_hz: c.fills.map((x) => glass.toneHz(g, x)),
            figures: c.fills.map((x) => glass.figures(g, x)),
          },
        ),
      ).toEqual([]);
    }
  });

  it("swings the rim round the finger and finds its nodes as the engine does", () => {
    for (const s of c.swings) {
      expect(
        differences(
          { swing: s.swing, nodes: s.nodes },
          { swing: c.angles.map((a) => glass.swing(a, s.finger, s.n)), nodes: glass.nodesRad(s.finger, s.n) },
        ),
      ).toEqual([]);
    }
    expect(
      differences(
        c.cents,
        c.cents.map(({ upper, lower }) => ({ upper, lower, cents: glass.centsBelow(upper, lower) })),
      ),
    ).toEqual([]);
  });

  it("refuses a fill past the rim, a mode the rim has not and a tone of nothing", () => {
    const g = c.glasses[0].glass as glass.Glass;
    expect(() => glass.toneHz(g, 1.01)).toThrow(/filled/);
    expect(() => glass.toneHz(g, -0.01)).toThrow(/filled/);
    expect(() => glass.ringHz(g, 1)).toThrow(/bending mode/);
    expect(() => glass.swing(0, 0, 2.5)).toThrow(/bending mode/);
    expect(() => glass.centsBelow(0, 1)).toThrow(/above nothing/);
  });
});

describe("the whispering dishes' port (whisper)", () => {
  const c = cases.whisper;
  /** Every number below 10⁻¹² as nought: with the mouth at the focus the
   *  rays' meeting point and blur, and the aim's shortfall from one, are the
   *  rounding of sines and roots (some 10⁻¹⁴), which V8 and glibc round apart,
   *  and no part in 10⁹ of nothing can hold. */
  const snapped = (value: unknown): unknown =>
    typeof value === "number"
      ? Math.abs(value) < 1e-12
        ? 0
        : value
      : Array.isArray(value)
        ? value.map(snapped)
        : typeof value === "object" && value !== null
          ? Object.fromEntries(Object.entries(value).map(([key, v]) => [key, snapped(v)]))
          : value;

  it("keeps the engine's constants: sound's speed, the three sounds, the reach and the sums", () => {
    expectEngineConstants([whisper], c.constants);
  });

  it("traces the rays, sums the aim and gives every level as the engine does, for every dish and mouth", () => {
    for (const k of c.builds) {
      const d = k.dishes as whisper.Dishes;
      const r = whisper.radiusM(d);
      const reach = whisper.reachM(d);
      expect(
        differences(
          snapped(k),
          snapped({
            dishes: k.dishes,
            focal_m: whisper.focalM(d),
            radius_m: r,
            rim_x: whisper.rimX(d),
            reach_m: reach,
            point_efficiency: whisper.pointEfficiency(d),
            near_x: c.across.map((s) => whisper.nearX(d, s * r)),
            far_x: c.across.map((s) => whisper.farX(d, s * r)),
            by_hz: c.hz.map((hz) => ({
              wavelength_m: whisper.wavelengthM(hz),
              gain: whisper.gain(d, hz),
              rayleigh_m: whisper.rayleighM(d, hz),
              far_field_m: whisper.farFieldM(d, hz),
              beam_cap: whisper.beamCap(d, hz),
              lift: whisper.lift(d, hz, { forward_m: 0, aside_m: 0 }),
              air_db_per_m: whisper.airDbPerM(hz),
              heard_gain: whisper.heardGain(d, hz),
              real_lift: whisper.realLift(d, hz, { forward_m: 0, aside_m: 0 }),
            })),
            traced: c.rays.filter(([, y]) => r > Math.abs(y)).map(([x, y, a]) => whisper.trace(d, x, y, a)),
            mouths: c.mouths.map(([a, b]) => {
              const m = { forward_m: a * reach, aside_m: b * reach };
              return {
                mouth: m,
                aims: c.hz.map((hz) => whisper.aim(d, hz, m)),
                lifts: c.hz.map((hz) => whisper.lift(d, hz, m)),
                real_lifts: c.hz.map((hz) => whisper.realLift(d, hz, m)),
                figures: Object.fromEntries(
                  Object.keys(whisper.SOUNDS).map((name) => [name, whisper.figures(d, name, m)]),
                ),
                fan_angles: whisper.fanAngles(d, m, c.fan),
                fan: whisper.fan(d, m, c.fan),
                image: whisper.image(whisper.fan(d, m, whisper.IMAGE_RAYS)),
                beam: whisper.beam(whisper.fan(d, m, c.beam_fan), d),
              };
            }),
          }),
        ),
      ).toEqual([]);
    }
    expect(
      differences(
        c.opens,
        c.opens.map(([level, r]) => [level, r, whisper.openDb(level, r)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.airs,
        c.airs.map(([hz, celsius, humidity, kpa]) => [
          hz,
          celsius,
          humidity,
          kpa,
          whisper.airDbPerM(hz, celsius, humidity, kpa),
        ]),
      ),
    ).toEqual([]);
  });

  it("refuses a mouth far from the focus, a sound out of hearing and a ray outside the dishes", () => {
    const d = c.builds[0].dishes as whisper.Dishes;
    expect(() => whisper.aim(d, 4000, { forward_m: 0, aside_m: 0.26 })).toThrow(/near the focus/);
    expect(() => whisper.wavelengthM(10)).toThrow(/20 Hz/);
    expect(() => whisper.sound("shout")).toThrow(/no sound/);
    expect(() => whisper.trace(d, -0.6, 0, 0)).toThrow(/between the dishes/);
    expect(() => whisper.openDb(30, 0)).toThrow(/some way/);
    expect(() => whisper.fanAngles(d, { forward_m: 0, aside_m: 0 }, 0)).toThrow(/a ray at least/);
    expect(() => whisper.airDbPerM(4000, 60)).toThrow(/ISO 9613-1/);
  });
});

describe("the endless scale's port (shepard)", () => {
  const c = cases.shepard;

  it("keeps the engine's constants: the tuning, the page's envelope and its bounds", () => {
    expectEngineConstants([shepard], c.constants);
  });

  it("builds every envelope's partials, weights, sums and centres at every step as the engine does", () => {
    for (const k of c.envelopes) {
      const e = k.envelope as shepard.Envelope;
      expect(
        differences(
          {
            bottom_hz: k.bottom_hz,
            top_hz: k.top_hz,
            wobble_cents: k.wobble_cents,
            weights: k.weights,
            phases: k.phases,
            partials: k.partials,
            loudness: k.loudness,
            centres_hz: k.centres_hz,
            figures: k.figures,
          },
          {
            bottom_hz: shepard.bottomHz(e),
            top_hz: shepard.topHz(e),
            wobble_cents: shepard.wobbleCents(e),
            weights: c.hz.map((hz) => shepard.weight(e, hz)),
            phases: c.steps.map((s) => shepard.phase(e, s)),
            partials: c.steps.map((s) => shepard.partials(e, s)),
            loudness: c.steps.map((s) => shepard.loudness(e, s)),
            centres_hz: c.steps.map((s) => shepard.centreHz(e, s)),
            figures: c.steps.map((s) => shepard.figures(e, s)),
          },
        ),
      ).toEqual([]);
    }
  });

  it("names the key, the ear's way round and the nearest step of a key as the engine does", () => {
    expect(c.steps.map((s) => shepard.note(s))).toEqual(c.notes);
    expect(c.keys_from.map((a) => c.keys_from.map((b) => shepard.direction(a, b)))).toEqual(c.directions);
    const keys = Array.from({ length: shepard.SEMITONES }, (_, k) => k);
    expect(c.nearest_from.map((s) => keys.map((k) => shepard.nearestStep(s, k)))).toEqual(c.nearest);
  });

  it("refuses a frequency of nothing, a step that is no number, half a key and a thirteenth note", () => {
    const e = c.envelopes[0].envelope as shepard.Envelope;
    expect(() => shepard.weight(e, 0)).toThrow(/above nothing/);
    expect(() => shepard.partials(e, Number.NaN)).toThrow(/semitones/);
    expect(() => shepard.note(Number.POSITIVE_INFINITY)).toThrow(/semitones/);
    expect(() => shepard.direction(0, 1.5)).toThrow(/whole steps/);
    expect(() => shepard.nearestStep(0, 12)).toThrow(/one of the 12 notes/);
  });
});

describe("the siren's port (siren)", () => {
  const c = cases.siren;

  it("keeps the engine's constants: the tuning, the page's disc, its speed and its bounds", () => {
    expectEngineConstants([siren], c.constants, ["SEEBECK_HOLES", "FEWEST_HOLES", "MOST_HOLES"]);
    expect([...siren.CHORD]).toEqual(c.chord_holes);
  });

  it("answers every disc's puffs, lines, open shares, figures and chords at every speed as the engine does", () => {
    for (const k of c.discs) {
      const d = k.disc as siren.Disc;
      expect(
        differences(k, {
          disc: k.disc,
          puff: [0.0, 0.5, 1.0, 1.5, 2.0, 3.0, 5.0, 7.5].map((nu) => siren.puff(d, nu)),
          rings: d.rings.map((r) => ({
            holes: r.holes,
            repeat_hz: c.turns.map((n) => siren.repeatHz(r, n)),
            lines: siren.lines(d, r.holes, siren.TURNS_PER_S),
            lines_fast: siren.lines(d, r.holes, 40.0, 3),
            open: c.x.map((x) => siren.openShare(d, r.holes, x)),
            figures: c.turns.map((n) => siren.figures(d, r.holes, n)),
          })),
          chord: d.rings.some((r) => r.shift === 0) ? c.turns.map((n) => siren.chord(d, n)) : null,
        }),
      ).toEqual([]);
    }
  });

  it("names every tone and every interval as the engine does, the E 57's 420 Hz among the tones", () => {
    expect(
      differences(
        { tones: c.tones, e57_hz: c.e57_hz, notes: c.notes, cents: c.cents },
        {
          tones: [1, 9, 24, 48, 120].map((n) => c.turns.map((t) => siren.toneHz(n, t))),
          e57_hz: siren.toneHz(9, 2800 / 60),
          notes: c.hz.map((hz) => siren.note(hz)),
          cents: c.pairs.map(([lo, hi]) => siren.cents(lo, hi)),
        },
      ),
    ).toEqual([]);
  });

  it("refuses a ring it lacks, half a hole, a disc too fast, a tone of nothing and half a line, as the engine does", () => {
    const d = c.discs[0].disc as siren.Disc;
    expect(() => siren.lines(d, 25, 11)).toThrow(/no ring of 25 holes/);
    expect(() => siren.toneHz(2.5, 11)).toThrow(/whole number of holes/);
    expect(() => siren.repeatHz(d.rings[1], 41)).toThrow(/0 to 40 times a second/);
    expect(() => siren.figures(d, 24, 0)).toThrow(/turning/);
    expect(() => siren.note(0)).toThrow(/above nothing/);
    expect(() => siren.lines(d, 24, 11, 1.5)).toThrow(/whole harmonics/);
    expect(() => siren.openShare(d, 24, Number.NaN)).toThrow(/stands somewhere/);
    expect(() => siren.cents(0, 440)).toThrow(/above nothing/);
  });
});

describe("the theremin's port (theremin)", () => {
  const c = cases.theremin;

  it("keeps the engine's constants: the tuning, the page's instrument, the hand's reach and the bounds", () => {
    expectEngineConstants([theremin], c.constants, ["COIL_H", "TANK_F", "ANTENNA_F", "HAND_M", "START_GAP_M"]);
  });

  it("answers every instrument's oscillators, tones, figures and tones' gaps as the engine does", () => {
    for (const k of c.instruments) {
      const t = k.theremin as theremin.Theremin;
      expect(
        differences(k, {
          theremin: t,
          fixed_hz: theremin.fixedHz(t),
          variable_hz: c.added_f.map((added) => theremin.variableHz(t, added)),
          tone_hz: c.added_f.map((added) => theremin.toneHz(t, added)),
          figures: c.gaps_m.map((gap) => theremin.figures(t, gap)),
          gap_for_tone: c.tones_hz.map((hz) => theremin.gapForTone(t, hz)),
        }),
      ).toEqual([]);
    }
  });

  it("sums the hand's capacitance, tunes a circuit and names every tone as the engine does", () => {
    expect(
      differences(
        { hand_f: c.hand_f, frequency_hz: c.frequency_hz, notes: c.notes },
        {
          hand_f: c.hands_m.map((b) => c.gaps_m.map((gap) => theremin.handF(b, gap))),
          frequency_hz: [1e-12, 232e-12, 1e-9].map((capacitance) => theremin.frequencyHz(1e-3, capacitance)),
          notes: c.hz.map((hz) => theremin.note(hz)),
        },
      ),
    ).toEqual([]);
  });

  it("refuses a hand too near or too large, a circuit of nothing, a hand that takes, a tone of nothing", () => {
    const t = c.instruments[0].theremin as theremin.Theremin;
    expect(() => theremin.handF(0.05, 0)).toThrow(/from the antenna/);
    expect(() => theremin.handF(0.5, 0.1)).toThrow(/ball of/);
    expect(() => theremin.figures(t, 0.81)).toThrow(/from the antenna/);
    expect(() => theremin.frequencyHz(0, 1e-10)).toThrow(/more than nothing/);
    expect(() => theremin.toneHz(t, -1e-12)).toThrow(/never takes/);
    expect(() => theremin.variableHz(t, -1e-12)).toThrow(/never takes/);
    expect(() => theremin.note(0)).toThrow(/above nothing/);
    expect(() => theremin.gapForTone(t, Number.NaN)).toThrow(/above nothing/);
  });
});

describe("the hot-air organ's port (rijke)", () => {
  const c = cases.rijke;

  it("keeps the engine's constants: the air, the chimney, the end corrections, Lighthill's lag and King's root", () => {
    expectEngineConstants([rijke], c.constants);
  });

  it("sounds, drives and draws every tube at every place and warming as the engine does", () => {
    for (const k of c.tubes) {
      const t = k.tube as rijke.Tube;
      expect(
        differences(
          { tone_hz: k.tone_hz, sound_m_s: k.sound_m_s, end_m: k.end_m, acoustic_m: k.acoustic_m, at: k.at },
          {
            tone_hz: rijke.toneHz(t),
            sound_m_s: rijke.soundMS(t.air_c),
            end_m: rijke.endM(t),
            acoustic_m: rijke.acousticM(t),
            at: c.places.map((share) => {
              const x = share * t.length_m;
              return {
                pressure: rijke.pressureShare(t, x),
                motion: rijke.motionShare(t, x),
                rayleigh: rijke.rayleigh(t, x),
                onset_k: rijke.onsetK(t, x),
                lag_rad: c.warmings.map((w) => (w > 0 ? rijke.lagRad(t, x, w) : null)),
                figures: c.warmings.map((w) => rijke.figures(t, x, w)),
              };
            }),
          },
        ),
      ).toEqual([]);
    }
  });

  it("finds the best place and where the tube sounds as the engine does", () => {
    for (const k of c.tubes) {
      const t = k.tube as rijke.Tube;
      expect(
        differences(
          { best_m: k.best_m, zone_m: k.zone_m },
          {
            best_m: c.warmings.map((w) => (w > 0 ? rijke.bestM(t, w) : null)),
            zone_m: c.warmings.map((w) => rijke.zoneM(t, w)),
          },
        ),
      ).toEqual([]);
    }
  });

  it("grows the drawn swing, holds it full and lets it die as the engine does", () => {
    expect(
      differences(
        c.swells,
        c.swells.map(({ share, growth, dt }) => ({ share, growth, dt, swell: rijke.swell(share, growth, dt) })),
      ),
    ).toEqual([]);
  });

  it("refuses a grid above three quarters, a warmth outside the heater's and a swing past full", () => {
    const t = c.tubes[0].tube as rijke.Tube;
    expect(() => rijke.drivePerS(t, 0.61, 500)).toThrow(/three quarters/);
    expect(() => rijke.drivePerS(t, 0.2, 10)).toThrow(/cold or warms/);
    expect(() => rijke.bestM(t, 0)).toThrow(/grid cold/);
    expect(() => rijke.soundMS(-300)).toThrow(/absolute zero/);
    expect(() => rijke.swell(1.5, 1, 0.1)).toThrow(/share/);
    expect(() => rijke.swell(0.5, 1, -0.1)).toThrow(/forwards/);
  });
});

describe("the buckling ruler's port", () => {
  const c = cases.buckling;

  it("runs on the engine's constants", () => {
    expectEngineConstants([buckling], c.constants);
  });

  it("takes the elliptic integrals and the modulus as the engine does", () => {
    expect(
      differences(
        c.complete,
        c.complete.map(([k]) => [k, ...buckling.complete(k)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.incomplete,
        c.incomplete.map(([phi, k]) => [phi, k, ...buckling.incomplete(phi, k)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.moduli,
        c.moduli.map(([q]) => [q, buckling.modulusFor(q)]),
      ),
    ).toEqual([]);
  });

  it("finds the grid's eigenvalues and bends the elastica as the engine does", () => {
    for (const r of c.rulers) {
      const ruler = r.ruler as buckling.Ruler;
      expect(differences(r.figures, buckling.figures(ruler))).toEqual([]);
      for (const e of r.ends) {
        const ends = e.ends as buckling.Ends;
        expect(
          differences(
            e.grid,
            e.grid.map((g) => ({
              pieces: g.pieces,
              eigenvalues: buckling.gridEigenvalues(ends, g.pieces, 2),
              loads_n: buckling.gridLoadsN(ruler, ends, g.pieces, 2),
            })),
          ),
        ).toEqual([]);
        for (const p of e.postures) {
          const { points, ...rest } = buckling.posture(
            ruler,
            ends,
            p.ratio * buckling.criticalN(ruler, ends),
            p.side as 1 | -1,
          );
          const port = { ...rest, x: points.map(([x]) => x), y: points.map(([, y]) => y) };
          expect(differences(p.posture, port), `${ends} at ${p.ratio}`).toEqual([]);
        }
      }
    }
  });
});

describe("the Stirling engine's port", () => {
  const c = cases.stirling;

  /** The engine's `run`, built from the page's `step`: whole steps of
   *  `STEP_S` from `start`, sampled `samplesPerS` times a second. */
  function runFrom(e: stirling.StirlingEngine, start: stirling.Flywheel, durationS: number, samplesPerS: number) {
    const every = Math.max(1, roundHalfEven(1 / (samplesPerS * stirling.STEP_S)));
    const steps = roundHalfEven(durationS / stirling.STEP_S);
    const out = { t: [0], angle_rad: [start.angle_rad], speed_rad_s: [start.speed_rad_s] };
    let s = start;
    for (let k = 1; k <= steps; k++) {
      s = stirling.step(e, s);
      if (k % every === 0) {
        out.t.push(k * stirling.STEP_S);
        out.angle_rad.push(s.angle_rad);
        out.speed_rad_s.push(s.speed_rad_s);
      }
    }
    return out;
  }

  it("runs on the engine's constants", () => {
    expectEngineConstants([stirling], c.constants);
  });

  it("turns the crank, draws the loops, finds where it starts and steps the flywheel as the engine does", () => {
    for (const k of c.engines) {
      const e = k.engine as stirling.StirlingEngine;
      const points = stirling.loop(e);
      const ideal = stirling.idealLoop(e);
      const port = {
        engine: k.engine,
        cycle: stirling.cycle(e),
        figures: stirling.figures(e),
        volumes: c.angles.map((a) => stirling.volumesM3(e, a)),
        pressure: c.angles.map((a) => stirling.pressurePa(e, a)),
        torque: c.angles.map((a) => stirling.torqueNM(e, a)),
        loop: {
          angle: points.map((p) => p.angle_rad),
          volume: points.map((p) => p.volume_m3),
          pressure: points.map((p) => p.pressure_pa),
        },
        ideal: { volume: ideal.map(([v]) => v), pressure: ideal.map(([, p]) => p) },
        runs: k.runs.map((r) => ({ start: r.start, run: runFrom(e, r.start, c.run_s, c.samples) })),
      };
      expect(differences(k, port), `${e.plate_c} °C, ${e.phase_deg}°`).toEqual([]);
    }
  });

  it("starts at the engine's rest angle, and a few of the page's steps on are a few steps of the engine's run", () => {
    const e = c.engines[0].engine as stirling.StirlingEngine;
    const run = c.engines[0].runs[0];
    expect(stirling.AT_REST).toEqual(run.start);
    // The first sample after the start that the engine's thinned run keeps.
    const kept = run.run.speed_rad_s;
    const every = Math.round(1 / (c.samples * stirling.STEP_S));
    let s = stirling.AT_REST;
    for (let k = 0; k < kept.at[1] * every; k++) s = stirling.step(e, s);
    expect(differences(kept.values[1], s.speed_rad_s)).toEqual([]);
  });
});

describe("the arch's port", () => {
  it("cuts the stones and finds the thrust line as the engine does", () => {
    for (const c of cases.arch) {
      const stone = c.arch as arch.Arch;
      expect(differences(c.joints, arch.joints(stone))).toEqual([]);
      expect(differences(c.blocks, arch.blocks(stone))).toEqual([]);
      expect(differences(c.thrust, arch.thrust(stone, c.load))).toEqual([]);
    }
  });
});

describe("the Chladni plate's port", () => {
  it("evaluates the route's modes, the tones and the plate's answer as the engine does", () => {
    const c = cases.chladni;
    const { points, tones_hz: tones } = cases.inputs.chladni;
    const modes: chladni.Mode[] = c.modes.map((mode: { lam: number; terms: number[][] }) => ({
      lam: mode.lam,
      m: mode.terms.map((t) => t[0]),
      n: mode.terms.map((t) => t[1]),
      c: mode.terms.map((t) => t[2]),
    }));
    expect(
      differences(
        c.legendre,
        points.map((x) => chladni.legendre(c.degree, x)),
      ),
    ).toEqual([]);
    const values = modes
      .slice(0, 3)
      .map((mode) => points.map((x) => points.map((y) => chladni.modeValue(mode, c.degree, x, y))));
    expect(differences(c.values, values)).toEqual([]);
    expect(
      differences(
        c.frequencies_hz,
        modes.map((mode) => chladni.frequencyHz(c.plate, mode.lam)),
      ),
    ).toEqual([]);
    const responses = tones.map((f) => points.map((x) => chladni.response(c.plate, modes, c.degree, f, x, 0.2)));
    expect(differences(c.responses, responses)).toEqual([]);
    // The grid is the same sum, its polynomials worked out once a line.
    const grid = chladni.modeGrids(modes.slice(0, 1), c.degree, 5)[0];
    const across = [-1, -0.5, 0, 0.5, 1];
    across.forEach((x, i) =>
      across.forEach((y, j) => expect(grid[i * 5 + j]).toBeCloseTo(chladni.modeValue(modes[0], c.degree, x, y), 12)),
    );
  });
});

describe("the Galton board's port", () => {
  const c = cases.galton;
  it("builds every board's shares, figures and normal curve as the engine does", () => {
    for (const b of c.boards) {
      expect(differences(b.shares, galton.shares(b.rows, b.p))).toEqual([]);
      expect(differences(b.figures, galton.figures(b.rows, b.p))).toEqual([]);
      if (b.normal)
        expect(
          differences(
            b.normal,
            b.normal.map((_, k) => galton.normal(b.rows, b.p, k)),
          ),
        ).toEqual([]);
    }
    c.paths.forEach((row, i) => expect(galton.paths(i + 1)).toEqual(row));
  });

  it("draws the engine's numbers from every seed, to the last bit", () => {
    for (const u of c.uniforms) expect(galton.uniforms(u.seed, u.draws.length)).toEqual(u.draws);
  });

  it("drops every run's balls into the engine's bins", () => {
    for (const r of c.runs) {
      const run = galton.drop(r.rows, r.p, r.balls, r.seed);
      expect(run.counts).toEqual(r.counts);
      expect(run.bins.slice(0, r.first_bins.length)).toEqual(r.first_bins);
      expect(run.turns.slice(0, r.turns.length)).toEqual(r.turns);
      expect(differences([r.mean, r.variance], [run.mean, run.variance])).toEqual([]);
    }
  });
});

describe("Buffon's needle's port", () => {
  const c = cases.needle;
  it("keeps the engine's bounds and floor", () => {
    expect({
      SHORTEST: needle.SHORTEST,
      LONGEST: needle.LONGEST,
      MOST_NEEDLES: needle.MOST_NEEDLES,
      FLOOR_WIDTH: needle.FLOOR_WIDTH,
      FLOOR_STRIPS: needle.FLOOR_STRIPS,
    }).toEqual(c.constants);
  });

  /** The needles the engine's own draws lay, by the engine's recipe (a centre,
   *  then a point drawn in the square until it lies inside the unit circle),
   *  and the centre of the one they leave unfinished: the generator's draws
   *  as the page meets them, through `needles`. A draw is k/2³², so a centre
   *  is its two draws times the floor, exactly; a direction is the pair it
   *  was found from; a pair outside the circle shows only in that the next
   *  pair is taken. */
  function layFrom(draws: readonly number[]) {
    const laid: needle.Needle[] = [];
    let i = 0;
    while (i + 2 <= draws.length) {
      const x = draws[i] * needle.FLOOR_WIDTH;
      const y = draws[i + 1] * needle.FLOOR_STRIPS;
      let j = i + 2;
      let pointing: { dx: number; dy: number } | null = null;
      while (pointing === null && j + 2 <= draws.length) {
        const a = 2 * draws[j] - 1;
        const b = 2 * draws[j + 1] - 1;
        j += 2;
        const s = a * a + b * b;
        if (0 < s && s < 1) pointing = { dx: a / Math.sqrt(s), dy: b / Math.sqrt(s) };
      }
      if (pointing === null) return { laid, unfinished: { x, y } };
      laid.push({ x, y, ...pointing });
      i = j;
    }
    return { laid, unfinished: null };
  }

  it("draws the engine's numbers and lays its needles from every seed, to the last bit", () => {
    for (const u of c.uniforms) {
      const { laid, unfinished } = layFrom(u.draws);
      const port = needle.needles(laid.length + 1, u.seed);
      expect(port.slice(0, laid.length)).toEqual(laid);
      if (unfinished) expect({ x: port[laid.length].x, y: port[laid.length].y }).toEqual(unfinished);
    }
    for (const n of c.needles) expect(needle.needles(n.needles.length, n.seed)).toEqual(n.needles);
  });

  it("gives every length's chance, crossings, variance and spread as the engine does", () => {
    for (const f of c.figures) {
      expect(differences(f.figures, needle.figures(f.ratio))).toEqual([]);
      expect(
        differences(
          f.spread,
          [1, 10, 100, 1000, needle.MOST_NEEDLES].map((count) => needle.spread(f.ratio, count)),
        ),
      ).toEqual([]);
    }
  });

  it("counts every drop's crossings as the engine does, and its estimate of π", () => {
    for (const d of c.drops) {
      // The engine's `drop` as the page makes it: the needles laid, each one's
      // crossings counted, the hits and the crossings summed.
      const counts = needle.needles(d.count, d.seed).map((n) => needle.crossings(n, d.ratio));
      const hits = counts.filter((k) => k > 0).length;
      const total = counts.reduce((sum, k) => sum + k, 0);
      expect([hits, total]).toEqual([d.hits, d.total]);
      expect(counts.slice(0, d.first_crossings.length)).toEqual(d.first_crossings);
      expect(differences([d.estimate], [needle.estimate(d.ratio, d.count, total)])).toEqual([]);
    }
  });
});

describe("Brownian motion's port (brownian)", () => {
  const c = cases.brownian;

  /** The port's own draws from `seed`, as the page meets them: `walk` takes
   *  every droplet's start, two draws, before any step. */
  const drawsFrom = (seed: number, count: number) => brownian.walk(count / 2, 0, seed).starts.flat();

  /** Marsaglia's polar method, as the engine pairs a list of draws: up to
   *  `pairs` pairs, as many as the draws give. */
  function polar(draws: readonly number[], pairs: number): [number, number][] {
    const out: [number, number][] = [];
    for (let i = 0; out.length < pairs && i + 2 <= draws.length; i += 2) {
      const u = 2 * draws[i] - 1;
      const v = 2 * draws[i + 1] - 1;
      const s = u * u + v * v;
      if (s > 0 && s < 1) {
        const f = Math.sqrt((-2 * Math.log(s)) / s);
        out.push([u * f, v * f]);
      }
    }
    return out;
  }

  it("keeps the engine's constants and draws its numbers from every seed, to the last bit", () => {
    // The exhibit's droplet, water and seed come with the defaults the page
    // fetches; the most droplets and steps bound what the server takes.
    expectEngineConstants([brownian], c.constants, [
      "EXHIBIT_RADIUS_UM",
      "EXHIBIT_CELSIUS",
      "EXHIBIT_SEED",
      "MOST_DROPLETS",
      "MOST_STEPS",
    ]);
    for (const u of c.uniforms) expect(drawsFrom(u.seed, u.draws.length)).toEqual(u.draws);
  });

  it("pairs the draws into the engine's normals, to the last bit of a logarithm", () => {
    for (const n of c.normals) {
      // The port's draws, paired by the polar method: every one of the engine's pairs.
      expect(differences(n.pairs, polar(drawsFrom(n.seed, 200), n.pairs.length))).toEqual([]);
      // The port's own pairing: sixteen droplets of one step each take their
      // pairs after the sixteen starts' 32 draws, which the engine's first
      // pairs used as far as they lay inside the circle.
      const u = c.uniforms.find((x) => x.seed === n.seed)!;
      const skipped = polar(u.draws.slice(0, 32), 16).length;
      const w = brownian.walk(16, 1, n.seed);
      const stepped = w.xs.map((x, i) => [x[1], w.ys[i][1]]);
      expect(differences(n.pairs.slice(skipped, skipped + 16), stepped)).toEqual([]);
    }
  });

  it("gives every droplet's viscosity, D and spreads as the engine does", () => {
    for (const b of c.builds) {
      expect(differences(b.figures, brownian.figures(b.radius_um, b.celsius))).toEqual([]);
      expect(
        differences(
          b.spread_um,
          [0, 1, 4, 16].map((t) => brownian.spreadUm(b.radius_um, b.celsius, t)),
        ),
      ).toEqual([]);
    }
  });

  it("walks every run's droplets and measures their squares as the engine does", () => {
    for (const r of c.runs) {
      const w = brownian.walk(r.droplets, r.steps, r.seed);
      expect(w.starts.slice(0, r.starts.length)).toEqual(r.starts);
      expect(differences(r.xs, w.xs.slice(0, r.xs.length))).toEqual([]);
      expect(differences(r.ys, w.ys.slice(0, r.ys.length))).toEqual([]);
      expect(differences(r.squares, brownian.squares(w))).toEqual([]);
      // The engine's `measured_um2`: the squares times one step's variance 2·D·Δt.
      const variance = 2 * brownian.diffusionUm2S(c.constants.EXHIBIT_RADIUS_UM, 20) * brownian.STEP_S;
      expect(
        differences(
          r.measured_um2,
          brownian.squares(w).map((m) => m * variance),
        ),
      ).toEqual([]);
    }
  });
});

describe("decay with dice's port (decay)", () => {
  const c = cases.decay;

  it("keeps the engine's constants and draws its numbers from every seed, to the last bit", () => {
    // The exhibit's first seed comes with the defaults the page fetches.
    expectEngineConstants([decay], c.constants, ["EXHIBIT_SEED"]);
    // The port's draws as `throwDice` makes faces of them: one die of 2³²
    // faces, none taken out, thrown again and again. A draw is k/2³², so its
    // face is k + 1 and gives the draw back exactly.
    const sides = 2 ** 32;
    for (const u of c.uniforms) {
      const faces = decay.throwDice(1, sides, 0, u.seed).faces[0];
      expect(faces.slice(0, u.draws.length).map((face) => (face - 1) / sides)).toEqual(u.draws);
    }
  });

  it("gives every box's chance, half-life, curve, spread and emptying as the engine does", () => {
    for (const b of c.boxes) {
      const p = decay.chance(b.sides, b.marked);
      expect(differences(b.figures, decay.figures(b.dice, b.sides, b.marked))).toEqual([]);
      expect(differences(b.curve, decay.curve(b.dice, p, b.curve.mean.length - 1))).toEqual([]);
      expect(
        differences(
          b.expected,
          [0, 0.5, 1, 3.8, 10, 25.25].map((t) => decay.expected(b.dice, p, t)),
        ),
      ).toEqual([]);
      expect(
        differences(
          b.continuous,
          [0, 0.5, 1, 3.8, 10, 25.25].map((t) => decay.continuous(b.dice, p, t)),
        ),
      ).toEqual([]);
    }
  });

  it("throws every run's dice and takes them out as the engine does", () => {
    for (const r of c.runs) {
      const run = decay.throwDice(r.dice, r.sides, r.marked, r.seed);
      expect(run.counts).toEqual(r.counts);
      expect(run.lifetimes.slice(0, r.lifetimes.length)).toEqual(r.lifetimes);
      expect(run.faces.slice(0, r.faces.length)).toEqual(r.faces);
    }
  });
});

describe("Efron's dice's port (dice)", () => {
  const c = cases.dice;

  it("keeps the engine's dice and constants", () => {
    // The exhibit's first die and seed come with the defaults the page fetches.
    expectEngineConstants([dice], c.constants, ["EXHIBIT_DIE", "EXHIBIT_SEED"]);
  });

  it("counts every pair of dice, one and two each, as the engine does", () => {
    for (const o of c.odds) {
      const first = o.first as dice.Die;
      const second = o.second as dice.Die;
      expect(dice.odds(first, second, o.dice)).toEqual(o.odds);
      expect(differences(o.chance, dice.chance(first, second, o.dice))).toEqual([]);
    }
    for (const name of dice.NAMES) {
      expect(dice.counter(name)).toBe((c.counters as Record<string, string>)[name]);
      expect(differences((c.averages as Record<string, number>)[name], dice.average(name))).toEqual([]);
    }
    for (const e of c.errors) expect(differences(e.error, dice.standardError(e.p, e.games))).toEqual([]);
  });

  it("rolls every run's games from its seed as the engine does, face for face", () => {
    for (const r of c.runs) {
      expect(dice.duel(r.first as dice.Die, r.second as dice.Die, r.games, r.seed)).toEqual(r.duel);
    }
  });
});

describe("Mozart's dice game's port (mozart)", () => {
  const c = cases.mozart;
  /** Notes as the writer compacts them: `onset:length:key` in a bar, `start:length:key` and the voice played. */
  const voice = (notes: mozart.Note[]) => notes.map((n) => `${n.onset}:${n.length}:${n.key}`).join(" ");
  const sounding = (notes: mozart.Sounding[]) =>
    notes.map((n) => `${n.start}:${n.length}:${n.key}${n.bass ? "b" : "t"}`).join(" ");

  it("keeps the engine's table, score and constants", () => {
    // The first waltz's seed and the length of a bar come with the defaults the page fetches.
    expectEngineConstants([mozart], c.constants, ["EXHIBIT_SEED", "BAR_S"]);
  });

  it("reads every bar of the score as the engine does, note for note", () => {
    for (const [number, text] of Object.entries(c.bars)) {
      const bar = mozart.BARS[Number(number)];
      expect(`${voice(bar.treble)} | ${voice(bar.bass)}`, number).toBe(text);
    }
    expect(Object.keys(mozart.BARS)).toHaveLength(176);
  });

  it("counts every sum's pairs, every column's different bars and the waltzes as the engine does", () => {
    const sums = Array.from({ length: 11 }, (_, k) => k + 2);
    expect(sums.map((s) => mozart.ways(s))).toEqual(c.ways);
    const chances = sums.map((s) => mozart.chance(s));
    expect(differences(c.chances, chances)).toEqual([]);
    c.columns.forEach((column, k) => {
      expect(mozart.groups(k)).toEqual(column.groups);
      expect(mozart.different(k)).toBe(column.different);
    });
    expect(mozart.waltzes()).toBe(c.waltzes);
    expect(differences(c.naive, mozart.naive())).toEqual([]);
    expect(differences(c.likeliest, mozart.likeliest())).toEqual([]);
    expect(differences(c.same_chance, mozart.sameChance())).toEqual([]);
    for (const h of c.hz) expect(differences(h.hz, mozart.hz(h.key))).toEqual([]);
  });

  it("throws every waltz from its seed and tallies many as the engine does, throw for throw", () => {
    for (const r of c.runs) {
      const thrown = mozart.throws(r.seed, r.count);
      expect(thrown).toEqual(r.throws);
      const sums = thrown.map((t) => t.first + t.second);
      expect(mozart.waltz(sums)).toEqual(r.waltz);
      if (r.chance !== null) expect(differences(r.chance, mozart.waltzChance(sums))).toEqual([]);
    }
    for (const t of c.tallies) expect(mozart.tally(t.seed, t.waltzes)).toEqual(t.tally);
  });

  it("plays every waltz in the engine's order, the second ending before the second part, note for note", () => {
    for (const p of c.played) {
      expect(sounding(mozart.notes(p.bars))).toBe(p.notes);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => mozart.ways(1)).toThrow(/2 to 12/);
    expect(() => mozart.barAt(16, 7)).toThrow(/columns are 0 to 15/);
    expect(() => mozart.waltz(Array(17).fill(7))).toThrow(/at most 16/);
    expect(() => mozart.waltzChance(Array(15).fill(7))).toThrow(/16 throws/);
    expect(() => mozart.notes(Array(16).fill(1))).toThrow(/not in column/);
    expect(() => mozart.parse("c4:6")).toThrow(/treble and its bass/);
    expect(() => mozart.parse("c4:5 | c3:6")).toThrow(/sixteenths/);
  });
});

describe("the dice snake's port (snake)", () => {
  const c = cases.snake;

  it("keeps the engine's dice and constants", () => {
    // The exhibit's row, starts and seed come with the defaults the page fetches;
    // the longest row bounds only the engine's refusals.
    expectEngineConstants([snake], c.constants, [
      "MOST_DICE",
      "EXHIBIT_DICE",
      "EXHIBIT_SIDES",
      "EXHIBIT_STARTS",
      "EXHIBIT_SEED",
    ]);
  });

  it("gives every die's mean step, landing chances, rate and magician's misses as the engine does", () => {
    for (const d of c.dice) {
      expect(differences(d.mean_step, snake.meanStep(d.sides))).toEqual([]);
      for (const l of d.landing) expect(differences(l.chance, snake.landing(l.die, d.sides))).toEqual([]);
      expect(differences(d.fade, snake.fade(d.sides))).toEqual([]);
      expect(differences(d.magician, snake.magicianMisses(d.sides, d.sides + d.magician.length - 1))).toEqual([]);
    }
  });

  it("computes the chance to stay apart for every row length as the engine's chain does", () => {
    for (const k of c.curves) {
      expect(differences(k.apart, snake.apartCurve(k.starts, k.sides, k.most))).toEqual([]);
      expect(differences(k.apart.at(-1), snake.apart(k.starts, k.most, k.sides))).toEqual([]);
    }
  });

  it("throws every row from its seed, walks every path and finds where they meet, die for die", () => {
    for (const r of c.rows) {
      const faces = snake.throwRow(r.dice, r.sides, r.seed);
      expect(faces).toEqual(r.faces);
      r.paths.forEach((p, i) => expect(snake.path(faces, i + 1)).toEqual(p));
      for (const m of r.meetings) expect(snake.meeting(faces, m.starts)).toBe(m.die);
    }
  });

  it("counts the rows in which the paths end together as the engine does", () => {
    for (const t of c.tallies) expect(snake.tally(t.dice, t.sides, t.starts, t.rows, t.seed)).toBe(t.met);
  });
});

describe("the forest fire's port (forest)", () => {
  const c = cases.forest;
  const lattice = (name: string) => name as forest.Lattice;

  it("keeps the engine's grids and constants", () => {
    // The exhibit's forest comes with the defaults the page fetches; the most
    // forests of a run and the largest forest counted exactly bound only the
    // engine's refusals.
    expectEngineConstants([forest], c.constants, [
      "EXHIBIT_LATTICE",
      "EXHIBIT_SIZE",
      "EXHIBIT_DENSITY",
      "EXHIBIT_SEED",
      "MOST_FORESTS",
      "MOST_EXACT",
    ]);
  });

  it("draws the generator's numbers as the engine does, bit for bit", () => {
    for (const d of c.draws) expect(forest.uniforms(d.seed, d.draws.length)).toEqual(d.draws);
  });

  it("plants every forest and burns it step by step, place for place, as the engine does", () => {
    for (const f of c.fires) {
      const trees = forest.plant(f.size, f.density, f.seed);
      expect(trees.map((t) => (t ? "1" : "0")).join("")).toBe(f.trees);
      const { times, ...rest } = forest.burn(f.size, lattice(f.lattice), f.density, f.seed);
      expect(times.join(",")).toBe(f.times);
      expect(differences(f.fire, rest)).toEqual([]);
      expect(forest.threshold(f.size, lattice(f.lattice), f.seed)).toBe(f.threshold);
    }
  });

  it("finds every forest's crossing density, the shares and the middle as the engine does", () => {
    for (const r of c.runs) {
      const values = forest.thresholds(r.size, lattice(r.lattice), r.forests, r.seed);
      expect(values).toEqual(r.thresholds);
      expect(c.densities.map((p) => forest.crossingShare(values, p))).toEqual(r.shares);
      expect(differences(r.half_point, forest.halfPoint(values))).toEqual([]);
    }
  });

  it("counts every small forest exactly and weighs the counts as the engine does", () => {
    for (const e of c.exact) {
      expect(forest.crossingCounts(e.size, lattice(e.lattice))).toEqual(e.counts);
      const chances = c.densities.map((p) => forest.crossingChance(e.size, lattice(e.lattice), p));
      expect(differences(e.chances, chances)).toEqual([]);
    }
  });

  it("sweeps the density with fifty fires each as the engine does", () => {
    for (const s of c.sweep.lattices) {
      const port = forest.sweep(
        forest.SWEEP_SIZE,
        lattice(s.lattice),
        c.sweep.densities,
        forest.SWEEP_FORESTS,
        c.constants.EXHIBIT_SEED,
      );
      expect(differences(s.steps, port.steps)).toEqual([]);
      expect(differences(s.shares, port.shares)).toEqual([]);
    }
  });
});

describe("the random walk's port (wander)", () => {
  const c = cases.wander;
  const points = (path: number[][]) => path.map((p) => p.join(",")).join(";");

  it("keeps the engine's dimensions and bounds", () => {
    // The exhibit's walk and crowd come with the defaults the page fetches; the
    // most walkers of a crowd bound only the engine's refusals.
    expectEngineConstants([wander], c.constants, ["EXHIBIT_STEPS", "EXHIBIT_SEED", "EXHIBIT_WALKERS", "MOST_WALKERS"]);
  });

  it("draws the generator's numbers as the engine does, bit for bit", () => {
    for (const d of c.draws) expect(wander.uniforms(d.seed, d.draws.length)).toEqual(d.draws);
  });

  it("walks every walker step for step as the engine does", () => {
    for (const w of c.walks) {
      const { path, dimension, steps, seed, ...figures } = wander.walk(w.dimension, w.steps, w.seed);
      expect([dimension, steps, seed]).toEqual([w.dimension, w.steps, w.seed]);
      expect(points(path)).toBe(w.path);
      expect(figures).toEqual(w.walk);
    }
  });

  it("sends every crowd out and counts it home as the engine does", () => {
    for (const k of c.crowds) {
      const port = wander.crowd(k.dimension, k.steps, k.walkers, k.seed);
      expect(port.first_returns.join(",")).toBe(k.first_returns);
      expect(port.squares.join(",")).toBe(k.squares);
      expect([port.home, port.rms]).toEqual([k.home, k.rms]);
      const at = [1, 2, Math.floor(k.steps / 2), k.steps];
      expect(at.map((n) => wander.homeBy(port.first_returns, n))).toEqual(k.home_by);
    }
  });

  it("works out the exact chances at every step as the engine does, bit for bit", () => {
    for (const e of c.exact) {
      const tables = {
        home: wander.homeChances(e.dimension, wander.MOST_STEPS),
        first: wander.firstReturns(e.dimension, wander.MOST_STEPS),
        by: wander.returnedBy(e.dimension, wander.MOST_STEPS),
        visits: wander.expectedVisits(e.dimension, wander.MOST_STEPS),
      };
      for (const [key, table] of Object.entries(tables)) {
        expect(
          c.steps.map((n) => table[n]),
          `${key} in ${e.dimension}`,
        ).toEqual(e[key as keyof typeof tables]);
      }
    }
  });

  it("finds the chance ever to return as the engine does", () => {
    expect(wander.DIMENSIONS.map((d) => wander.returnLimit(d))).toEqual(c.limits);
    expect(wander.spaceVisits()).toBe(c.space_visits);
  });
});

describe("the floating image's port (mirage)", () => {
  const c = cases.mirage;
  /** Every number below a picometre as nought: on the axis an image's x is
   *  the rounding of a fan's sines (some 10⁻¹⁸ m), and the blur of an image
   *  of two rays, which always meet, that of their crossing (some 10⁻¹⁴ m);
   *  V8 and glibc round them apart, and no part in 10⁹ of nothing can hold. */
  const snapped = (value: unknown): unknown =>
    typeof value === "number"
      ? Math.abs(value) < 1e-12
        ? 0
        : value
      : Array.isArray(value)
        ? value.map(snapped)
        : typeof value === "object" && value !== null
          ? Object.fromEntries(Object.entries(value).map(([key, v]) => [key, snapped(v)]))
          : value;
  it("keeps the engine's constants", () => {
    expectEngineConstants([mirage], c.constants);
  });

  it("traces the coin's rays between the mirrors and finds its images as the engine does", () => {
    for (const k of c.mirages) {
      const m = k.mirage as mirage.Mirage;
      const rim = mirage.rimM(m);
      expect(
        differences(
          snapped(k),
          snapped({
            mirage: k.mirage,
            rim_m: rim,
            height_m: mirage.heightM(m),
            hole_rim_y: mirage.holeRimY(m),
            bottom_y: c.across.map((s) => mirage.bottomY(m, s * rim)),
            top_y: c.across.map((s) => mirage.topY(m, s * rim)),
            mirror_image_y: c.heights.map((h) => mirage.mirrorImageY(m, h * m.focal_m)),
            coins: k.coins.map(({ coin }) => {
              const points = mirage.coinPoints(m, coin as mirage.Coin);
              return {
                coin,
                points,
                figures: mirage.figures(m, coin as mirage.Coin),
                fan: mirage.fan(m, points[1][0], points[1][1], c.fan),
                images: points.map(([x, y]) => [mirage.imageOf(m, x, y), mirage.imageOf(m, x, y, mirage.SECOND)]),
              };
            }),
          }),
        ),
      ).toEqual([]);
    }
  });

  it("refuses a coin off the mirror and a ray outside it", () => {
    const m = c.mirages[0].mirage as mirage.Mirage;
    expect(() => mirage.coinPoints(m, { x_m: 0.1, width_m: 0.023, raised_m: 0 })).toThrow(/inside its rim/);
    expect(() => mirage.trace(m, 0, -0.01, 0)).toThrow(/between the mirrors/);
  });
});

describe("the heart in the coffee cup's port (caustic)", () => {
  const c = cases.caustic;
  /** Every number below 10⁻¹² of the cup's radius as nought: a ray along a
   *  line's side has its offset as the rounding of a cosine (some 10⁻¹⁷),
   *  which V8 and glibc round apart, and no part in 10⁹ of nothing can hold. */
  const snapped = (value: unknown): unknown =>
    typeof value === "number"
      ? Math.abs(value) < 1e-12
        ? 0
        : value
      : Array.isArray(value)
        ? value.map(snapped)
        : typeof value === "object" && value !== null
          ? Object.fromEntries(Object.entries(value).map(([key, v]) => [key, snapped(v)]))
          : value;

  it("keeps the engine's constants", () => {
    // The page offers one reflection or two, the engine's most.
    expectEngineConstants([caustic], c.constants, ["MAX_REFLECTIONS"]);
  });

  it("traces the rays, their curves and the light on the grid as the engine does", () => {
    for (const k of c.setups) {
      const s = k.setup as caustic.Caustic;
      expect(
        differences(
          snapped(k),
          snapped({
            setup: k.setup,
            toward: caustic.toward(s),
            widest: caustic.widest(s),
            paths: c.incidences.map((i) => caustic.trace(s, i)),
            fan: caustic.fan(s, c.fan),
            curves: Array.from({ length: s.reflections }, (_, r) => caustic.curve(s, r + 1, c.curve)),
            crossing: c.incidences.slice(1, -1).map((i) => caustic.crossing(s, i)),
            meets: caustic.meets(s),
            figures: caustic.figures(s),
            light: Array.from(caustic.light(s, c.rays, c.cells)),
          }),
        ),
      ).toEqual([]);
    }
  });

  it("refuses a grazing ray's crossing and a ray that misses the wall", () => {
    const sun = c.setups[0].setup as caustic.Caustic;
    expect(() => caustic.crossing(sun, Math.PI / 2)).toThrow(/grazing/);
    expect(() => caustic.trace(sun, 2)).toThrow(/−90° to 90°/);
  });
});

describe("the mirror angle's port (kaleidoscope)", () => {
  const c = cases.kaleidoscope;
  /** Every number below 10⁻¹² as nought: a reflection's point in the seam,
   *  straight behind the hinge, is the rounding of a sine (some 10⁻¹⁷), which
   *  V8 and glibc round apart, and no part in 10⁹ of nothing can hold. */
  const snapped = (value: unknown): unknown =>
    typeof value === "number"
      ? Math.abs(value) < 1e-12
        ? 0
        : value
      : Array.isArray(value)
        ? value.map(snapped)
        : typeof value === "object" && value !== null
          ? Object.fromEntries(Object.entries(value).map(([key, v]) => [key, snapped(v)]))
          : value;

  it("keeps the engine's constants", () => {
    expectEngineConstants([kaleidoscope], c.constants);
  });

  it("finds the images, the eye's sight lines and the figures as the engine does", () => {
    for (const k of c.hinges) {
      const h = k.hinge as kaleidoscope.Hinge;
      expect(
        differences(
          snapped(k),
          snapped({
            hinge: k.hinge,
            images: kaleidoscope.images(h),
            sights: kaleidoscope.sights(h),
            eye: kaleidoscope.eyeXy(h),
            figures: kaleidoscope.figures(h),
          }),
        ),
      ).toEqual([]);
    }
  });

  it("counts, unfolds and finds where the count changes as the engine does", () => {
    for (const a of c.angles) {
      expect(
        differences(a, {
          angle_deg: a.angle_deg,
          parts: kaleidoscope.parts(a.angle_deg),
          whole: kaleidoscope.wholeParts(a.angle_deg),
          counts: c.shares.map((s) => kaleidoscope.count(a.angle_deg, a.angle_deg * s)),
          copies: [-3, -2, -1, 0, 1, 2, 3].map((j) => kaleidoscope.copyDeg(a.angle_deg, a.angle_deg / 3, j)),
          changes: kaleidoscope.changes(a.angle_deg),
          extremes: kaleidoscope.extremes(a.angle_deg),
        }),
      ).toEqual([]);
    }
  });

  it("refuses an angle the mirrors cannot stand at, a block outside them and an image that is not there", () => {
    expect(() => kaleidoscope.count(5, 1)).toThrow(/10° and 180°/);
    expect(() => kaleidoscope.count(60, 61)).toThrow(/between the mirrors/);
    expect(() => kaleidoscope.changes(200)).toThrow(/10° and 180°/);
    expect(() => kaleidoscope.sight(c.hinges[0].hinge as kaleidoscope.Hinge, 5)).toThrow(/no such image/);
  });
});

describe("the bent electron beam's port (beam)", () => {
  const c = cases.beam;
  const traced = (t: beam.Trace) => ({
    x_m: t.x_m,
    y_m: t.y_m,
    z_m: t.z_m,
    end: t.end,
    length_m: t.length_m,
    speed_share: t.speed_share,
  });

  it("keeps the engine's constants: CODATA's, the step, the gun", () => {
    expectEngineConstants([beam], c.constants);
  });

  it("gives every voltage its speed and every circle its radius and time as the engine does", () => {
    expect(
      differences(
        { speeds: c.speeds_m_s, light: c.light_shares, relativistic: c.relativistic, circles: c.circles },
        {
          speeds: c.volts.map(beam.speedMS),
          light: c.volts.map(beam.lightShare),
          relativistic: c.volts.map(beam.relativisticExcess),
          circles: c.circles.map(({ voltage_v, field_t }) => ({
            voltage_v,
            field_t,
            radius_m: beam.radiusM(voltage_v, field_t),
            period_s: beam.periodS(field_t),
          })),
        },
      ),
    ).toEqual([]);
  });

  it("reads the coils' axis, the figures, the gun and the traced beam of every tube as the engine does", () => {
    for (const k of c.tubes) {
      const tube = k.tube as beam.Tube;
      expect(
        differences(
          { axis_t: k.axis_t, figures: k.figures, gun: k.gun, trace: k.trace },
          {
            axis_t: c.axis_m.map((x) => beam.axisFieldT(tube, x)),
            figures: beam.figures(tube),
            gun: beam.gun(tube),
            trace: traced(beam.trace(tube)),
          },
        ),
        JSON.stringify(k.tube),
      ).toEqual([]);
    }
  });

  it("holds every magnet's poles where the engine does and bends the beam through them as it does", () => {
    const points = c.points as beam.Point[];
    for (const k of c.magnets) {
      const tube = k.tube as beam.Tube;
      const magnet = k.magnet as beam.Magnet;
      const at = beam.poles(tube, magnet);
      expect(
        differences(
          { poles: k.poles, fields_t: k.fields_t, trace: k.trace },
          {
            poles: at,
            fields_t: points.map((p) => beam.magnetFieldT(at, ...p)),
            trace: traced(beam.trace(tube, magnet)),
          },
        ),
        JSON.stringify(k.magnet),
      ).toEqual([]);
    }
  });

  it("refuses a circle with no field, a gun with no voltage and a magnet held off the bulb", () => {
    const tube = c.tubes[0].tube as beam.Tube;
    expect(() => beam.radiusM(200, 0)).toThrow(/needs a field/);
    expect(() => beam.periodS(-1e-3)).toThrow(/needs a field/);
    expect(() => beam.speedMS(0)).toThrow(/more than nothing/);
    expect(() => beam.relativisticExcess(-1)).toThrow(/more than nothing/);
    const off = { ...(c.magnets[0].magnet as beam.Magnet), x_m: 0.08, y_m: 0.01 };
    expect(() => beam.poles(tube, off)).toThrow(/in front of the bulb/);
  });
});

describe("current from the Earth's field's port (inductor)", () => {
  const c = cases.inductor;

  it("keeps the engine's constants: the field at Winterthur, copper, the needle's step", () => {
    expectEngineConstants([inductor], c.constants, ["FRAME_S", "MAX_DURATION_S", "START_TURNS_PER_S"]);
  });

  it("gives the field, the four axles and every axle's frame and parts as the engine does", () => {
    expect(
      differences(
        { field: c.field, presets: c.presets, axles: c.axles },
        {
          field: {
            total_t: inductor.totalT(),
            horizontal_t: inductor.horizontalT(),
            inclination_deg: inductor.inclinationDeg(),
            declination_deg: inductor.declinationDeg(),
          },
          presets: Object.fromEntries(inductor.AXLES.map((name) => [name, inductor.preset(name)])),
          axles: c.axles.map(({ axle }) => ({
            axle,
            frame: inductor.frame(axle),
            parts_t: inductor.partsT(axle),
            across_t: inductor.acrossT(axle),
          })),
        },
      ),
    ).toEqual([]);
    // Along the field the coil cuts only the rounding's 10⁻²¹ T, on both sides.
    const along = inductor.preset("field");
    expect(differences(c.along_field.along_t, inductor.partsT(along)[0])).toEqual([]);
    expect(c.along_field.across_t).toBeLessThan(1e-19);
    expect(inductor.acrossT(along)).toBeLessThan(1e-19);
  });

  it("gives every build its resistance, voltages, currents, needle and figures as the engine does", () => {
    const axles = c.axles.map(({ axle }) => axle);
    for (const b of c.builds) {
      const coil = b.coil as inductor.Coil;
      const meter = b.meter as inductor.Meter;
      expect(
        differences(
          {
            area_m2: b.area_m2,
            coil_resistance_ohm: b.coil_resistance_ohm,
            resistance_ohm: b.resistance_ohm,
            inductance_h: b.inductance_h,
            responses: b.responses,
            voltages_v: b.voltages_v,
            currents_a: b.currents_a,
            figures: b.figures,
            steps: b.steps,
          },
          {
            area_m2: inductor.areaM2(coil),
            coil_resistance_ohm: inductor.coilResistanceOhm(coil),
            resistance_ohm: inductor.resistanceOhm(coil, meter),
            inductance_h: inductor.inductanceH(coil),
            responses: c.speeds.map((f) => inductor.response(meter, f)),
            voltages_v: axles.map((a) => c.angles.map((theta) => inductor.voltageV(coil, a, theta, 2 * Math.PI * 1.5))),
            currents_a: axles.map((a) => c.angles.map((theta) => inductor.currentA(coil, meter, a, theta, -3.0))),
            figures: axles.map((a) => c.speeds.map((f) => inductor.figures(coil, meter, a, f))),
            steps: b.steps.map((s) => ({
              ...s,
              after: inductor.step(coil, meter, s.axle, s.needle as inductor.Needle, s.theta_from, s.theta_to, s.dt_s),
            })),
          },
        ),
        JSON.stringify(b.coil),
      ).toEqual([]);
    }
  });

  it("turns the crank frame by frame as the engine's runs do, the needle stepped from the frames' angles", () => {
    const frameS = c.constants.FRAME_S;
    for (const r of c.runs) {
      const coil = c.builds[r.build].coil as inductor.Coil;
      const meter = c.builds[r.build].meter as inductor.Meter;
      const rate = (r.backwards ? -1 : 1) * 2 * Math.PI * r.turns_per_s;
      const frames = Math.round(r.duration_s / frameS);
      const run = { t_s: [] as number[], theta_rad: [] as number[], voltage_v: [] as number[], needle: [] as number[] };
      let needle: inductor.Needle = inductor.AT_REST;
      for (let k = 0; k <= frames; k++) {
        const theta = rate * (k * frameS);
        run.t_s.push(k * frameS);
        run.theta_rad.push(theta);
        run.voltage_v.push(inductor.voltageV(coil, r.axle, theta, rate));
        run.needle.push(needle[0]);
        if (k < frames) needle = inductor.step(coil, meter, r.axle, needle, theta, rate * ((k + 1) * frameS), frameS);
      }
      expect(differences(r.run, { ...run, last: needle }), JSON.stringify(r.axle)).toEqual([]);
    }
  });

  it("refuses a frame that runs backwards and a crank past twenty turns a second", () => {
    const b = c.builds[0];
    const axle = inductor.preset("vertical");
    expect(() =>
      inductor.step(b.coil as inductor.Coil, b.meter as inductor.Meter, axle, inductor.AT_REST, 0, 1, -0.1),
    ).toThrow(/forwards/);
    expect(() => inductor.figures(b.coil as inductor.Coil, b.meter as inductor.Meter, axle, 21)).toThrow(/20 times/);
  });
});

describe("the jumping ring's port (ring)", () => {
  const c = cases.ring;

  // The run's sampling, the force it samples and the field's and the
  // motion's energy are the engine's alone (the page steps by its frames and
  // writes the energies as equations): written out here on the port's state.
  const forceN = (coil: ring.Coil, r: ring.Ring, s: ring.State) =>
    (s.coil_a * s.ring_a * -ring.mutualH(coil, r, s.z_m)) / coil.reach_m;
  const fieldJ = (coil: ring.Coil, r: ring.Ring, s: ring.State) =>
    (coil.inductance_h * s.coil_a * s.coil_a) / 2 +
    ring.mutualH(coil, r, s.z_m) * s.coil_a * s.ring_a +
    (ring.selfInductanceH(r) * s.ring_a * s.ring_a) / 2;
  const mechanicalJ = (r: ring.Ring, s: ring.State) => ring.massKg(r) * (s.v_m_s ** 2 / 2 + shared.G * s.z_m);

  /** The engine's `run`, built from the page's `advance`: the switch closed
   *  at the start, let go after `pressS` (`null`: held), sampled as the engine
   *  samples, with the run's energy account. */
  function runFrom(
    coil: ring.Coil,
    r: ring.Ring,
    durationS: number,
    pressS: number | null,
    rampS = 0.0,
    phaseDeg = ring.SWITCH_PHASE_DEG,
  ) {
    let state = ring.close(ring.rest(), rampS, phaseDeg);
    const startField = fieldJ(coil, r, state);
    const startMech = mechanicalJ(r, state);
    const out = { t_s: [] as number[], z_m: [] as number[], coil_a: [] as number[], ring_a: [] as number[] };
    const force: number[] = [];
    let peak = state.z_m;
    let peakAt = 0.0;
    const steps = roundHalfEven(durationS / ring.STEP_S);
    for (let n = 0; n <= steps; n++) {
      const now = n * ring.STEP_S;
      if (n % c.constants.SAMPLE_EVERY === 0) {
        out.t_s.push(now);
        out.z_m.push(state.z_m);
        out.coil_a.push(state.coil_a);
        out.ring_a.push(state.ring_a);
        force.push(forceN(coil, r, state));
      }
      if (n === steps) break;
      if (pressS !== null && now >= pressS && state.closed && !state.opening) state = ring.letGo(state);
      state = ring.advance(coil, r, state);
      if (state.z_m > peak) {
        peak = state.z_m;
        peakAt = now + ring.STEP_S;
      }
    }
    // The engine writes no unaccounted energy (the mains' less everything
    // else, a few µJ of 65 J, where a last bit of a `sin` is a part in 10⁸):
    // the port's own account is closed in its own test below.
    return {
      ...out,
      force_n: force,
      peak_m: peak,
      peak_at_s: peakAt,
      energy: {
        supplied_j: state.supplied_j,
        coil_heat_j: state.coil_heat_j,
        ring_heat_j: state.ring_heat_j,
        rubbed_j: state.rubbed_j,
        landed_j: state.landed_j,
        switched_j: state.switched_j,
        field_change_j: fieldJ(coil, r, state) - startField,
        mechanical_change_j: mechanicalJ(r, state) - startMech,
      },
    };
  }

  it("closes the port's own energy account to a part in 10⁷, as the engine's", () => {
    for (const b of c.builds) {
      for (const k of b.rings) {
        const { energy: e } = runFrom(b.coil as ring.Coil, k.ring as ring.Ring, c.press_s, ring.PRESS_S);
        const spent =
          e.coil_heat_j +
          e.ring_heat_j +
          e.rubbed_j +
          e.landed_j +
          e.switched_j +
          e.field_change_j +
          e.mechanical_change_j;
        // A ring too heavy to lift itself on average still hops on the coil
        // where the push peaks, a hundred times a second: a step that lands
        // it is stepped across the contact, and books a tenth of its landing
        // at most amiss (the 20 V coil's aluminium ring: 20 µJ of 1.3 J).
        expect(Math.abs(e.supplied_j - spent)).toBeLessThanOrEqual(1e-7 * e.supplied_j + 0.1 * e.landed_j);
      }
    }
  });

  it("keeps the engine's constants", () => {
    // The run's sampling is the engine's: the page keeps its own scope.
    expectEngineConstants([ring, shared], c.constants, ["SAMPLE_EVERY"]);
  });

  /** Every build's every ring, named by the voltage and the ring. */
  const rings = c.builds.flatMap((b) =>
    b.rings.map((k) => [`${b.coil.voltage_v} V`, JSON.stringify(k.ring), b, k] as const),
  );

  it.each(rings)("gives the ring, its phasors and its figures at %s, %s, as the engine does", (_v, _r, b, k) => {
    const coil = b.coil as ring.Coil;
    const r = k.ring as ring.Ring;
    expect(
      differences(
        {
          resistance_ohm: k.resistance_ohm,
          mass_kg: k.mass_kg,
          self_inductance_h: k.self_inductance_h,
          lag_deg: k.lag_deg,
          mutual_h: k.mutual_h,
          steady: k.steady,
          figures: k.figures,
        },
        {
          resistance_ohm: ring.resistanceOhm(r),
          mass_kg: ring.massKg(r),
          self_inductance_h: ring.selfInductanceH(r),
          lag_deg: ring.lagDeg(coil, r),
          mutual_h: c.heights_m.map((z) => ring.mutualH(coil, r, z)),
          steady: c.heights_m.map((z) => ring.steady(coil, r, z)),
          figures: ring.figures(coil, r),
        },
      ),
    ).toEqual([]);
  });

  it.each(rings)("steps a press at %s with %s as the engine does", (_v, _r, b, k) => {
    const run = runFrom(b.coil as ring.Coil, k.ring as ring.Ring, c.press_s, ring.PRESS_S);
    expect(differences(k.press, run)).toEqual([]);
  });

  it("floats the held ring and throws it on a surge as the engine does", () => {
    const coil = c.builds[0].coil as ring.Coil;
    const aluminium = c.builds[0].rings[0].ring as ring.Ring;
    const cooled = c.builds[0].rings[3].ring as ring.Ring;
    expect(differences(c.hold, runFrom(coil, aluminium, c.hold_s, null, ring.RAMP_S))).toEqual([]);
    expect(
      differences(c.surge, {
        phase_deg: c.surge.phase_deg,
        launch_height_m: ring.launchHeightM(coil, aluminium, c.surge.phase_deg),
        run: runFrom(coil, cooled, c.press_s, ring.PRESS_S, 0.0, c.surge.phase_deg),
      }),
    ).toEqual([]);
  });

  it("lets go of a held switch where the coil's current passes zero, and the ring keeps its flux", () => {
    const coil = c.builds[0].coil as ring.Coil;
    const r = c.builds[0].rings[0].ring as ring.Ring;
    let state = ring.close(ring.rest());
    for (let n = 0; n < 1000; n++) state = ring.advance(coil, r, state);
    state = ring.letGo(state);
    let before = state;
    while (state.closed) {
      before = state;
      state = ring.advance(coil, r, state);
    }
    // Opened within a step of the zero, never later.
    expect(Math.sign(before.coil_a)).not.toBe(0);
    expect(state.coil_a).toBe(0);
    expect(state.opening).toBe(false);
    expect(state.since_s - before.since_s).toBeCloseTo(ring.STEP_S, 12);
  });
});

describe("Kelvin's thunderstorm's port (kelvin)", () => {
  const c = cases.kelvin;
  const cans = c.cans as kelvin.Cans[];
  const frameS = c.constants.FRAME_S;

  // The cans' energy C·(V_L² + V_R²)/2 and the drops' power n·(q_L·V_L + q_R·V_R)
  // are the engine's alone (the page writes them as equations): written out
  // here, the power on the port's charges, which the page draws.
  const energyJ = (d: kelvin.Dropper, x: kelvin.Cans) => (d.can_f * (x.left_v ** 2 + x.right_v ** 2)) / 2;
  const dropsPowerW = (d: kelvin.Dropper, x: kelvin.Cans) => {
    const [qLeft, qRight] = kelvin.dropChargesC(d, x);
    return d.drops_per_s * (qLeft * x.left_v + qRight * x.right_v);
  };

  /** The engine's `run`, built from the page's `advance`: the cans from the
   *  start, a frame of `stepS` at a time and the rest in a shorter one, the
   *  sparks at their moments. */
  function runFrom(d: kelvin.Dropper, durationS: number, stepS: number) {
    let state = kelvin.start();
    const out = {
      times_s: [0.0],
      left_v: [state.left_v],
      right_v: [state.right_v],
      sparks_s: [] as number[],
      peaks_v: [] as number[],
    };
    const frames = Math.ceil(durationS / stepS - 1e-9);
    for (let k = 0; k < frames; k++) {
      const begin = k * stepS;
      const dt = Math.min(stepS, durationS - begin);
      const step = kelvin.advance(d, state, dt);
      for (const spark of step.sparks) {
        out.sparks_s.push(begin + spark.at_s);
        out.peaks_v.push(spark.peak_v);
      }
      state = step.cans;
      out.times_s.push(begin + dt);
      out.left_v.push(state.left_v);
      out.right_v.push(state.right_v);
    }
    return out;
  }

  it("keeps the engine's constants", () => {
    // The run's frame is the server's (the page steps the browser's frames);
    // the narrowest gap and the longest run bound what the server takes, and
    // the page's sliders stay inside them.
    expectEngineConstants([kelvin], c.constants, ["FRAME_S", "NARROWEST_GAP_M", "MAX_DURATION_S"]);
  });

  it("gives every build's growth, breakdown, figures, charges, energy and wait as the engine does", () => {
    for (const k of c.droppers) {
      const d = k.dropper as kelvin.Dropper;
      expect(
        differences(
          {
            growth_per_s: k.growth_per_s,
            breakdown_v: k.breakdown_v,
            figures: k.figures,
            charges: k.charges,
            energy_j: k.energy_j,
            power_w: k.power_w,
            to_spark_s: k.to_spark_s,
          },
          {
            growth_per_s: kelvin.growthPerS(d),
            breakdown_v: kelvin.breakdownV(d),
            figures: kelvin.figures(d),
            charges: cans.map((x) => kelvin.dropChargesC(d, x)),
            energy_j: cans.map((x) => energyJ(d, x)),
            power_w: cans.map((x) => dropsPowerW(d, x)),
            to_spark_s: cans.map((x) => kelvin.toSparkS(d, x)),
          },
        ),
      ).toEqual([]);
    }
  });

  it("steps every can by every step with the engine's sparks, and runs the engine's run", () => {
    for (const k of c.droppers) {
      const d = k.dropper as kelvin.Dropper;
      const steps = cans.map((x) => c.steps_s.map((dt) => kelvin.advance(d, x, dt)));
      expect(differences(k.steps, steps)).toEqual([]);
      expect(differences(k.run, runFrom(d, c.run_s, frameS))).toEqual([]);
    }
  });

  it("lands frame by frame where one long step lands, as the page's clock steps it", () => {
    const d = c.droppers[0].dropper as kelvin.Dropper;
    let framed = kelvin.start();
    let sparks = 0;
    for (let n = 0; n < 1200; n++) {
      const step = kelvin.advance(d, framed, frameS);
      framed = step.cans;
      sparks += step.sparks.length;
    }
    const whole = kelvin.advance(d, kelvin.start(), 1200 * frameS);
    expect(sparks).toBe(whole.sparks.length);
    expect(Math.abs(framed.left_v / whole.cans.left_v - 1)).toBeLessThan(1e-9);
  });
});

describe("the water rocket's port (rocket)", () => {
  const c = cases.rocket;

  /** The engine's `run`, from the page's `advance`: the launch sampled as
   *  the engine samples it, to the landing. */
  function sampled(r: rocket.Rocket, pulse: boolean) {
    const out = { t_s: [] as number[], y_m: [] as number[], v_m_s: [] as number[], water_kg: [] as number[] };
    const gauge: number[] = [];
    let flight = rocket.launch(r, pulse);
    for (let k = 0; ; k++) {
      const at = k / c.constants.SAMPLES_PER_S;
      flight = rocket.advance(r, flight, at, pulse);
      out.t_s.push(at);
      out.y_m.push(flight.y_m);
      out.v_m_s.push(flight.v_m_s);
      out.water_kg.push(rocket.waterKg(r, flight));
      gauge.push(rocket.pressurePa(r, flight.air_m3, flight.air_kg) - rocket.AIR_PA);
      if (flight.phase === "landed" || at >= c.constants.MAX_DURATION_S) break;
    }
    return { ...out, gauge_pa: gauge };
  }

  it("holds the engine's constants", () => {
    expectEngineConstants([rocket, shared], c.constants, ["SAMPLES_PER_S", "MAX_DURATION_S"]);
  });

  it("flies every bottle as the engine does: its figures, its highest points and its launches frame by frame", () => {
    for (const k of c.rockets) {
      const r = k.rocket as rocket.Rocket;
      expect(differences(k.figures, rocket.figures(r))).toEqual([]);
      expect(differences(k.most_fill, rocket.mostFill(r))).toEqual([]);
      expect(differences(k.apogee_m, [rocket.apogee(r), rocket.apogee(r, false)])).toEqual([]);
      expect(differences(k.run, sampled(r, true))).toEqual([]);
      expect(differences(k.bare, sampled(r, false))).toEqual([]);
    }
  });

  it("finds the page's bottle's height at every tenth of it and its best fill as the engine does", () => {
    const page = c.rockets[0].rocket as rocket.Rocket;
    const heights = c.fills.map((fill) => [rocket.apogee({ ...page, fill }), rocket.apogee({ ...page, fill }, false)]);
    expect(differences(c.heights, heights)).toEqual([]);
    expect(differences(c.best, rocket.bestFill(page))).toEqual([]);
  });

  it("lands frame by frame on the states the steps reach, whatever the frames", () => {
    const r = c.rockets[0].rocket as rocket.Rocket;
    const stepped = new Map<number, rocket.Flight>();
    let each = rocket.launch(r);
    stepped.set(each.t_s, each);
    while (each.phase !== "landed") {
      each = rocket.step(r, each);
      stepped.set(each.t_s, each);
    }
    const frames = [1e-5, 3e-4, 1 / 60, 0.1];
    let flight = rocket.launch(r);
    let clock = 0;
    for (let n = 0; flight.phase !== "landed"; n++) {
      clock += frames[n % frames.length];
      flight = rocket.advance(r, flight, clock);
      expect(flight.t_s).toBeLessThanOrEqual(clock + 1e-12);
      expect(stepped.get(flight.t_s)).toEqual(flight);
    }
    expect(flight).toEqual(each);
  });
});

describe("the oloid's port", () => {
  it("rolls both bodies over a round, sets them down and draws them as the engine does", () => {
    const c = cases.oloid;
    expectEngineConstants([oloid], c.constants);
    const keys = [
      "turn_rad",
      "a_x_m",
      "a_y_m",
      "b_x_m",
      "b_y_m",
      "line_m",
      "centre_x_m",
      "centre_y_m",
      "centre_m",
      "area_m2",
      "volume_m3",
    ] as const;
    for (const k of c.bodies) {
      const body = k.body as oloid.Body;
      const page = oloid.track(body);
      const poses = c.progress.map((s) => oloid.pose(page, s));
      const [arcA, arcB] = oloid.edges(body, 7);
      const arcs = [...arcA, ...arcB];
      const points = arcs.map((e) => e.point);
      expect(
        differences(k, {
          body: k.body,
          poses: {
            ...Object.fromEntries(keys.map((key) => [key, poses.map((p) => p[key])])),
            rotation: poses.flatMap((p) => p.rotation),
            shift_m: poses.flatMap((p) => p.shift_m),
          },
          segments: c.progress.flatMap((s) => oloid.segment(body, s).flat()),
          edges: arcs.flatMap((e) => [...e.point, ...e.normals[0], ...e.normals[1]]),
          drawn: poses.flatMap((p) => oloid.placed(p, points).flat()),
          coarse: oloid.track(body, c.coarse_steps).states.flat(),
          figures: oloid.figures(body),
        }),
      ).toEqual([]);
    }
  });
});

describe("the electrostatic dance's port (dance)", () => {
  const c = cases.dance;
  const boxes = c.boxes.map((k) => ({ ...k, box: k.box as dance.Box }));

  it("keeps the engine's constants", () => {
    expectEngineConstants([dance], c.constants);
  });

  it("lays the plate on, steps from there, and answers the figures and one bead's round trips as the engine does", () => {
    for (const k of boxes) {
      const laid = dance.start(k.box);
      expect(
        differences(
          { radii: k.radii, figures: k.figures, start: k.start, steps: k.steps, steady: k.steady },
          {
            radii: dance.radiiM(k.box),
            figures: dance.figures(k.box),
            start: laid,
            steps: c.steps_s.map((dt) => dance.advance(k.box, laid, dt)),
            steady: k.fields.map((f) => dance.steady(k.box, k.box.radius_m, f)),
          },
        ),
      ).toEqual([]);
    }
  });

  it("dances frame by frame as the engine's run does, to the last frame's beads", () => {
    for (const k of boxes) {
      let state = dance.start(k.box);
      const dancing = (s: dance.Dance) => s.resting.filter((lying) => !lying).length;
      const run = {
        plate_c: [state.plate_c],
        hops: [state.hops],
        carried_c: [state.carried_c],
        dancing: [dancing(state)],
      };
      const frames = Math.ceil(c.run_s / c.frame_s - 1e-9);
      for (let f = 0; f < frames; f++) {
        state = dance.advance(k.box, state, Math.min(c.frame_s, c.run_s - f * c.frame_s));
        run.plate_c.push(state.plate_c);
        run.hops.push(state.hops);
        run.carried_c.push(state.carried_c);
        run.dancing.push(dancing(state));
      }
      expect(differences({ run: k.run, last: k.last }, { run, last: state })).toEqual([]);
    }
  });

  it("refuses a box the engine refuses, a dance of another box and a step backwards", () => {
    const b = boxes[0].box;
    expect(() => dance.start({ ...b, radius_m: 0.01 })).toThrow(/radius/);
    expect(() => dance.start({ ...b, gap_m: 0.004 })).toThrow(/gap/);
    expect(() => dance.figures({ ...b, plate_charge_c: 2e-6 })).toThrow(/sparks/);
    expect(() => dance.start({ ...b, beads: 0 })).toThrow(/beads/);
    expect(() => dance.advance(b, dance.start(b), -1)).toThrow(/forwards/);
    expect(() => dance.advance({ ...b, beads: 3 }, dance.start(b), 0.1)).toThrow(/number of beads/);
  });
});

describe("Euler's disk's port (disk)", () => {
  it("tilts, whirrs, turns and lies still at every time as the engine does, and scales the toy as it does", () => {
    const c = cases.disk;
    expectEngineConstants([eulerDisk, shared], c.constants);
    expect(
      differences(
        c.scaled,
        c.radii.map((r) => eulerDisk.scaled(r, 10.0)),
      ),
    ).toEqual([]);
    for (const k of c.discs) {
      const d = k.disc as eulerDisk.Disc;
      const t0 = eulerDisk.stopS(d);
      const start = d.tilt_deg * TO_RAD;
      expect(
        differences(k, {
          disc: k.disc,
          times: k.times,
          states: k.times.map((t) => eulerDisk.state(d, t)),
          tilts: [0.0, 0.5, 0.999, 1.0].map((share) => eulerDisk.tiltRad(d, t0 * share)),
          energy: [eulerDisk.potentialJ(d, start), eulerDisk.kineticJ(d, start)],
          drain: eulerDisk.drainRad3S(d),
          stop: t0,
          lift_off: eulerDisk.liftOffS(d),
          end: eulerDisk.endS(d),
          figures: eulerDisk.figures(d),
        }),
      ).toEqual([]);
    }
  });

  it("refuses a disc the engine refuses and a time before the start or past t₀", () => {
    expect(() => eulerDisk.scaled(0.001, 10)).toThrow(/radius/);
    expect(() => eulerDisk.scaled(0.0375, 25)).toThrow(/tilted/);
    const toy = eulerDisk.scaled(0.0375, 10);
    expect(() => eulerDisk.state(toy, -1)).toThrow(/naught/);
    expect(() => eulerDisk.tiltRad(toy, eulerDisk.stopS(toy) + 1)).toThrow(/flat/);
  });
});

describe("the balancing forks' port (forks)", () => {
  it("places the parts, finds the centre, the rest, the swing and the figures as the engine does", () => {
    const c = cases.forks;
    expectEngineConstants([forks], c.constants);
    const tilts = c.tilts_deg.map((a) => a * TO_RAD);
    for (const k of c.builds) {
      const b = forks.makeBalance(k.build as forks.ForkBalance);
      const hangs = forks.restTiltRad(b) !== null;
      expect(
        differences(k, {
          build: k.build,
          mass_kg: forks.massKg(b),
          centre_m: forks.centreM(b),
          rest_rad: forks.restTiltRad(b),
          joint: forks.joint(b),
          handle_end: forks.handleEnd(b),
          toothpick: forks.toothpickEnds(b),
          heights_m: tilts.map((a) => forks.centreHeightM(b, a)),
          placed: tilts.map((a) => forks.placed(forks.handleEnd(b), a)),
          swing_rad: hangs ? c.swings.map(([a, t]) => forks.swingRad(b, a * TO_RAD, t)) : null,
          figures: forks.figures(b),
        }),
      ).toEqual([]);
    }
  });

  it("refuses a fork, a toothpick, a joint, an angle and a swing the engine refuses", () => {
    const b = forks.makeBalance(cases.forks.builds[0].build as forks.ForkBalance);
    expect(() => forks.makeBalance({ ...b, fork: { ...b.fork, length_m: 0.6 } })).toThrow(/fork is/);
    expect(() => forks.makeBalance({ ...b, fork: { ...b.fork, head_m: 0.3 } })).toThrow(/head/);
    expect(() => forks.makeBalance({ ...b, toothpick: { ...b.toothpick, mass_kg: 0.02 } })).toThrow(/toothpick/);
    expect(() => forks.makeBalance({ ...b, crossing_m: 0.07 })).toThrow(/out from the rim/);
    expect(() => forks.makeBalance({ ...b, angle_deg: 120 })).toThrow(/below it/);
    expect(() => forks.swingRad(b, 0.5, 0)).toThrow(/small swing/);
    expect(() => forks.swingRad({ ...b, angle_deg: -10 }, 0.05, 0)).toThrow(/hang/);
  });
});

describe("the chair and the wheel's port (swivel)", () => {
  it("turns the chair, steps the frames, runs the wishes and states the figures as the engine does", () => {
    const c = cases.swivel;
    expectEngineConstants([swivel], c.constants);
    expect(
      differences(c.tilt_steps, [
        swivel.tiltStep(0.0, Math.PI, 0.5),
        swivel.tiltStep(Math.PI, 0.0, 0.25),
        swivel.tiltStep(1.0, 1.01, 1 / 60),
        swivel.tiltStep(2.0, 2.0, 0.1),
      ]),
    ).toEqual([]);
    expect(
      differences(
        c.friction_steps,
        [
          [0.001, 1.0],
          [-0.001, 1.0],
          [-1.0, 1.0],
          [2.0, 0.5],
        ].map(([share, dt]) => swivel.frictionStep(share, 0.1, dt)),
      ),
    ).toEqual([]);
    for (const k of c.builds) {
      const chair = swivel.makeChair(k.chair as swivel.Chair);
      const w = k.wheel as swivel.Wheel;
      const tilts = c.tilt_deg.map((a) => a * TO_RAD);
      let s = swivel.rest(w);
      const frames = c.frames.map(([dt, reach, wish]) => {
        s = swivel.step({ ...chair, reach_m: reach }, w, s, wish * TO_RAD, dt);
        return s;
      });
      expect(
        differences(k, {
          chair: k.chair,
          wheel: k.wheel,
          spin: [swivel.spinInertiaKgM2(w), swivel.acrossInertiaKgM2(w), swivel.spinMomentum(w)],
          arms: swivel.armsKgM2(chair),
          inertia: tilts.map((a) => swivel.chairInertiaKgM2(chair, w, a)),
          from_rest: tilts.map((a) => swivel.fromRestRadS(chair, w, a)),
          rate: tilts.map((a) => swivel.chairRateRadS(chair, w, 3.0, a)),
          torque: [-2.0, 0.0, 1.0, Math.PI].map((r) => swivel.handsTorqueNm(w, r)),
          push: tilts.slice(0, -1).map((a) => swivel.pushNm(w, a, a + 0.05, 1 / 60)),
          frames,
          figures: swivel.figures(chair, w),
          runs: c.moves.map(([moves, seconds]) => swivel.run(chair, w, moves as [number, number][], seconds as number)),
        }),
      ).toEqual([]);
    }
  });

  it("refuses a wheel, a chair, a tilt and a step the engine refuses", () => {
    expect(() => swivel.makeWheel(0.1, 0.33, 3)).toThrow(/rim/);
    expect(() => swivel.makeWheel(2, 0.33, 11)).toThrow(/spins/);
    const chair = swivel.makeChair({ seated_kg_m2: 2, arm_kg: 3.5, shoulder_m: 0.2, reach_m: 0.5, friction_n_m: 0.1 });
    expect(() => swivel.makeChair({ ...chair, reach_m: 0.3 })).toThrow(/hub/);
    expect(() => swivel.makeChair({ ...chair, friction_n_m: 3 })).toThrow(/friction/);
    expect(() => swivel.tiltStep(0, 4, 0.1)).toThrow(/upright/);
    const w = swivel.makeWheel(2, 0.33, 3);
    expect(() => swivel.step(chair, w, swivel.rest(w), 0, 0)).toThrow(/step/);
    expect(() => swivel.pushNm(w, 0, 1, 0)).toThrow(/takes time/);
    expect(() => swivel.run(chair, w, [], 200)).toThrow(/lasts/);
  });
});

describe("the plucked string's port (pluck)", () => {
  const c = cases.pluck;

  it("keeps the engine's constants: the string, the first pluck, the harmonics, the ring-down and the bounds", () => {
    expectEngineConstants([pluck], c.constants, ["LENGTH_M", "TENSION_N", "DENSITY_KG_M", "HEIGHT_M"]);
  });

  it("answers every string's figures and played shares under every pluck as the engine does", () => {
    for (const k of c.builds) {
      const s = k.string as pluck.PluckedString;
      const p = k.pluck as pluck.Pluck;
      expect(
        differences(k, {
          string: k.string,
          pluck: k.pluck,
          figures: pluck.figures(s, p),
          heard: pluck.heard(s, p),
          heard_five: pluck.heard(s, p, 5),
        }),
      ).toEqual([]);
    }
  });

  it("draws every pluck's corners and places from before the pluck to past a period as the engine does", () => {
    for (const k of c.shapes) {
      const p = k.pluck as pluck.Pluck;
      expect(
        differences(k, {
          pluck: k.pluck,
          missing: pluck.missing(p),
          missing_played: pluck.missing(p, pluck.PLAYED),
          corners: c.cycles.map((cycles) => pluck.corners(p, cycles)),
          places: c.cycles.map((cycles) => c.xi.map((xi) => pluck.placeM(p, xi, cycles))),
        }),
      ).toEqual([]);
    }
    expect(
      differences(
        c.ring_down,
        Array.from({ length: pluck.PLAYED }, (_, i) => c.since_s.map((t) => pluck.ringDown(i + 1, t))),
      ),
    ).toEqual([]);
  });

  it("refuses a pluck too steep, half a harmonic, a place off the string, no time and a time before the pluck", () => {
    const s = c.builds[0].string as pluck.PluckedString;
    const p = c.builds[0].pluck as pluck.Pluck;
    expect(() => pluck.soundingM(s, { at: 0.05, height_m: 0.0051, stop: 1 })).toThrow(/steeper/);
    expect(() => pluck.swingM(p, 0)).toThrow(/whole number/);
    expect(() => pluck.heard(s, p, 2.5)).toThrow(/whole number/);
    expect(() => pluck.placeM(p, 1.1, 0)).toThrow(/between the bridge/);
    expect(() => pluck.corners(p, Number.NaN)).toThrow(/finite/);
    expect(() => pluck.ringDown(1, -1)).toThrow(/from the pluck on/);
  });
});

describe("the vibrating drumhead's port (drum)", () => {
  const c = cases.drum;
  const places = c.places as [number, number][];
  const membranes = c.membranes.map((k) => k.membrane as drum.Membrane);

  it("keeps the engine's constants: the ladder's top, the series' bounds, the still and the strike's reach", () => {
    expectEngineConstants([drum], c.constants, [
      "RADIUS_M",
      "TENSION_N_M",
      "DENSITY_KG_M2",
      "START_M",
      "START_N",
      "LAMP_HZ",
    ]);
  });

  it("sums Bessel's series, finds its zeros and the ladder, and draws every mode's shape as the engine does", () => {
    const bessel = c.bessel.map((_, m) => c.xs.map((x) => drum.besselJ(m, x)));
    expect(differences(c.bessel, bessel)).toEqual([]);
    expect(drum.ladder().map((mode) => [...mode])).toEqual(c.ladder);
    const zeros = c.zeros.map(([m, n]) => [m, n, drum.besselZero(m, n)]);
    expect(differences(c.zeros, zeros)).toEqual([]);
    for (const k of c.modes) {
      const [m, n] = k.mode;
      expect(
        differences(k, {
          mode: k.mode,
          ratio: drum.ratio(m, n),
          circles: drum.nodalCircles(m, n),
          diameters: drum.nodalDiameters(m),
          norm_sq: drum.normSq(m, n),
          shapes: places.map(([rho, angle]) => drum.shape(m, n, rho, angle)),
        }),
      ).toEqual([]);
    }
  });

  it("answers every membrane's figures under every lamp, and every strike's swings and shares, as the engine does", () => {
    c.membranes.forEach((k, i) => {
      const looks = k.looks.map((look) => ({
        ...look,
        figures: drum.figures(membranes[i], look.m, look.n, look.lamp_hz),
      }));
      expect(differences(k.looks, looks)).toEqual([]);
    });
    for (const k of c.strikes) {
      expect(differences(k, { rho0: k.rho0, struck: drum.struck(k.rho0), shares: drum.shares(k.rho0) })).toEqual([]);
    }
    const seen = c.seen.map(([f, lamp]) => [f, lamp, drum.seenHz(f, lamp), drum.lastFlashS(f / 100, lamp)]);
    expect(differences(c.seen, seen)).toEqual([]);
  });

  it("weighs the modes' shapes, driven and struck, seconds and an hour on, as the engine does", () => {
    const modes: drum.Mode[] = [
      [2, 1],
      [0, 2],
      [7, 1],
    ];
    const both = membranes.slice(0, 2);
    const driven = both.flatMap((mb) => modes.map(([m, n]) => c.times.map((t) => drum.drivenWeight(mb, m, n, t))));
    expect(differences(c.driven, driven)).toEqual([]);
    const struck = both.flatMap((mb) => [0.3, 0.0].map((r) => c.times.map((t) => drum.struckWeights(mb, r, t))));
    expect(differences(c.struck, struck)).toEqual([]);
  });

  it("refuses an order, a count, an argument, a place, a strike, a lamp and a time the engine refuses", () => {
    expect(() => drum.besselJ(11, 1)).toThrow(/whole number from 0/);
    expect(() => drum.besselJ(1.5, 1)).toThrow(/whole number from 0/);
    expect(() => drum.besselZero(0, 0)).toThrow(/counted from 1/);
    expect(() => drum.besselJ(0, 21)).toThrow(/from 0 to 20/);
    expect(() => drum.shape(0, 1, 1.2, 0)).toThrow(/within the rim/);
    expect(() => drum.shares(0.97)).toThrow(/middle to 0.95/);
    expect(() => drum.seenHz(100, 0.1)).toThrow(/0.5 to 5000/);
    expect(() => drum.seenHz(-1, 100)).toThrow(/naught or more/);
    expect(() => drum.lastFlashS(-0.1, 100)).toThrow(/from naught on/);
  });
});

describe("the window to the sky's port (window)", () => {
  it("sees the sky, the mirror, the light let in and the rim's colours as the engine does", () => {
    const c = cases.window;
    expectEngineConstants([skyWindow], c.constants);
    for (const k of c.pools) {
      const pool = k.pool as skyWindow.Pool;
      const n = pool.index;
      expect(
        differences(k, {
          pool: k.pool,
          figures: skyWindow.figures(pool),
          angles: k.angles,
          looking: k.angles.map((a) => skyWindow.looking(pool, a)),
          elevations: k.angles.map((a) => skyWindow.elevationDeg(n, a)),
          seen: c.elevations.map((e) => skyWindow.seenDeg(n, e)),
          transmitted: c.elevations.map((e) => skyWindow.transmitted(n, e)),
          index_at: c.nm.map((nm) => skyWindow.indexAt(pool, nm)),
          through: c.nm.map((nm) => k.angles.map((a) => skyWindow.through(pool, nm, a))),
          radius_m: skyWindow.radiusM(pool),
          critical_deg: skyWindow.criticalDeg(n),
        }),
      ).toEqual([]);
    }
  });

  it("refuses the sky below the horizon and a line of sight along the surface, as the engine does", () => {
    expect(() => skyWindow.seenDeg(1.333, 91)).toThrow(/0° to 90°/);
    expect(() => skyWindow.transmitted(1.333, -1)).toThrow(/0° to 90°/);
    expect(() => skyWindow.looking(cases.window.pools[0].pool as skyWindow.Pool, 90)).toThrow(/under 90°/);
  });
});

describe("the water bell's port (bell)", () => {
  it("steps every sheet to its end and answers its figures and the thrown water as the engine does", () => {
    const c = cases.bell;
    expectEngineConstants([waterBell], c.constants);
    for (const k of c.bells) {
      const b = k.bell as waterBell.Bell;
      const made = waterBell.sheet(b);
      expect(
        differences(k, {
          bell: k.bell,
          sheet: made,
          figures: waterBell.figures(b, made),
          thrown: c.thrown.map((share) => waterBell.throwZM(b, (share * b.disc_m) / 2)),
          pipe_m: waterBell.pipeRadiusM(b),
        }),
      ).toEqual([]);
    }
  });
});

describe("your birthday in π's port (pi)", () => {
  const c = cases.pi;

  it("keeps the engine's constants: the million, the exhibit's ten million, a date's lengths, the table, the span", () => {
    expectEngineConstants([pi], c.constants);
  });

  it("answers the chance for every length and count, every string's borders and wait, every date's strings", () => {
    expect(
      differences(
        { chances: c.chances, strings: c.strings, dates: c.dates },
        {
          chances: c.lengths.map((k) => c.counts.map((n) => pi.foundChance(n, k))),
          strings: c.strings.map((s) => ({
            string: s.string,
            borders: pi.borders(s.string),
            wait: pi.expectedWait(s.string),
          })),
          dates: c.dates.map((d) => ({ date: d.date, strings: pi.dateStrings(d.date[0], d.date[1], d.date[2]) })),
        },
      ),
    ).toEqual([]);
  });

  it("computes the first decimals as the engine does, the most it computes and any fewer", () => {
    expect(pi.decimals(c.decimals.length)).toBe(c.decimals);
    for (const count of [1, 13, 14, 15, 761, 767, 1000]) expect(pi.decimals(count)).toBe(c.decimals.slice(0, count));
    expect(() => pi.decimals(0)).toThrow(/decimals/);
    expect(() => pi.decimals(c.decimals.length + 1)).toThrow(/decimals/);
    expect(() => pi.foundChance(10, 13)).toThrow(/digits/);
  });
});

describe("the millstone in a circle's port (mill)", () => {
  const c = cases.mill;

  it("keeps the engine's constants: the shapes and their share of m·a², the bounds", () => {
    expectEngineConstants([mill], c.constants);
  });

  it("answers every build's figures as the engine does, turned both ways, still, slow and fast", () => {
    expect(
      differences(
        c.builds,
        c.builds.map((k) => {
          const m = mill.makeMill(k.mill as mill.Mill);
          return {
            mill: m,
            figures: mill.figures(m),
            turned: c.rpms.map((rpm) => mill.figures(mill.makeMill({ ...m, rpm }))),
          };
        }),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const m = c.builds[0].mill as mill.Mill;
    expect(() => mill.makeMill({ ...m, radius_m: 0.04 })).toThrow(/radius/);
    expect(() => mill.makeMill({ ...m, track_m: 6 })).toThrow(/from the shaft/);
    expect(() => mill.makeMill({ ...m, mass_kg: 0 })).toThrow(/weighs/);
    expect(() => mill.makeMill({ ...m, shape: "cone" as mill.Shape })).toThrow(/disc or a ring/);
    expect(() => mill.makeMill({ ...m, rpm: -601 })).toThrow(/either way/);
    expect(() => mill.makeMill({ ...m, rpm: Number.NaN })).toThrow(/either way/);
  });
});

describe("Leonardo's bridge's port (leonardo)", () => {
  const c = cases.leonardo;

  it("keeps the engine's constants: the wood, the overhang, the bounds, wood's friction, the verdicts", () => {
    expectEngineConstants([leonardo], c.constants);
  });

  it("answers every stick's reach, bend and most crossbars as the engine does", () => {
    expect(
      differences(
        c.sticks,
        c.sticks.map((s) => ({
          length_m: s.length_m,
          thickness_m: s.thickness_m,
          reach_m: leonardo.reachM(s.length_m, s.thickness_m),
          kink_rad: leonardo.kinkRad(s.length_m, s.thickness_m),
          most: leonardo.mostCrossbars(s.length_m, s.thickness_m),
        })),
      ),
    ).toEqual([]);
  });

  it("lays out every bridge and solves its forces as the engine does, the walker anywhere, slipping or not", () => {
    expect(
      differences(
        c.bridges,
        c.bridges.map((k) => {
          const b = leonardo.makeBridge(k.bridge as leonardo.Bridge);
          return {
            bridge: b,
            contacts: leonardo.contacts(b.crossbars),
            geometry: leonardo.geometry(b),
            forces: leonardo.forces(b),
          };
        }),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const b = c.bridges[0].bridge as leonardo.Bridge;
    expect(() => leonardo.makeBridge({ ...b, crossbars: 1 })).toThrow(/crossbars/);
    expect(() => leonardo.makeBridge({ ...b, crossbars: 4.5 })).toThrow(/whole number/);
    expect(() => leonardo.makeBridge({ ...b, crossbars: 9 })).toThrow(/half circle/);
    expect(() => leonardo.makeBridge({ ...b, length_m: 4.01 })).toThrow(/long/);
    expect(() => leonardo.makeBridge({ ...b, thickness_m: 0.004 })).toThrow(/thick/);
    expect(() => leonardo.makeBridge({ ...b, length_m: 0.5, thickness_m: 0.06 })).toThrow(/10 times/);
    expect(() => leonardo.makeBridge({ ...b, wood_kg_m3: -1 })).toThrow(/wood/);
    expect(() => leonardo.makeBridge({ ...b, walker_kg: 151 })).toThrow(/walker/);
    expect(() => leonardo.makeBridge({ ...b, walker_at: Number.NaN })).toThrow(/banks/);
    expect(leonardo.neededGrip([1, -0.5], [0, 0])).toBe(Infinity);
    expect(leonardo.verdict(Infinity)).toBe("apart");
  });
});

describe("the trapezoid window's port", () => {
  const c = cases.trapezoid;

  it("keeps the engine's constants: the pane, the panes painted, the path's points", () => {
    expectEngineConstants([trapezoid], c.constants);
  });

  it("answers every window's figures, bars and believed path, its ends, picture and belief at every turn, as the engine does", () => {
    expect(
      differences(
        c.windows,
        c.windows.map((k) => {
          const w = trapezoid.makeTrapezoid(k.window as trapezoid.Trapezoid);
          return {
            window: w,
            figures: trapezoid.figures(w),
            mullions: trapezoid.mullions(w),
            path: trapezoid.believedPathDeg(w),
            turns: c.turns_deg.map((turn) => {
              const rad = turn * TO_RAD;
              return {
                ends: trapezoid.endsM(w, rad),
                picture: trapezoid.picture(w, rad),
                along: c.shares.map((s) => trapezoid.pictureAt(w, rad, s)),
                believed_rad: trapezoid.believedAtRad(w, rad),
              };
            }),
          };
        }),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const w = c.windows[0].window as trapezoid.Trapezoid;
    expect(() => trapezoid.makeTrapezoid({ ...w, width_m: 0.05 })).toThrow(/wide/);
    expect(() => trapezoid.makeTrapezoid({ ...w, tall_m: 4 })).toThrow(/high/);
    expect(() => trapezoid.makeTrapezoid({ ...w, taper: 1.1 })).toThrow(/tenth/);
    expect(() => trapezoid.makeTrapezoid({ ...w, distance_m: 0.3 })).toThrow(/outside the circle/);
    expect(() => trapezoid.makeTrapezoid({ ...w, rpm: 0 })).toThrow(/turns more/);
    expect(() => trapezoid.makeTrapezoid({ ...w, rpm: Number.NaN })).toThrow(/turns more/);
  });
});

describe("the distorted room's port", () => {
  const c = cases.room;

  it("keeps the engine's constants: the pane, the tiles, the windows' size and place", () => {
    expectEngineConstants([room], c.constants);
  });

  it("answers every room's figures, corners, windows, real points with their pictures, and people along the back wall, as the engine does", () => {
    expect(
      differences(
        c.rooms,
        c.rooms.map((k) => {
          const r = room.makeRoom(k.room as room.AmesRoom);
          const half = r.width_m / 2;
          const points = c.across.flatMap((s) =>
            c.up.flatMap((u) =>
              c.deep.map((d): room.Vec => [-half + s * r.width_m, -r.eye_m + u * r.height_m, d * r.depth_m]),
            ),
          );
          return {
            room: r,
            figures: room.figures(r),
            corners: room.corners(r),
            windows: room.windows(r),
            points: points.map((p) => {
              const real = room.realPoint(r, p);
              return { real, picture: p[2] > 0 ? room.picture(real) : null };
            }),
            people: c.across.map((s) =>
              c.heights_m.map((h) => room.seen(r, { along_m: -half + s * r.width_m, height_m: h })),
            ),
          };
        }),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const r = c.rooms[0].room as room.AmesRoom;
    expect(() => room.makeRoom({ ...r, width_m: 1.5 })).toThrow(/wide/);
    expect(() => room.makeRoom({ ...r, depth_m: 1 })).toThrow(/back wall/);
    expect(() => room.makeRoom({ ...r, height_m: 6 })).toThrow(/high/);
    expect(() => room.makeRoom({ ...r, eye_m: 0 })).toThrow(/peephole/);
    expect(() => room.makeRoom({ ...r, ratio: 4.5 })).toThrow(/far corner/);
    expect(() => room.makeRoom({ ...r, ratio: Number.NaN })).toThrow(/far corner/);
    expect(() => room.seen(r, { along_m: 2.1, height_m: 1.8 })).toThrow(/outside the room/);
    expect(() => room.seen({ ...r, ratio: 4 }, { along_m: 2, height_m: 2 })).toThrow(/ceiling/);
    expect(() => room.seen(r, { along_m: 0, height_m: 0 })).toThrow(/height/);
    expect(() => room.picture([0, 0, 0])).toThrow(/in front of the eye/);
  });
});

describe("the organ pipes' port (pipes)", () => {
  const c = cases.pipes;

  it("keeps the engine's constants: the air, the end corrections, the mouth, the jet's window, the bounds", () => {
    expectEngineConstants([pipes], c.constants, ["START_PA"]);
  });

  it("answers every pipe's resonances, windows, waves on the cut-up, figures and standing waves as the engine does", () => {
    expect(
      differences(
        c.pipes,
        c.pipes.map((k) => {
          const p = pipes.makePipe(k.pipe as pipes.Pipe);
          return {
            pipe: p,
            figures: c.pressures.map((pa) => pipes.figures(p, pa)),
            modes: Array.from({ length: pipes.MODES }, (_, i) => ({
              hz: pipes.modeHz(p, i + 1),
              partial: pipes.partial(p, i + 1),
              window_pa: pipes.windowPa(p, i + 1),
              waves: c.pressures.map((pa) => pipes.waves(p, i + 1, pa)),
            })),
            x: k.x,
            pressure: [1, 2, 3].map((n) => k.x.map((x) => pipes.pressureShare(p, n, x))),
            motion: [1, 2, 3].map((n) => k.x.map((x) => pipes.motionShare(p, n, x))),
          };
        }),
      ),
    ).toEqual([]);
  });

  it("answers the air, the jet, the notes and the intervals as the engine does", () => {
    expect(
      differences(
        { sound_m_s: c.sound_m_s, density_kg_m3: c.density_kg_m3, jet_m_s: c.jet_m_s, notes: c.notes, cents: c.cents },
        {
          sound_m_s: c.air_c.map((t) => pipes.soundMS(t)),
          density_kg_m3: c.air_c.map((t) => pipes.densityKgM3(t)),
          jet_m_s: c.pressures.map((pa) => pipes.jetMS(pa, 20.0)),
          notes: c.hz.map((hz) => pipes.note(hz)),
          cents: c.pairs.map(([lo, hi]) => pipes.cents(lo, hi)),
        },
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const p = c.pipes[0].pipe as pipes.Pipe;
    expect(() => pipes.makePipe({ ...p, length_m: 0.05 })).toThrow(/long/);
    expect(() => pipes.makePipe({ ...p, diameter_m: 0.09 })).toThrow(/across/);
    expect(() => pipes.makePipe({ ...p, length_m: 0.2 })).toThrow(/four times/);
    expect(() => pipes.makePipe({ ...p, cut_up: 0.5 })).toThrow(/cut-up/);
    expect(() => pipes.makePipe({ ...p, air_c: 50 })).toThrow(/air is/);
    expect(() => pipes.makePipe({ ...p, length_m: Number.NaN })).toThrow(/long/);
    expect(() => pipes.jetMS(0, 20)).toThrow(/more than nothing/);
    expect(() => pipes.speaking(p, 3001)).toThrow(/more than nothing/);
    expect(() => pipes.modeHz(p, 0)).toThrow(/counted 1 to 8/);
    expect(() => pipes.partial(p, 1.5)).toThrow(/counted 1 to 8/);
    expect(() => pipes.pressureShare(p, 1, -0.2)).toThrow(/place in the sound/);
    expect(() => pipes.soundMS(-300)).toThrow(/absolute zero/);
    expect(() => pipes.densityKgM3(-273.15)).toThrow(/absolute zero/);
    expect(() => pipes.note(0)).toThrow(/above nothing/);
    expect(() => pipes.cents(0, 440)).toThrow(/above nothing/);
  });
});

describe("the moon walk's port (moon)", () => {
  const c = cases.moon;

  it("keeps the engine's constants: the worlds, the fit and the limit, the step, the run", () => {
    // The suited astronauts' change and the usual pace are the prose's, not the drawing's.
    expectEngineConstants([moon, shared], c.constants, ["SUITED_FROUDE", "USUAL_PACE_M_S"]);
  });

  it("answers every walker's figures, stride and arc, the change and the limit over gravity, and every flight, as the engine does", () => {
    expect(
      differences(
        { walkers: c.walkers, change: c.change, flights: c.flights },
        {
          walkers: c.walkers.map((k) => {
            const w = moon.makeWalker(k.walker as moon.Walker);
            return {
              walker: w,
              figures: moon.figures(w),
              stride: moon.stride(w),
              arc: c.angles_deg.map((a) => ({
                hip: moon.hipSpeedMS(w, a * TO_RAD),
                // `g·cos θ − v(θ)²/L`, the engine's leg push, from the port's hip speed.
                push: w.gravity_m_s2 * Math.cos(a * TO_RAD) - moon.hipSpeedMS(w, a * TO_RAD) ** 2 / w.leg_m,
                energies: moon.energiesJKg(w, a * TO_RAD),
              })),
            };
          }),
          change: c.gravities.map((g) =>
            c.legs.map((leg) => [moon.changeFroude(g), moon.changeSpeedMS(g, leg), moon.limitSpeedMS(g, leg)]),
          ),
          flights: c.pushes.map((p) => c.gravities.map((g) => moon.flight(p, g))),
        },
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const w = c.walkers[0].walker as moon.Walker;
    expect(() => moon.makeWalker({ ...w, gravity_m_s2: 0.9 })).toThrow(/gravity/);
    expect(() => moon.makeWalker({ ...w, gravity_m_s2: 26 })).toThrow(/gravity/);
    expect(() => moon.makeWalker({ ...w, leg_m: 0.2 })).toThrow(/leg/);
    expect(() => moon.makeWalker({ ...w, speed_m_s: 0 })).toThrow(/goes/);
    expect(() => moon.makeWalker({ ...w, speed_m_s: Number.NaN })).toThrow(/goes/);
    expect(() => moon.makeWalker({ ...w, jump_m_s: 3.5 })).toThrow(/jump/);
  });
});

describe("sinking with closed eyes' port (sinking)", () => {
  const c = cases.sinking;

  it("keeps the engine's constants: the threshold, the time constant, the line, the bounds", () => {
    expectEngineConstants([sinking, shared], c.constants);
  });

  it("answers every platform's phases, figures, states and felt directions as the engine does", () => {
    expect(
      differences(
        { platforms: c.platforms, directions: c.directions },
        {
          platforms: c.platforms.map((k) => {
            const p = sinking.makePlatform(k.platform as sinking.Platform);
            const stop = sinking.figures(p).stop_s;
            const states = c.shares.map((share) => sinking.state(p, share * stop));
            return {
              platform: p,
              phases: sinking.phases(p).slice(0, 3),
              figures: sinking.figures(p),
              states,
              felt: states.map((s) => sinking.feltDirection(p, s)),
            };
          }),
          directions: c.directions.map(([v]) => [v, sinking.direction(v as number), sinking.direction(v as number, 0)]),
        },
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const p = c.platforms[0].platform as sinking.Platform;
    expect(() => sinking.makePlatform({ ...p, drop_m: 0.05 })).toThrow(/sinks/);
    expect(() => sinking.makePlatform({ ...p, drop_m: Number.NaN })).toThrow(/sinks/);
    expect(() => sinking.makePlatform({ ...p, accel_m_s2: 0 })).toThrow(/brakes/);
    expect(() => sinking.makePlatform({ ...p, top_m_s: 1.5 })).toThrow(/top speed/);
    expect(() => sinking.state(p, -1)).toThrow(/naught/);
  });
});

describe("the heat picture's port (thermal)", () => {
  const c = cases.thermal;
  /** The engine's cups: the page has them from the defaults it fetches. */
  const cups = c.cups as Record<thermal.CupName, { emissivity: number }>;

  /** The engine's `figures` of a scene, made of what the page calls for one
   *  cup, the hand and the water's surface at a time. */
  function figuresOf(s: thermal.Scene) {
    const hand = thermal.kelvin(s.hand_c);
    return {
      cups: thermal.CUP_NAMES.map((name) => {
        const e = cups[name].emissivity;
        return {
          emissivity: e,
          true_c: s.water_c,
          apparent_c: thermal.apparentC(s, e, s.water_c),
          mirror_c: thermal.apparentC(s, e, s.water_c, "hand"),
        };
      }),
      surface_seen_c: thermal.apparentC(s, s.water, s.water_c),
      hand_seen_c: thermal.apparentC(s, s.skin, s.hand_c),
      water_peak_m: thermal.peakM(thermal.kelvin(s.water_c)),
      hand_peak_m: thermal.peakM(hand),
      room_peak_m: thermal.peakM(thermal.kelvin(s.room_c)),
      hand_share: thermal.bandShare(hand, s.band),
      hand_exitance_w_m2: thermal.exitanceWM2(hand, s.skin),
    };
  }

  it("keeps the engine's constants and the order of its cups", () => {
    // The emissivities come with the defaults the page fetches, the cups' and
    // the skin's and the water's in the scene.
    expectEngineConstants([thermal], c.constants, ["PAINT", "STEEL_POLISHED", "GLASS", "WATER", "SKIN"]);
    expect(Object.keys(c.cups)).toEqual(thermal.CUP_NAMES);
    expect(Object.values(c.cups).map((cup) => cup.emissivity)).toEqual([
      c.constants.PAINT,
      c.constants.STEEL_POLISHED,
      c.constants.PAINT,
      c.constants.GLASS,
    ]);
  });

  it("answers Planck's curve, the share below each wavelength, the peak and the light sent out as the engine does", () => {
    const band: thermal.Band = { low_m: 8e-6, high_m: 14e-6 };
    expect(
      differences(
        { spectral: c.spectral, below: c.below, peak_m: c.peak_m, exitance: c.exitance, apparent_k: c.apparent_k },
        {
          spectral: c.temperatures_k.map((tK) => c.wavelengths_m.map((w) => thermal.spectralRadiance(w, tK))),
          below: c.temperatures_k.map((tK) =>
            c.wavelengths_m.map((w) => (w * tK <= 0.06 ? thermal.belowShare(w, tK) : null)),
          ),
          peak_m: c.temperatures_k.map((tK) => thermal.peakM(tK)),
          exitance: c.temperatures_k.map((tK) => [1.0, 0.98].map((e) => thermal.exitanceWM2(tK, e))),
          apparent_k: [100.0, 150.0, 307.15, 999.0, 1000.0].map((tK) =>
            thermal.apparentK(thermal.bandRadiance(tK, band), band),
          ),
        },
      ),
    ).toEqual([]);
  });

  it("sees every surface of every scene, mirroring the room and the hand, as the engine does", () => {
    for (const k of c.scenes) {
      const s = k.scene as thermal.Scene;
      const temps = [s.water_c, s.room_c, s.hand_c];
      expect(
        differences(k, {
          scene: k.scene,
          figures: figuresOf(s),
          room_radiance: thermal.roomRadiance(s),
          hand_radiance: thermal.handRadiance(s),
          band_share: temps.map((t) => thermal.bandShare(thermal.kelvin(t), s.band)),
          band_radiance: temps.map((t) => thermal.bandRadiance(thermal.kelvin(t), s.band)),
          surfaces: c.emissivities.map((e) =>
            Object.fromEntries(
              (["room", "hand"] as const).map((m) => [
                m,
                { seen: thermal.seenRadiance(s, e, s.water_c, m), apparent_c: thermal.apparentC(s, e, s.water_c, m) },
              ]),
            ),
          ),
        }),
      ).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const s = c.scenes[0].scene as thermal.Scene;
    expect(() => thermal.spectralRadiance(0, 300)).toThrow(/above naught/);
    expect(() => thermal.belowShare(1e-3, 300)).toThrow(/long waves/);
    expect(() => thermal.peakM(0)).toThrow(/above naught/);
    expect(() => thermal.exitanceWM2(300, 1.2)).toThrow(/emissivity/);
    expect(() => thermal.apparentK(1e9, s.band)).toThrow(/1000 K/);
    expect(() => thermal.seenRadiance(s, -0.1, 60)).toThrow(/emissivity/);
  });
});

describe("the inverted pendulum's port (cartpole)", () => {
  const c = cases.cartpole;
  const chainOf = (links: number): cartpole.Chain => ({ links, length_m: 0.2, weight_kg: 0.1 });
  const pathOf = (links: number) => c.paths.find((p) => p.links === links)?.path as cartpoleSwing.SwingPath | undefined;
  /** A run as the engine writes it: each link's angles a curve, the modes where they change. */
  const asWritten = (run: cartpoleRun.CartPoleRun) => ({
    t: run.t,
    x_m: run.x_m,
    accel: run.accel,
    angles_deg: run.angles_deg[0].map((_, k) => run.angles_deg.map((a) => a[k])),
    modes: run.modes.flatMap((m, i) => (i === 0 || m !== run.modes[i - 1] ? [[i, m]] : [])),
    failed: run.failed,
  });

  it("keeps the engine's constants", () => {
    expectEngineConstants([cartpole, cartpoleRun, cartpoleSwing], c.constants);
  });

  it("builds every chain's plant, its push, its stop and its poles as the engine does", () => {
    for (const k of c.chains) {
      const chain = chainOf(k.links);
      const states = k.states as number[][];
      const n = k.links;
      const port = {
        accelerations: states.flatMap((y) =>
          [
            [0, [0, 0]],
            [7.5, [0.3, -0.2]],
          ].map(([a, f]) =>
            cartpole.accelerations(chain, y.slice(1, n + 1), y.slice(n + 2), a as number, f as [number, number]),
          ),
        ),
        energy: states.map((y) => cartpole.energy(chain, y)),
        top: states.map((y) => cartpole.topWeight(chain, y)),
        pushed: states.map((y) => cartpole.pushed(chain, y, cartpoleRun.NUDGE_N_S)),
        stopped: states.map((y) => cartpole.stopped(chain, y)),
        upright: (([m0, g0, b0]) => ({ m0, g0, b0 }))(cartpole.uprightMatrices(chain)),
        continuous: cartpole.continuous(chain),
      };
      // The engine's answers but the inputs the port was given.
      const engine = Object.fromEntries(
        Object.entries(k).filter(([key]) => !["links", "states", "designs"].includes(key)),
      );
      expect(differences(engine, port), `${n} links`).toEqual([]);
    }
  });

  it("designs every controller, its gain planned for the latency and its verdict, as the engine does", () => {
    for (const k of c.chains) {
      const chain = chainOf(k.links);
      for (const d of k.designs) {
        const ctrl = { rate_hz: d.rate_hz, latency_s: d.latency_s };
        const dz = cartpole.design(chain, ctrl);
        const [q, r] = cartpole.weights(chain);
        const port = {
          rate_hz: d.rate_hz,
          latency_s: d.latency_s,
          delay: dz.delay,
          phi: dz.phi,
          gamma: dz.gamma,
          p: cartpole.dare(dz.phi, dz.gamma, q, r),
          gain: dz.gain,
          planned: dz.planned,
          largest: cartpole.largestEigenvalue(dz),
          holds: cartpoleRun.holds(chain, ctrl),
        };
        expect(differences(d, port), `${k.links} links at ${d.rate_hz} Hz, ${d.latency_s} s`).toEqual([]);
      }
    }
  });

  it("swings one link by its energy and follows the stored paths as the engine does", () => {
    const one = chainOf(1);
    const lawStates = [...(c.chains[0].states as number[][]), [0, Math.PI, 0, 0]];
    const laws = lawStates.map((y) => cartpoleSwing.energyLaw(one, y));
    expect(differences(c.energy_law, laws)).toEqual([]);
    for (const p of c.paths) {
      const chain = chainOf(p.links);
      const path = p.path as cartpoleSwing.SwingPath;
      const track = cartpoleSwing.tracking(chain, path, { rate_hz: 50, latency_s: 0.02 });
      // Each component a curve of its own, as the engine writes it.
      const curves = (rows: number[][]) => rows[0].map((_, i) => rows.map((row) => row[i]));
      const port = {
        links: p.links,
        path,
        times: p.times,
        accel: p.times.map((t) => cartpoleSwing.pathAccel(path, t)),
        cart: p.times.map((t) => cartpoleSwing.pathCart(path, t)),
        states: curves(cartpoleSwing.pathStates(chain, path, 0.05)),
        tracking: { inputs: track.inputs, gains: curves(track.gains), gammas: curves(track.gammas) },
      };
      expect(differences(p, port), `${p.links} links`).toEqual([]);
    }
  });

  it("runs every mode, every fall and every swing-up as the engine does", () => {
    for (const r of c.runs) {
      const ctrl = { rate_hz: r.rate_hz, latency_s: r.latency_s };
      const start = r.start as "upright" | "hanging" | "swing";
      const port = cartpoleRun.run(chainOf(r.links), ctrl, start, r.duration_s, pathOf(r.links) ?? null);
      expect(differences(r.run, asWritten(port)), `${r.links} links, ${r.start}`).toEqual([]);
      // To the bit: the sine, the sums and the order of every step are the engine's.
      expect(worst(r.run, asWritten(port)), `${r.links} links, ${r.start}`).toBe(0);
    }
  });

  it("finds the least rate and the most latency as the engine does", () => {
    expect(differences(c.least_rate_two, cartpoleRun.leastRateHz(chainOf(2)))).toEqual([]);
    expect(differences(c.most_latency_three, cartpoleRun.mostLatencyS(chainOf(3), 100))).toEqual([]);
  });
});

describe("the bicycle that steers itself's port (bicycle)", () => {
  const c = cases.bicycle;
  const bikeNamed = (name: string) => c.bicycles.find((k) => k.name === name)!.bicycle as bicycle.Bicycle;

  it("keeps the engine's constants", () => {
    // The start's speed comes with the defaults the page fetches, the
    // benchmark's gravity with its bicycle.
    expectEngineConstants([bicycle], c.constants, ["START_SPEED_M_S", "BENCHMARK_G"]);
  });

  it("builds every bicycle's matrices, quartic, roots, motions, band and figures as the engine does", () => {
    for (const k of c.bicycles) {
      const b = k.bicycle as bicycle.Bicycle;
      expect(bicycle.refusal(b), k.name).toBeNull();
      const port = {
        name: k.name,
        bicycle: b,
        matrices: bicycle.matrices(b),
        spin: bicycle.spinCoefficients(b),
        characteristic: c.speeds.map((v) => bicycle.characteristic(b, v)),
        eigenvalues: c.speeds.map((v) => bicycle.eigenvalues(b, v)),
        modes: c.speeds.map((v) => bicycle.modes(b, v)),
        stable: c.speeds.map((v) => bicycle.stable(b, v)),
        band: bicycle.stableBand(b),
        figures: [1.0, 5.0, 7.5].map((v) => bicycle.figures(b, v)),
      };
      expect(differences(k, port), k.name).toEqual([]);
    }
    expect(differences(bikeNamed("no spin"), bicycle.withoutSpin(bikeNamed("benchmark")))).toEqual([]);
  });

  it("finds the roots of other polynomials, a double root among them, as the engine does", () => {
    for (const p of c.polynomials) expect(differences(p.roots, bicycle.polynomialRoots(p.coeffs))).toEqual([]);
  });

  it("pushes, steps and stops every run as the engine does", () => {
    for (const r of c.runs) {
      const port = bicycle.run(bikeNamed(r.bike), r.speed_m_s, r.duration_s, r.push_rad_s);
      expect(differences(r.run, port), `${r.bike} at ${r.speed_m_s} m/s`).toEqual([]);
    }
  });

  it("lands, stepping a frame's worth at a time as the page does, on every sample of the engine's run", () => {
    const every = numerics.sampleEvery(numerics.STEP_S);
    for (const r of c.runs) {
      const b = bikeNamed(r.bike);
      const f = bicycle.rhs(b, r.speed_m_s);
      let y = bicycle.pushed(r.push_rad_s);
      const lean = [y[0] * TO_DEG];
      // Until the run's end, or past it once fallen: the page stops at the fall.
      for (let n = 0; n < roundHalfEven(r.duration_s / numerics.STEP_S) && !bicycle.fallen(y); n += every) {
        y = bicycle.advance(f, y, every);
        if (!bicycle.fallen(y)) lean.push(y[0] * TO_DEG);
      }
      const samples = r.run.lean_deg as { length: number; at: number[]; values: number[] };
      const sampled = r.run.fallen_s === null ? lean : [...lean, y[0] * TO_DEG];
      expect(differences(samples, sampled), r.bike).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const b = bikeNamed("benchmark");
    expect(bicycle.refusal({ ...b, trail_m: 0.6 })).not.toBeNull();
    expect(bicycle.refusal({ ...b, rear: { ...b.rear, axle_kg_m2: 0.2 } })).not.toBeNull();
    expect(bicycle.refusal({ ...b, front: { ...b.front, radius_m: 0 } })).not.toBeNull();
    expect(bicycle.refusal({ ...b, fork: { ...b.fork, z_m: 0.1 } })).not.toBeNull();
    expect(bicycle.refusal({ ...b, steer_tilt_rad: Math.PI / 2 })).not.toBeNull();
    expect(() => bicycle.run(b, 11, 1)).toThrow(RangeError);
    expect(() => bicycle.polynomialRoots([0, 1, 2])).toThrow(RangeError);
  });
});

describe("the three doors' port (doors)", () => {
  const c = cases.doors;

  it("keeps the engine's constants", () => {
    // The exhibit's first setting and seed come with the defaults the page fetches.
    expectEngineConstants([doors], c.constants, [
      "EXHIBIT_DOORS",
      "EXHIBIT_OPENED",
      "EXHIBIT_HOST",
      "EXHIBIT_SEED",
      "HOSTS",
    ]);
  });

  it("counts every game of every door count and host in the engine's whole numbers", () => {
    for (const k of c.counts) {
      const host = k.host as doors.Host;
      expect(doors.count(k.doors, k.opened, host)).toEqual(k.count);
      expect(differences(k.chances, doors.chances(k.doors, k.opened, host))).toEqual([]);
    }
    for (const e of c.errors) expect(differences(e.error, doors.standardError(e.p, e.games))).toEqual([]);
  });

  it("deals every game from its seed as the engine does, the reader's pick or the drawn one", () => {
    for (const g of c.games) {
      const pick = g.pick ?? undefined;
      expect(doors.game(g.doors, g.opened, g.host as doors.Host, g.seed, g.index, pick)).toEqual(g.game);
    }
  });

  it("plays every run's games and scores them both ways as the engine does", () => {
    for (const r of c.runs) {
      expect(differences(r.run, doors.play(r.doors, r.opened, r.host as doors.Host, r.games, r.seed))).toEqual([]);
    }
  });
});

describe("the sticker album's port (album)", () => {
  const c = cases.album;

  it("keeps the engine's constants", () => {
    // The exhibit's album, packet, group, price and seed come with the defaults the page fetches.
    expectEngineConstants([album], c.constants, [
      "EXHIBIT_STICKERS",
      "EXHIBIT_PACKET",
      "EXHIBIT_COLLECTORS",
      "EXHIBIT_PRICE_CHF",
      "EXHIBIT_SEED",
    ]);
  });

  it("works the chain alone as the engine does: the mean and spread, and the chance to be short", () => {
    for (const s of c.spreads) {
      expect(differences(s.spread, album.spread(s.stickers, s.packet, s.target, s.start))).toEqual([]);
    }
    for (const t of c.tails) expect(differences(t.beyond, album.beyond(t.stickers, t.packet, t.packets))).toEqual([]);
  });

  it("gives every group's packets each and the share filled as the engine does", () => {
    for (const e of c.each) expect(differences(e.rounds, album.each(e.stickers, e.packet))).toEqual([]);
    for (const s of c.shares) {
      expect(differences(s.share, album.share(s.stickers, s.packet, s.collectors, s.rounds))).toEqual([]);
    }
  });

  it("deals every packet and every collection from its seed as the engine does", () => {
    for (const p of c.packets) expect(album.contents(p.stickers, p.packet, p.seed, p.index)).toEqual(p.contents);
    for (const k of c.collections) {
      const run = album.collect(k.stickers, k.packet, k.collectors, k.seed, k.rounds);
      expect(differences(k.collection, run)).toEqual([]);
    }
  });
});

describe("how many in the jar's port (guess)", () => {
  const c = cases.guess;
  // A chance is a difference of two Φ near one where the median rarely lands:
  // held to the engine's absolutely, as the page shows it in per cent.
  const near = (a: number, b: number) => Math.abs(a - b) <= 1e-12;

  it("keeps the engine's constants", () => {
    // The exhibit's jar and seed come with the defaults the page fetches; the
    // bounds and Galton's other figures are the server's and the words'.
    expectEngineConstants(
      [guess],
      c.constants,
      [
        ["EXHIBIT_JAR", "EXHIBIT_SEED", "FEWEST", "MOST", "MOST_DRAWN"],
        ["GALTON_GUESSES", "GALTON_MEAN_LB", "ARCHIVE_MEDIAN_LB", "ARCHIVE_OX_LB"],
      ].flat(),
    );
  });

  it("expects of every jar's crowd what the engine expects: the fit, the scatter, the band and the chance", () => {
    for (const j of c.jars) {
      expect(differences(j.crowd, guess.crowd(j.count))).toEqual([]);
      c.sizes.forEach((n, i) => {
        expect(differences(j.scatter[i], guess.scatter(j.count, n))).toEqual([]);
        expect(differences(j.band[i], guess.band(j.count, n))).toEqual([]);
        c.shares.forEach((share, k) => expect(near(j.within[i][k], guess.within(j.count, n, share))).toBe(true));
      });
    }
    for (const p of c.phi) expect(near(p.phi, guess.normalCdf(p.x))).toBe(true);
    for (const e of c.errors) expect(differences(e.error, guess.error(e.estimate, e.truth))).toEqual([]);
    for (const m of c.middles) expect(differences(m.middles, guess.middles(m.values))).toEqual([]);
  });

  it("draws every crowd from its seed as the engine does, guess for guess, and takes the same middles", () => {
    for (const r of c.runs) {
      const gs = guess.guesses(r.count, r.n, r.seed);
      expect(differences(r.guesses, gs)).toEqual([]);
      r.prefixes.forEach((k, i) => expect(differences(r.middles[i], guess.middles(gs.slice(0, k)))).toEqual([]));
      const estimates = [r.count, gs[0], 2 * r.count];
      expect(estimates.map((e) => guess.beaten(gs, e, r.count))).toEqual(r.beaten);
    }
  });

  it("takes the medians of many crowds, one stretch of the stream after another, as the engine does", () => {
    for (const k of c.crowds) {
      expect(differences(k.medians, guess.crowds(k.count, k.size, k.number, k.seed))).toEqual([]);
    }
  });
});

describe("the breakfast egg's port (egg)", () => {
  const c = cases.egg;
  const times = (cook: egg.Cooking) => ({
    reach_s: egg.WISHES.map(([, x, target]) => egg.reachS(cook, x, target)),
    formula_s: egg.WISHES.map(([, x, target]) => egg.formulaS(cook, x, target)),
  });

  it("keeps the engine's constants, its wishes, sizes and places", () => {
    expectEngineConstants([egg], c.constants);
  });

  it("answers the series, the air, the water, the ball and its time scale as the engine does", () => {
    expect(
      differences(
        {
          excess: c.excess,
          pressure_pa: c.pressure_pa,
          boiling_c: c.boiling_c,
          radius_m: c.radius_m,
          time_constant_s: c.time_constant_s,
        },
        {
          excess: c.fouriers.map((fo) => c.shares.map((x) => egg.excessShare(x, fo))),
          pressure_pa: c.heights_m.map((h) => egg.pressurePa(h)),
          boiling_c: c.heights_m.map((h) => egg.boilingC(h)),
          radius_m: c.masses_g.map((m) => egg.radiusM(m)),
          time_constant_s: c.masses_g.map((m) => egg.timeConstantS(m)),
        },
      ),
    ).toEqual([]);
  });

  it("cooks every egg, reads it everywhere at every time and times every wish as the engine does", () => {
    const williams = c.williams.cooking as egg.Cooking;
    expect(differences(c.williams, { cooking: williams, ...times(williams) })).toEqual([]);
    for (const k of c.eggs) {
      const e = k.egg as egg.Egg;
      const cook = egg.cooking(e);
      expect(
        differences(k, {
          egg: e,
          cooking: cook,
          figures: egg.figures(e),
          temperature_c: c.times_s.map((t) => c.shares.map((x) => egg.temperatureC(cook, x, t))),
          ...times(cook),
        }),
      ).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const cook = egg.cooking(c.eggs[0].egg as egg.Egg);
    expect(() => egg.pressurePa(-1)).toThrow(/sea level/);
    expect(() => egg.radiusM(0)).toThrow(/mass/);
    expect(() => egg.fourier(58, -1)).toThrow(/naught/);
    expect(() => egg.excessShare(1.5, 0.1)).toThrow(/centre/);
    expect(() => egg.excessShare(0.5, -0.1)).toThrow(/naught/);
    expect(() => egg.excessShare(0.5, 1e-8)).toThrow(/long enough/);
    expect(() => egg.reachS(cook, 0, 100)).toThrow(/cooler than the water/);
    expect(() => egg.wishS(c.eggs[0].egg as egg.Egg, "runny" as egg.Wish)).toThrow(/soft, medium or hard/);
  });
});

describe("the blind spot's port (blindspot)", () => {
  const c = cases.blindspot;

  it("keeps the engine's constants: the spot, the bank card, CSS's inch, the eyes", () => {
    expectEngineConstants([blindspot], c.constants);
  });

  it("places the spot, guesses the card and measures the screen as the engine does", () => {
    expect(
      differences(
        {
          chord_half_deg: c.chord_half_deg,
          spot_edges_deg: c.spot_edges_deg,
          guessed_card_px: c.guessed_card_px,
          spot_on_screen_mm: c.spot_on_screen_mm,
          mm_per_px: c.mm_per_px,
          card_short_px: c.card_short_px,
        },
        {
          chord_half_deg: blindspot.chordHalfDeg(),
          spot_edges_deg: blindspot.spotEdgesDeg(),
          guessed_card_px: blindspot.guessedCardPx(),
          spot_on_screen_mm: c.distances_mm.map((d) => blindspot.spotOnScreenMm(d)),
          mm_per_px: c.card_px.map((px) => blindspot.mmPerPx(px)),
          card_short_px: c.card_px.map((px) => blindspot.cardShortPx(px)),
        },
      ),
    ).toEqual([]);
  });

  it("answers every card's figures, range and verdicts from every distance as the engine does", () => {
    expect(
      differences(
        c.cards,
        c.cards.map((k) => {
          const b = blindspot.makeBlindSpot(k.card as blindspot.BlindSpot);
          return {
            card: b,
            figures: blindspot.figures(b),
            range_mm: blindspot.rangeMm(b),
            largest_dot_mm: blindspot.largestDotMm(b.separation_mm),
            vanish_mm: blindspot.vanishDistanceMm(b.separation_mm),
            side: blindspot.side(b.eye),
            covered: c.distances_mm.map((d) => blindspot.covered(b, d)),
            span_deg: c.distances_mm.map((d) => blindspot.dotSpanDeg(b, d)),
            angle_deg: c.distances_mm.map((d) => blindspot.angleDeg(b.separation_mm, d)),
          };
        }),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const b = c.cards[0].card as blindspot.BlindSpot;
    expect(() => blindspot.makeBlindSpot({ ...b, separation_mm: 9.9 })).toThrow(/10 to 300 mm/);
    expect(() => blindspot.makeBlindSpot({ ...b, dot_mm: 60.1 })).toThrow(/0 to 60 mm/);
    expect(() => blindspot.makeBlindSpot({ ...b, separation_mm: 20, dot_mm: 20 })).toThrow(/clear of the cross/);
    expect(() => blindspot.makeBlindSpot({ ...b, eye: "both" as blindspot.Eye })).toThrow(/right or the left/);
    expect(() => blindspot.angleDeg(10, 0)).toThrow(/before the screen/);
    expect(() => blindspot.mmPerPx(0)).toThrow(/more than no pixels/);
  });
});

describe("when the ice holds' port (ice)", () => {
  const c = cases.ice;

  it("keeps the engine's constants: the ice, the snow, the wind, the rule and the SLRG's band", () => {
    // The page's wind comes with the defaults, and no control reaches the
    // engine's deepest snow.
    expectEngineConstants([ice], c.constants, ["WIND_W_M2_K", "SNOW_MAX_M"]);
  });

  it("sums Neumann's series, finds λ, and answers the review's ice, the snow and the rule as the engine does", () => {
    const review = c.review.ice as ice.Ice;
    expect(
      differences(
        { series: c.series, lambda: c.lambda, review: c.review, snow: c.snow, rule: c.rule },
        {
          series: c.lambdas.map((lam) => ice.neumannSeries(lam)),
          lambda: c.stefans.map((st) => ice.neumannLambda(st)),
          review: { ice: review, coefficient: ice.stefanCoefficient(review) },
          snow: c.snow.map((s) => ({ density: s.density, k: ice.snowConductivity(s.density) })),
          rule: [0, ice.SNOW_M].map((s) => ice.ruleCoefficient(s)),
        },
      ),
    ).toEqual([]);
  });

  it("grows every lake's ice by each law at every time, and reads its top, as the engine does", () => {
    for (const k of c.lakes) {
      const lake = k.lake as ice.Lake;
      const times = c.times_d.map((d) => d * ice.DAY_S);
      expect(
        differences(k, {
          lake,
          figures: ice.figures(lake),
          resistance: ice.resistance(lake),
          thickness_m: times.map((t) => ice.thicknessM(lake, t)),
          stefan_m: times.map((t) => ice.stefanM(lake.air_c, t)),
          neumann_m: times.map((t) => ice.neumannM(lake.air_c, t)),
          rule_m: times.map((t) => ice.ruleM(lake, t)),
          top_c: c.thicknesses_m.map((h) => ice.topC(lake, h)),
        }),
      ).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const lake = c.lakes[0].lake as ice.Lake;
    expect(() => ice.degreesS(0, 1)).toThrow(/colder/);
    expect(() => ice.degreesS(-10, -1)).toThrow(/naught/);
    expect(() => ice.neumannSeries(-0.1)).toThrow(/naught or more/);
    expect(() => ice.neumannLambda(0)).toThrow(/above naught/);
    expect(() => ice.neumannM(-10, -1)).toThrow(/naught/);
    expect(() => ice.snowConductivity(0)).toThrow(/lighter than ice/);
    expect(() => ice.topC(lake, -0.01)).toThrow(/thickness/);
  });
});

describe("the dancing hose's port (hose)", () => {
  const c = cases.hose;
  const hoseNamed = (name: string) => c.hoses.find((k) => k.name === name)!.hose as hose.Hose;
  const page = hoseNamed("page");
  const [beta, gamma] = [hose.massRatio(page), hose.gravityParameter(page)];

  /** The engine's `figures`, put together from the pieces the page uses (its
   *  crossing, the motion that grows there, the verdict and the push). */
  const figuresAsThePage = (h: hose.Hose, flow: number) => {
    const [b, g, u] = [hose.massRatio(h), hose.gravityParameter(h), hose.flowU(h, flow)];
    const uCr = hose.criticalSpeed(b, g);
    const z = hose.eigenvalues(b, g, u);
    const omega = hose.timeScalePerS(h);
    return {
      beta: b,
      gamma: g,
      u,
      u_cr: uCr,
      critical_flow_l_min: uCr === null ? null : hose.flowLMinOf(h, uCr),
      flutter_hz: uCr === null ? null : (hose.flutterRate(b, g, uCr) * omega) / (2 * Math.PI),
      verdict: hose.verdict(u, z),
      rate_per_s: hose.growth(z) * omega,
      thrust_n: hose.thrustN(h, flow),
    };
  };

  /** The engine's `run`, stepped as the page steps its hose: nudged at rest,
   *  `advance` a stretch at a time, the end and the slope sampled. */
  const runAsThePage = (h: hose.Hose, flow: number, durationS: number, every = 20) => {
    const f = hose.rhs(hose.massRatio(h), hose.gravityParameter(h), hose.flowU(h, flow));
    const omega = hose.timeScalePerS(h);
    let y = hose.nudged(h, hose.atRest());
    const steps = Math.ceil((durationS * omega) / hose.STEP_TAU);
    const out = { t: [0.0], end_m: [hose.deflection(y, 1.0)[0] * h.length_m], slope_rms: [hose.slopeRms(y)] };
    for (let done = 0; done < steps;) {
      const k = Math.min(every, steps - done);
      y = hose.advance(f, y, k);
      done += k;
      out.t.push((done * hose.STEP_TAU) / omega);
      out.end_m.push(hose.deflection(y, 1.0)[0] * h.length_m);
      out.slope_rms.push(hose.slopeRms(y));
    }
    return out;
  };

  it("keeps the engine's constants", () => {
    // The flow the page starts at comes with the defaults.
    expectEngineConstants([hose], c.constants, ["START_FLOW_L_MIN"]);
  });

  it("finds the beam's roots, its modes, the rule's nodes and the projections as the engine does", () => {
    const rs = Array.from({ length: hose.MODES }, (_, k) => k + 1);
    expect(differences(c.roots, rs.map(hose.beamRoot))).toEqual([]);
    expect(differences(c.modes, rs.map(hose.mode))).toEqual([]);
    const values = [1, 4, 8].flatMap((r) => [0.0, 0.37, 1.0].map((xi) => hose.modeValues(hose.mode(r), xi)));
    expect(differences(c.values, values)).toEqual([]);
    expect(differences(c.gauss, hose.gaussLegendre(hose.GAUSS_NODES))).toEqual([]);
    // Without ∫φᵢφⱼ, whose naughts off the diagonal are rounding alone.
    const a = hose.modalIntegrals();
    expect(differences(c.integrals, { lam: a.lam, b: a.b, c: a.c, d: a.d, s: a.s, p: a.p })).toEqual([]);
  });

  it("puts every hose into Païdoussis's numbers and computes its figures as the engine does", () => {
    for (const k of c.hoses) {
      const h = k.hose as hose.Hose;
      expect(hose.refusal(h), k.name).toBeNull();
      const numbers = {
        water_kg_m: hose.waterKgM(h),
        beta: hose.massRatio(h),
        gamma: hose.gravityParameter(h),
        u_per_m_s: hose.uPerMS(h),
        time_scale_per_s: hose.timeScalePerS(h),
        speed_m_s: c.flows.map((q) => hose.speedMS(h, q)),
        u: c.flows.map((q) => hose.flowU(h, q)),
        thrust_n: c.flows.map((q) => hose.thrustN(h, q)),
        flow_l_min: [1.0, 14.0].map((u) => hose.flowLMinOf(h, u)),
      };
      expect(differences(k.numbers, numbers), k.name).toEqual([]);
      const shown = [0.0, 120.0].map((q) => figuresAsThePage(h, q));
      expect(differences(k.figures, shown), k.name).toEqual([]);
    }
    const pageShown = [40.0, 95.0].map((q) => figuresAsThePage(page, q));
    expect(differences(c.page_figures, pageShown)).toEqual([]);
  });

  it("finds the roots, the determinant and the crossing as the engine does", () => {
    for (const e of c.eigenvalues) {
      const [b, g, u] = e.numbers;
      expect(differences(e.roots, hose.eigenvalues(b, g, u)), e.numbers.join(", ")).toEqual([]);
    }
    const [damping, stiffness] = hose.matrices(0.3, 10.0, 5.0);
    const dets = [hose.determinant(damping, stiffness, [1.0, 2.0]), hose.determinant(damping, stiffness, [-3.0, 40.0])];
    expect(differences(c.determinant, dets)).toEqual([]);
    for (const k of c.critical) {
      const [b, g] = k.numbers;
      expect(differences(k.u_cr, hose.criticalSpeed(b, g)), k.numbers.join(", ")).toEqual([]);
    }
  });

  it("follows the page's hose through its flows as the engine does", () => {
    const us = c.flows.map((q) => hose.flowU(page, q));
    const port = hose.loci(beta, gamma, us);
    expect(differences(c.loci, port)).toEqual([]);
  });

  it("nudges, steps and caps every run, and a stretch nudged the other way, as the engine does", () => {
    for (const r of c.runs) {
      const port = runAsThePage(hoseNamed(r.hose), r.flow, r.duration_s);
      expect(differences(r.run, port), `${r.hose} at ${r.flow} L/min`).toEqual([]);
    }
    const f = hose.rhs(beta, gamma, c.stretch.u);
    const state = hose.advance(f, hose.nudged(page, hose.atRest(), c.stretch.side), c.stretch.steps);
    expect(differences(c.stretch.state, state)).toEqual([]);
    const bends = [0.0, 0.5, 1.0].map((xi) => hose.deflection(state, xi));
    expect(differences(c.deflection, bends)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(hose.refusal({ ...page, length_m: 6 })).not.toBeNull();
    expect(hose.refusal({ ...page, inner_m: 0.2 })).not.toBeNull();
    expect(hose.refusal({ ...page, stiffness_n_m2: 0 })).not.toBeNull();
    expect(hose.refusal({ ...page, gravity_m_s2: -1 })).not.toBeNull();
    expect(() => hose.speedMS(page, -1)).toThrow(RangeError);
    expect(() => hose.matrices(1.5, 0, 0)).toThrow(/mass ratio/);
    expect(() => hose.beamRoot(0)).toThrow(/count/);
    expect(() => hose.modalIntegrals(13)).toThrow(/twelve/);
    expect(() => hose.loci(beta, gamma, [1, 0.5])).toThrow(/rise/);
  });
});

describe("the spikes in the ferrofluid's port (ferrofluid)", () => {
  const c = cases.ferrofluid;
  const thick = ferrofluid.FLUIDS.thick;

  it("keeps the engine's constants: the fluids, water, the field, the seed and the sinking", () => {
    expectEngineConstants([ferrofluid], c.constants);
  });

  it("bends the Langevin law, its line and r₀, gives water's ripple, the spikes' distance and the rise as the engine does", () => {
    const laws = ferrofluid.LAWS;
    expect(
      differences(
        {
          chord: c.chord,
          tangent: c.tangent,
          magnetisation: c.magnetisation,
          ratio: c.ratio,
          water: c.water,
          spike: c.spike,
          rises: c.rises,
        },
        {
          chord: c.xs.map((x) => ferrofluid.chord(x)),
          tangent: c.xs.map((x) => ferrofluid.tangent(x)),
          magnetisation: c.h_a_m.map((h) => laws.map((law) => ferrofluid.magnetisationAM(thick, h, law))),
          ratio: c.h_a_m.map((h) => laws.map((law) => ferrofluid.permeabilityRatio(thick, h, law))),
          water: [
            ferrofluid.slowestRippleM(ferrofluid.WATER_DENSITY_KG_M3, ferrofluid.WATER_TENSION_N_M),
            ferrofluid.capillaryLengthM(ferrofluid.WATER_DENSITY_KG_M3, ferrofluid.WATER_TENSION_N_M),
          ],
          spike: ferrofluid.spikeDistanceM(0.01),
          rises: c.rises.map((r) => ({ ...r, next: ferrofluid.rise(r.a, r.rate, r.dt) })),
        },
      ),
    ).toEqual([]);
  });

  it("finds every fluid's onsets and, at every field, its figures, band and growth as the engine does", () => {
    const ks = c.wavelengths_mm.map((mm) => (2 * Math.PI) / (mm / 1000));
    for (const k of c.fluids) {
      const name = k.name as ferrofluid.FluidName;
      const fluid = ferrofluid.FLUIDS[name];
      const port = {
        name: k.name,
        onset: ferrofluid.LAWS.map((law) => ferrofluid.onsetT(fluid, law)),
        critical_pull: ferrofluid.criticalPullPa(fluid),
        fields: k.fields.map((f) => {
          const b = f.field_mt / 1000;
          const pull = ferrofluid.pullPa(fluid, b);
          return {
            field_mt: f.field_mt,
            figures: ferrofluid.figures({ fluid: name, field_mt: f.field_mt }),
            inside: ferrofluid.LAWS.map((law) => ferrofluid.insideAM(fluid, b, law)),
            pull: ferrofluid.LAWS.map((law) => ferrofluid.pullPa(fluid, b, law)),
            band: ferrofluid.band(fluid, pull),
            viscous: ks.map((q) => ferrofluid.growthPerS(fluid, pull, q)),
            ideal: ks.map((q) => ferrofluid.growthPerS(fluid, pull, q, false)),
          };
        }),
      };
      expect(differences(k, port), k.name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => ferrofluid.chord(-1)).toThrow(/naught or more/);
    expect(() => ferrofluid.tangent(-1)).toThrow(/naught or more/);
    expect(() => ferrofluid.magnetisationAM(thick, -1)).toThrow(/naught or more/);
    expect(() => ferrofluid.magnetisationAM(thick, 1, "bent" as ferrofluid.Law)).toThrow(/curve or the line/);
    expect(() => ferrofluid.insideAM(thick, -0.01)).toThrow(/naught or more/);
    expect(() => ferrofluid.onsetT(thick, "bent" as ferrofluid.Law)).toThrow(/curve or the line/);
    expect(() => ferrofluid.restoring(thick, 1, 0)).toThrow(/above naught/);
    expect(() => ferrofluid.spikeDistanceM(0)).toThrow(/above naught/);
    expect(() => ferrofluid.slowestRippleM(1000, 0)).toThrow(/density and surface tension/);
    expect(() => ferrofluid.rise(0, 1, 1)).toThrow(/full height/);
    expect(() => ferrofluid.rise(0.5, 1, -1)).toThrow(/from naught on/);
  });
});

describe("the hollow face's port (mask)", () => {
  const c = cases.mask;
  const every = <T>(items: T[]) => items.filter((_, k) => k % c.stride === 0);

  it("keeps the engine's constants: the face, its features, the grid, the arc, the lamp", () => {
    // The nose's tip is the checks' point, never the page's.
    expectEngineConstants([mask], c.constants, ["NOSE_TIP"]);
  });

  it("builds the engine's face: its grid, the cells' fronts either side, the profile, the eyes, the lamps", () => {
    const points = mask.mesh();
    expect(
      differences(
        {
          count: c.count,
          mesh: c.mesh,
          fronts: c.fronts,
          profile: c.profile,
          eyes: c.eyes,
          steepest: c.steepest,
          turned: c.turned,
          lamps: c.lamps,
        },
        {
          count: points.length,
          mesh: every(points),
          fronts: [true, false].map((side) => every(mask.normals(mask.shown(side)))),
          profile: mask.profile(),
          eyes: mask.eyePoints(),
          steepest: mask.steepestSlope(),
          turned: c.turns_deg.map((t) => mask.turned(points[700], t * TO_RAD)),
          lamps: mask.LIGHTS.map((light) => mask.lightDirection(light)),
        },
      ),
    ).toEqual([]);
  });

  it("answers every mask's figures, turn curve, readings, pictures and shading as the engine does", () => {
    expect(
      differences(
        c.masks,
        c.masks.map((k) => {
          const m = mask.makeMask(k.mask as mask.Mask);
          const fronts = mask.normals(mask.shown(m.hollow));
          const towards = mask.lightDirection(m.light);
          return {
            mask: m,
            figures: mask.figures(m),
            path: mask.turnPathDeg(m.distance_m),
            views: c.views_deg.map((v) => ({
              seen: mask.seen(m, v),
              picture: every(mask.picture(m, v * TO_RAD)),
              brightness: every(fronts).map((n) => mask.brightness(n, towards)),
            })),
          };
        }),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.gaps,
        [0, 20, 35].map((v) => mask.gapPathArcmin(v)),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const m = c.masks[0].mask as mask.Mask;
    expect(() => mask.makeMask({ ...m, distance_m: 0.5 })).toThrow(/1 to 20 m/);
    expect(() => mask.makeMask({ ...m, distance_m: Number.NaN })).toThrow(/1 to 20 m/);
    expect(() => mask.makeMask({ ...m, light: "side" as mask.Light })).toThrow(/above or below/);
    expect(() => mask.lightDirection("side" as mask.Light)).toThrow(/above or below/);
    expect(() => mask.seen(m, 36)).toThrow(/on the arc/);
    expect(() => mask.reliefM(0.08, 0)).toThrow(/outside the face/);
    expect(() => mask.corners(mask.ROWS, 0)).toThrow(/no such cell/);
    expect(() => mask.apparentTurnRad([0, 1], 0)).toThrow(/each point/);
    expect(() => mask.perspectivePicture([0, 0, 3], 0, 2)).toThrow(/in front of the eye/);
  });
});

describe("the tea leaves' port (teacup)", () => {
  const c = cases.teacup;
  const cupOf = (k: { speed_rpm: number; depth_m: number }) => teacup.makeCup(k.speed_rpm, k.depth_m);
  const omega = teacup.rateRadS(30.0);
  const pairs = [
    [omega, omega],
    [-omega, omega],
    [0.4, 2.0],
    [1.0, 0.0],
  ] as const;

  it("turns the water as the engine does, for every cup and every press", () => {
    expectEngineConstants([teacup], c.constants);
    for (const k of c.cups) {
      const cup = cupOf(k.cup);
      for (const s of k.spins) {
        const spin = teacup.makeSpin(s.spin.cup_rad_s, s.spin.water_rad_s);
        const port = {
          name: s.name,
          spin,
          rates: c.times.map((t) => teacup.waterRate(cup, spin, t)),
          turned: c.times.map((t) => teacup.waterTurnedRad(cup, spin, t)),
          figures: c.times.map((t) => teacup.figures(cup, spin, t)),
        };
        expect(differences(s, port), s.name).toEqual([]);
      }
    }
  });

  it("draws the layer, its upflow, the flow above it and a flake's slide as the engine does", () => {
    expect(differences(c.spirals, c.zetas.map(teacup.spiral))).toEqual([]);
    const at = <T>(f: (lag: number, rate: number, x: number) => T, xs: number[]) =>
      pairs.flatMap(([lag, rate]) => xs.map((x) => f(lag, rate, x)));
    expect(
      differences(
        c.layers,
        at((l, r, z) => teacup.layerFlow(l, r, 0.07, z), [1e-4, 6e-4, 3e-3]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.upflows,
        pairs.map(([l, r]) => teacup.upflowMS(l, r)),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.cores,
        at((l, r, z) => teacup.coreFlow(0.1, l, r, 0.07, z), [0.0, 0.03, 0.1]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.flakes,
        at((l, r, x) => teacup.flakeVelocity(l, r, x), [0.0, 0.002, 0.05]),
      ),
    ).toEqual([]);
  });

  it("scatters the flakes from the same draws and steps them press by press as the engine does", () => {
    for (const [seed, draws] of Object.entries(c.draws)) expect(teacup.uniforms(Number(seed), 6)).toEqual(draws);
    expect(differences(c.scatters, [teacup.scatter(teacup.SEED, 48), teacup.scatter(7, 3)])).toEqual([]);
    for (const run of c.runs) {
      const cup = cupOf(run.cup);
      let spin = teacup.brake(0.0);
      let tea = teacup.scatter();
      const kept = run.steps.map((step) => {
        const [button, seconds, dt] = step as [teacup.Press, number, number];
        [spin, tea] = teacup.press(cup, button, spin, tea);
        for (let k = 0; k < roundHalfEven(seconds / dt); k++) tea = teacup.advance(cup, spin, tea, dt);
        return { spin, tea };
      });
      expect(differences(run.kept, kept), run.name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => teacup.makeCup(5, 0.1)).toThrow(/turns a minute/);
    expect(() => teacup.makeCup(30, 0.3)).toThrow(/20 cm deep/);
    expect(() => teacup.makeSpin(-1, 0)).toThrow(/naught/);
    expect(() => teacup.waterRate(cupOf(c.cups[0].cup), teacup.brake(0), -1)).toThrow(/from the press on/);
    expect(() => teacup.advance(cupOf(c.cups[0].cup), teacup.brake(0), teacup.scatter(), -1)).toThrow(/forwards/);
    expect(() => teacup.scatter(1, 0)).toThrow(/flakes/);
    expect(() => teacup.uniforms(-1, 3)).toThrow(/2³² − 1/);
    expect(() =>
      teacup.press(cupOf(c.cups[0].cup), "shake" as teacup.Press, teacup.brake(0), teacup.scatter()),
    ).toThrow(/buttons/);
  });
});

describe("the birthday paradox's port (birthday)", () => {
  const c = cases.birthday;

  it("keeps the engine's constants and the days' weights, the births in the United States among them", () => {
    expectEngineConstants([birthday], c.constants);
    expect(differences(c.weights, { even: birthday.weights("even"), real: birthday.weights("real") })).toEqual([]);
  });

  it("answers every match's chances, even odds, first matches and rooms, both ways the births fall, as the engine does", () => {
    for (const k of c.kinds) {
      const variant = k.variant as birthday.Variant;
      const births = k.births as birthday.Births;
      const all = birthday.chances(variant, births, birthday.MOST_PEOPLE);
      const port = {
        variant: k.variant,
        births: k.births,
        chances: c.at.map((n) => all[n]),
        even_odds: birthday.evenOdds(variant, births),
        mean_first: birthday.meanFirst(variant, births),
        matches: k.matches.map((m) => ({ seed: m.seed, match: birthday.firstMatch(variant, births, m.seed) })),
        rooms: birthday.rooms(variant, births, 1939, k.rooms.length),
      };
      expect(differences(k, port)).toEqual([]);
    }
  });

  it("draws every room's birthdays and names every day of the calendar as the engine does", () => {
    const days = c.birthdays.map((k) => ({
      ...k,
      days: birthday.birthdays(k.births as birthday.Births, k.seed, k.days.length),
    }));
    expect(differences(c.birthdays, days)).toEqual([]);
    expect(c.dates.map(([d]) => [d, ...birthday.dateOf(d)])).toEqual(c.dates);
  });

  it("refuses what the engine refuses", () => {
    expect(() => birthday.chances("four" as birthday.Variant, "even", 3)).toThrow(/a match is one of/);
    expect(() => birthday.chances("pair", "leap" as birthday.Births, 3)).toThrow(/births are/);
    expect(() => birthday.chances("pair", "even", 2001)).toThrow(/0 to 2000 people/);
    expect(() => birthday.birthdays("even", -1, 3)).toThrow(/2³² − 1/);
    expect(() => birthday.birthdays("even", 1, 2002)).toThrow(/birthdays/);
    expect(() => birthday.rooms("pair", "even", 1, 10_001)).toThrow(/rooms/);
    expect(() => birthday.dateOf(366)).toThrow(/0 to 365/);
  });
});

describe("the vortex street's port (vortex)", () => {
  const c = cases.vortex;

  it("keeps the engine's constants: the liquids, the bounds, Roshko's lines and Kármán's ratio", () => {
    expectEngineConstants([vortex], c.constants, ["DIAMETER_M", "SPEED_M_S"]);
  });

  it("answers every rod's figures, the regimes, Strouhal's number and the eddies as the engine does", () => {
    const liquids = Object.fromEntries(vortex.LIQUIDS.map((l) => [l, vortex.viscosityM2S(l)]));
    expect(differences(c.liquids, liquids)).toEqual([]);
    const rods = c.rods.map((k) => {
      const rod = vortex.checkRod(k.rod as vortex.Rod);
      return { rod, reynolds: vortex.reynolds(rod), figures: vortex.figures(rod) };
    });
    expect(differences(c.rods, rods)).toEqual([]);
    const res = c.res.map(([at]) => {
      const re = at as number;
      return [
        re,
        vortex.regime(re),
        vortex.sheds(re),
        vortex.strouhal(re),
        vortex.eddyLengthD(re),
        vortex.quotedStrouhal(re),
      ];
    });
    expect(differences(c.res, res)).toEqual([]);
    const onsets = c.onsets.map(([d, l]) => [d, l, vortex.onsetSpeedMS(d as number, l as vortex.Liquid)]);
    expect(differences(c.onsets, onsets)).toEqual([]);
  });

  it("draws the street at every phase and counts the vortices as the engine does", () => {
    const streets = c.streets.map((k) => ({ ...k, vortices: vortex.vortices(k.re, k.phase, k.length_d) }));
    expect(differences(c.streets, streets)).toEqual([]);
    const counts = c.shed.map(([a, b]) => [a, b, vortex.shed(a as number, b as number)]);
    expect(differences(c.shed, counts)).toEqual([]);
  });

  it("refuses a rod, a stream, a liquid, a Reynolds number, a phase and a length the engine refuses", () => {
    const page: vortex.Rod = { diameter_m: 0.02, speed_m_s: 0.05, liquid: "water" };
    expect(() => vortex.checkRod({ ...page, diameter_m: 0.2 })).toThrow(/1 mm to 10 cm/);
    expect(() => vortex.checkRod({ ...page, speed_m_s: 0 })).toThrow(/1 mm\/s to 1 m\/s/);
    expect(() => vortex.checkRod({ ...page, liquid: "honey" as vortex.Liquid })).toThrow(/one of water, oil/);
    expect(() => vortex.checkRod({ ...page, diameter_m: 0.1, speed_m_s: 0.5 })).toThrow(/at most 10000/);
    expect(() => vortex.figures({ ...page, speed_m_s: 2 })).toThrow(/1 mm\/s to 1 m\/s/);
    expect(() => vortex.strouhal(0)).toThrow(/more than naught/);
    expect(() => vortex.regime(20_000)).toThrow(/more than naught/);
    expect(() => vortex.quotedStrouhal(-1)).toThrow(/more than naught/);
    expect(() => vortex.onsetSpeedMS(0.5, "water")).toThrow(/1 mm to 10 cm/);
    expect(() => vortex.vortices(100, -1, 14)).toThrow(/from naught on/);
    expect(() => vortex.vortices(100, 1, 1)).toThrow(/1.5 to 1000/);
    expect(() => vortex.shed(2, 1)).toThrow(/only grows/);
  });
});

describe("the chain fountain's port (chain)", () => {
  const c = cases.chain;
  const page: chain.Fountain = { drop_m: 1, alpha: 0.12, beta: 0.11, chain_m: 50 };

  it("keeps the engine's constants: the step, the samples, the cut, the chain's mass, Biggins' fit", () => {
    expectEngineConstants([chain], c.constants);
  });

  it("answers every chain's figures and run, the runs cut short and the links' pushes as the engine does", () => {
    const fountains = c.fountains.map((k) => {
      const fountain = k.fountain as chain.Fountain;
      return { fountain, figures: chain.figures(fountain), run: chain.run(fountain) };
    });
    expect(differences(c.fountains, fountains)).toEqual([]);
    const short = c.short.map(([s]) => [s, chain.run(page, s as number)]);
    expect(differences(c.short, short)).toEqual([]);
    const links = c.links.map(([s]) => [s, chain.linkAlpha(s)]);
    expect(differences(c.links, links)).toEqual([]);
  });

  it("picks up the chain on the floor and both legs' growth", () => {
    const end = chain.run(page).end;
    expect(chain.pickedM(end)).toBeCloseTo(end.fallen_m + 2 * end.height_m, 12);
    expect(chain.pickedM(end)).toBeGreaterThanOrEqual(page.chain_m - page.drop_m);
  });

  it("refuses chains, links and runs the engine refuses", () => {
    expect(() => chain.run({ ...page, drop_m: 0.1 })).toThrow(/0.25 to 10 m/);
    expect(() => chain.run({ ...page, alpha: 0.005 })).toThrow(/naught or 0.01 to 0.5/);
    expect(() => chain.figures({ ...page, beta: -0.1 })).toThrow(/naught to 0.5/);
    expect(() => chain.figures({ ...page, alpha: 0.4, beta: 0.2 })).toThrow(/at most ½/);
    expect(() => chain.run({ ...page, drop_m: 9.5, chain_m: 10 })).toThrow(/10 to 200 m/);
    expect(() => chain.linkAlpha(0.3)).toThrow(/naught to ¼/);
    expect(() => chain.run(page, 301)).toThrow(/at most 300 s/);
  });
});

describe("feeling a current's port (feel)", () => {
  const c = cases.feel;

  it("keeps the engine's constants: the knob, the inside, the standard's lines, Lee's fingers, the thresholds", () => {
    expectEngineConstants([feel], c.constants);
    expect(differences(c.tip_ohm, feel.TIP_OHM)).toEqual([]);
    expect(differences(c.thresholds, feel.THRESHOLDS)).toEqual([]);
  });

  it("answers the resistances, the currents, every touch's figures and the voltages as the engine does", () => {
    const resistances = c.resistances.map(([s]) => [s, feel.resistanceOhm(s as feel.Skin)]);
    expect(differences(c.resistances, resistances)).toEqual([]);
    const currents = c.currents.map(([u, s]) => [u, s, feel.currentMa(u as number, s as feel.Skin)]);
    expect(differences(c.currents, currents)).toEqual([]);
    const touches = c.touches.map(([t]) => [t, feel.figures(t as unknown as feel.Touch)]);
    expect(differences(c.touches, touches)).toEqual([]);
    const volts = c.volts.map(([i, r]) => [i, r, feel.voltsToFeel(i, r)]);
    expect(differences(c.volts, volts)).toEqual([]);
  });

  it("refuses touches, thresholds and groups the engine refuses", () => {
    const page: feel.Touch = { volts: 0, skin: "dry", kind: "ac" };
    expect(() => feel.figures({ ...page, volts: 25.1 })).toThrow(/naught to 25 V/);
    expect(() => feel.figures({ ...page, volts: Number.NaN })).toThrow(/naught to 25 V/);
    expect(() => feel.figures({ ...page, skin: "oily" as feel.Skin })).toThrow(/dry or wet/);
    expect(() => feel.figures({ ...page, kind: "pulsed" as feel.Kind })).toThrow(/alternating/);
    expect(() => feel.voltsToFeel(0, 1)).toThrow(/more than naught/);
    expect(() => feel.pooledMa([])).toThrow(/people in them/);
  });
});

describe("the floating ring magnets' port (stack)", () => {
  const c = cases.stack;

  it("keeps the engine's constants: the materials, their densities and remanences, the rings and the push", () => {
    expectEngineConstants([stack], c.constants);
  });

  it("answers the widest holes, the forces and every stack's figures as the engine does", () => {
    const holes = c.holes.map(([o]) => [o, stack.widestHoleM(o)]);
    expect(differences(c.holes, holes)).toEqual([]);
    const rings = c.rings.map((k) => {
      const ring = k.ring as stack.Ring;
      return {
        ring: k.ring,
        forces: k.forces.map(([g]) => [g, stack.repulsionN(ring, g), stack.repulsionN(ring, g, "dipole")]),
        figures: k.figures.map(([n, p]) => [n, p, stack.figures(ring, { rings: n as number, push_n: p as number })]),
      };
    });
    expect(differences(c.rings, rings)).toEqual([]);
  });

  it("refuses rings, stacks and gaps the engine refuses", () => {
    const ring = c.rings[0].ring as stack.Ring;
    const five = { rings: 5, push_n: 0 };
    expect(() => stack.figures({ ...ring, outer_m: 0.061 }, five)).toThrow(/3 mm to 6 cm/);
    expect(() => stack.figures({ ...ring, inner_m: 0.0257 }, five)).toThrow(/four fifths/);
    expect(() => stack.figures({ ...ring, thickness_m: 0.0009 }, five)).toThrow(/1 to 20 mm/);
    expect(() => stack.figures({ ...ring, remanence_t: Number.NaN }, five)).toThrow(/0.1 to 1.5 T/);
    expect(() => stack.figures({ ...ring, material: "alnico" as stack.Material }, five)).toThrow(/ferrite or/);
    expect(() => stack.figures(ring, { rings: 9, push_n: 0 })).toThrow(/2 to 8 whole rings/);
    expect(() => stack.figures(ring, { rings: 4.5, push_n: 0 })).toThrow(/2 to 8 whole rings/);
    expect(() => stack.figures(ring, { rings: 5, push_n: 20.1 })).toThrow(/naught to 20 N/);
    expect(() => stack.repulsionN(ring, -1e-9)).toThrow(/naught or more/);
    expect(() => stack.repulsionN(ring, Number.POSITIVE_INFINITY, "dipole")).toThrow(/naught or more/);
  });
});

describe("the split picture's port (shares)", () => {
  const c = cases.shares;
  type Setting = [shares.Picture, number, shares.Scheme, number, number, number, number];
  type Asked = [shares.Picture, number, shares.Scheme, number];

  it("keeps the engine's constants: the size, the six patterns, the schemes, the pictures and the bounds", () => {
    expectEngineConstants([shares], c.constants);
  });

  it("draws the pictures, the sheets of every seed and the page's subpixels as the engine does, bit for bit", () => {
    const pictures = c.pictures.map(([name]) => [name, shares.picture(name as shares.Picture)]);
    expect(differences(c.pictures, pictures)).toEqual([]);
    const sheets = c.sheets.map(([name, seed, scheme]) => [
      name,
      seed,
      scheme,
      shares.shares(name as shares.Picture, seed as number, scheme as shares.Scheme),
    ]);
    expect(differences(c.sheets, sheets)).toEqual([]);
    const page = shares.shares("heart", 1994, "six");
    expect(differences(c.subpixels, [shares.subpixels(page.first), shares.subpixels(page.second)])).toEqual([]);
  });

  it("answers every setting's figures and every run of tests as the engine does", () => {
    const figures = c.figures.map(([s]) => [s, shares.figures(...(s as Setting))]);
    expect(differences(c.figures, figures)).toEqual([]);
    const runs = c.runs.map(([r]) => [r, shares.run(...(r as Asked))]);
    expect(differences(c.runs, runs)).toEqual([]);
  });

  it("refuses pictures, schemes, seeds, shifts, sizes, distances and runs the engine refuses", () => {
    expect(() => shares.picture("cat" as shares.Picture)).toThrow(/the pictures are/);
    expect(() => shares.shares("heart", 1, "three" as shares.Scheme)).toThrow(/the schemes are/);
    expect(() => shares.shares("heart", -1, "six")).toThrow(/seed is a whole number/);
    expect(() => shares.shares("heart", 1.5, "six")).toThrow(/seed is a whole number/);
    expect(() => shares.figures("heart", 1, "six", 81, 0, 2, 1)).toThrow(/whole subpixels/);
    expect(() => shares.figures("heart", 1, "six", 0, 0.5, 2, 1)).toThrow(/whole subpixels/);
    expect(() => shares.figures("heart", 1, "six", 0, 0, 0, 1)).toThrow(/0.1 to 10 mm/);
    expect(() => shares.figures("heart", 1, "six", 0, 0, 2, 0)).toThrow(/0.1 to 100 m/);
    expect(() => shares.subpixels([0])).toThrow(/a sheet is 400 patterns/);
    expect(() => shares.subpixels(new Array<number>(400).fill(6))).toThrow(/a sheet is 400 patterns/);
    expect(() => shares.run("heart", 1, "six", 0)).toThrow(/1 to 10000 pairs/);
  });
});

describe("the port of the differential (differential)", () => {
  const c = cases.differential;

  it("has the engine's constants", () => {
    expectEngineConstants([differential], c.constants);
  });

  it("gives the engine's bends and starts", () => {
    for (const [drive, bent] of c.bends) {
      expect(differences(bent, differential.bend(drive as differential.Drive)), JSON.stringify(drive)).toEqual([]);
    }
    for (const [drive, begun] of c.starts) {
      expect(differences(begun, differential.start(drive as differential.Drive)), JSON.stringify(drive)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.bends[0][0] as differential.Drive;
    const refused = (change: Partial<differential.Drive>) => () => differential.start({ ...page, ...change });
    for (const steer_deg of [-33, 40, NaN]) expect(refused({ steer_deg })).toThrow(/32 degrees/);
    for (const track_m of [0.5, 2.1, NaN]) expect(refused({ track_m })).toThrow(/1 to 2 m/);
    expect(refused({ axle: "half" as differential.Axle })).toThrow(/open or locked/);
    expect(refused({ ice: "front" as differential.Ice })).toThrow(/under none/);
    for (const mu_ice of [0, 1, NaN]) expect(refused({ mu_ice })).toThrow(/0.01 to 0.9/);
    for (const slope of [-0.1, 0.7, NaN]) expect(refused({ slope })).toThrow(/60 per cent/);
  });
});

describe("the Magdeburg hemispheres' port (magdeburg)", () => {
  const c = cases.magdeburg;

  it("keeps the engine's constants: the standard atmosphere, Watt's horse, air's heat ratio, the bounds", () => {
    expectEngineConstants([magdeburg], c.constants, ["START_HORSES"]);
    expect(differences(c.exponent, magdeburg.exponent())).toEqual([]);
  });

  it("answers the air, every ball's pump, force, strokes and figures, and the horses as the engine does", () => {
    const heights = c.heights.map(([h]) => [h, magdeburg.outsidePa(h)]);
    expect(differences(c.heights, heights)).toEqual([]);
    const balls = c.balls.map((k) => {
      const ball = k.ball as magdeburg.Hemispheres;
      magdeburg.checkHemispheres(ball);
      return {
        ball,
        volume_l: magdeburg.volumeL(ball),
        area_m2: magdeburg.areaM2(ball),
        shell_m2: magdeburg.shellM2(ball),
        ratio: magdeburg.ratio(ball),
        end_pa: magdeburg.endPa(ball),
        chill_k: magdeburg.chillK(ball),
        pressures: k.pressures.map(([n]) => [n, magdeburg.pressurePa(ball, n)]),
        strokes_to: k.strokes_to.map(([s]) => [s, magdeburg.strokesTo(ball, s as number)]),
        halved: magdeburg.forceN(ball, magdeburg.outsidePa(ball.altitude_m) / 2),
        figures: k.figures.map(([n, h]) => [n, h, magdeburg.figures(ball, n as number, h as number)]),
      };
    });
    expect(differences(c.balls, balls)).toEqual([]);
    const pulls = c.pulls.map(([k]) => [k, magdeburg.teamPullN(k)]);
    expect(differences(c.pulls, pulls)).toEqual([]);
    const needed = c.needed.map(([f]) => [f, magdeburg.horsesNeeded(f)]);
    expect(differences(c.needed, needed)).toEqual([]);
  });

  it("refuses hemispheres, strokes, horses, heights, shares and forces the engine refuses", () => {
    const page: magdeburg.Hemispheres = { diameter_m: 0.5, stroke_l: 2, dead_l: 0.02, altitude_m: 0 };
    expect(() => magdeburg.checkHemispheres({ ...page, diameter_m: 3 })).toThrow(/5 cm to 2 m/);
    expect(() => magdeburg.checkHemispheres({ ...page, stroke_l: 0 })).toThrow(/0.01 to 100 litres/);
    expect(() => magdeburg.checkHemispheres({ ...page, dead_l: 3 })).toThrow(/naught to a whole stroke/);
    expect(() => magdeburg.checkHemispheres({ ...page, altitude_m: -1 })).toThrow(/from the sea/);
    expect(() => magdeburg.pressurePa(page, 1.5)).toThrow(/whole strokes/);
    expect(() => magdeburg.teamPullN(-1)).toThrow(/whole horses/);
    expect(() => magdeburg.outsidePa(12_000)).toThrow(/from the sea/);
    expect(() => magdeburg.strokesTo(page, -0.1)).toThrow(/naught or more/);
    expect(() => magdeburg.forceN(page, 2e5)).toThrow(/between naught and the air outside/);
    expect(() => magdeburg.horsesNeeded(-1)).toThrow(/naught or more/);
  });
});

describe("the whirling string's port (whirl)", () => {
  const c = cases.whirl;

  it("keeps the engine's constants: the air, the scan's cells and halvings, the page's string, the bounds", () => {
    expectEngineConstants([whirl, shared], c.constants);
  });

  it("finds every whirl, follows it, and reckons the critical speeds and shapes as the engine does", () => {
    const builds = c.builds.map((k) => {
      const b = k.balls as whirl.Balls;
      const seen = (omega: number, w: whirl.Whirl) => ({ whirl: w, figures: whirl.figures(b, omega, w) });
      return {
        balls: b,
        critical: whirl.criticalSpeeds(b),
        modes: whirl.modes(b),
        chain: whirl.chainSpeeds(b),
        whirls: k.whirls.map(([o]) => [o, whirl.whirls(b, o as number).map((w) => seen(o as number, w))]),
        sweeps: k.sweeps.map(([o]) => [o, seen(o as number, whirl.sweep(b, o as number))]),
        follows: k.follows.map(([a, e]) => [
          a,
          e,
          whirl.follow(b, whirl.sweep(b, a as number), a as number, e as number),
        ]),
        branches: whirl.branches(b, 15.7, 30),
      };
    });
    expect(differences(c.builds, builds)).toEqual([]);
    const many = c.many.balls as whirl.Balls;
    const port = { balls: many, critical: whirl.criticalSpeeds(many), chain: whirl.chainSpeeds(many) };
    expect(differences(c.many, port)).toEqual([]);
  });

  it("refuses strings and speeds the engine refuses", () => {
    const page: whirl.Balls = { link_m: 0.8, mass_kg: 0.05, diameter_m: 0.15, crank_m: 0.02, count: 3 };
    expect(() => whirl.whirls({ ...page, link_m: 0.001 }, 1)).toThrow(/1 cm to 3 m/);
    expect(() => whirl.whirls({ ...page, mass_kg: 5 }, 1)).toThrow(/1 g to 2 kg/);
    expect(() => whirl.whirls({ ...page, diameter_m: -1 }, 1)).toThrow(/naught to 50 cm/);
    expect(() => whirl.whirls({ ...page, crank_m: 1 }, 1)).toThrow(/naught to 20 cm/);
    expect(() => whirl.criticalSpeeds({ ...page, count: 1.5 })).toThrow(/one to 100 balls/);
    expect(() => whirl.whirls(page, 31)).toThrow(/naught to 30 rad\/s/);
    expect(() => whirl.branches(page, 10, 0)).toThrow(/1 to 1000 steps/);
  });
});

describe("the wire through the ice's port (wire)", () => {
  const c = cases.wire;

  it("keeps the engine's constants: water and ice at 0 °C, the heat of fusion, the 1 bar, the bounds, the wires", () => {
    expectEngineConstants([wire], c.constants, ["START_LEFT", "START_RIGHT"]);
    expect(differences(c.materials, wire.MATERIALS)).toEqual([]);
    expect(differences(c.clapeyron, wire.clapeyronKPa())).toEqual([]);
  });

  it("answers every wire's figures, depths, times and the ratios as the engine does", () => {
    const wires = c.wires.map((k) => {
      const w = k.wire as wire.Wire;
      return {
        wire: w,
        figures: wire.figures(w),
        depths: k.depths.map(([t]) => [t, wire.depthM(w, t)]),
        through: k.through.map(([h]) => [h, wire.throughS(w, h)]),
      };
    });
    expect(differences(c.wires, wires)).toEqual([]);
    const ratios = c.ratios.map(([a, b]) => [a, b, wire.ratio(a as wire.Wire, b as wire.Wire)]);
    expect(differences(c.ratios, ratios)).toEqual([]);
  });

  it("refuses wires, times and blocks the engine refuses", () => {
    const page: wire.Wire = { material: "copper", diameter_m: 0.0005, load_kg: 5, width_m: 0.1 };
    expect(() => wire.figures({ ...page, diameter_m: 0.01 })).toThrow(/0.05 to 5 mm/);
    expect(() => wire.figures({ ...page, load_kg: 0 })).toThrow(/10 g to 100 kg/);
    expect(() => wire.figures({ ...page, width_m: 2 })).toThrow(/5 mm to 1 m/);
    expect(() => wire.figures({ ...page, material: "gold" as wire.Material })).toThrow(/no wire of/);
    expect(() => wire.depthM(page, -1)).toThrow(/naught or more/);
    expect(() => wire.throughS(page, 0)).toThrow(/more than naught/);
  });
});

describe("the bathtub vortex's port (drain)", () => {
  const c = cases.drain;

  it("keeps the engine's constants: gravity, water, Odgaard's k, the wall, the bounds, the fastest radius", () => {
    expectEngineConstants([drain], c.constants);
  });

  it("answers E₁ on both sides of 1 and the surface's tail as the engine does", () => {
    const e1 = c.e1.map(([x]) => [x, drain.e1(x)]);
    expect(differences(c.e1, e1)).toEqual([]);
    const tail = c.tail.map(([x]) => [x, drain.tail(x)]);
    expect(differences(c.tail, tail)).toEqual([]);
  });

  it("answers every drain's figures, speeds and surface as the engine does", () => {
    const drains = c.drains.map((k) => {
      const d = k.drain as drain.Drain;
      return {
        drain: d,
        figures: drain.figures(d),
        speeds: k.speeds.map(([r]) => [r, drain.speedMS(d, r)]),
        dips: k.dips.map(([r]) => [r, drain.dipM(d, r)]),
      };
    });
    expect(differences(c.drains, drains)).toEqual([]);
  });

  it("refuses drains, radii and arguments the engine refuses", () => {
    const page: drain.Drain = { outflow_l_min: 4, swirl_m_s: 0.05, drain_m: 0.02, depth_m: 0.5 };
    expect(() => drain.figures({ ...page, outflow_l_min: 0 })).toThrow(/litres a minute/);
    expect(() => drain.figures({ ...page, swirl_m_s: -0.01 })).toThrow(/along the wall/);
    expect(() => drain.figures({ ...page, drain_m: 0.2 })).toThrow(/5 mm to 10 cm/);
    expect(() => drain.figures({ ...page, depth_m: 0.01 })).toThrow(/5 cm to 2 m/);
    expect(() => drain.figures({ ...page, outflow_l_min: 60 })).toThrow(/free fall/);
    expect(() => drain.speedMS(page, -1)).toThrow(/naught or more/);
    expect(() => drain.dipM(page, Number.NaN)).toThrow(/naught or more/);
    expect(() => drain.e1(0)).toThrow(/positive/);
    expect(() => drain.tail(-1)).toThrow(/naught or more/);
  });
});

describe("the jumping water arcs' port (arcs)", () => {
  const c = cases.arcs;

  it("keeps the engine's constants: water at 20 °C, the ripple's, Rayleigh's, the straws, Fuller's, the nozzles", () => {
    expectEngineConstants([arcs], c.constants, ["START_VALVE"]);
    expect(differences(c.ripple_m, arcs.rippleM())).toEqual([]);
  });

  it("answers the nozzles' breakup and every jet's figures, places, speeds, radii and centres as the engine does", () => {
    const nozzles = c.nozzles.map(([d]) => [d, arcs.ohnesorge(d), arcs.growthS(d), arcs.breakupS(d)]);
    expect(differences(c.nozzles, nozzles)).toEqual([]);
    const jets = c.jets.map((k) => {
      const jet = k.jet as arcs.Jet;
      return {
        jet,
        figures: arcs.figures(jet),
        positions: k.positions.map(([t]) => [t, arcs.position(jet, t as number)]),
        speeds: k.speeds.map(([t]) => [t, arcs.speedAt(jet, t)]),
        radii: k.radii.map(([t]) => [t, arcs.radiusAt(jet, t)]),
        centres: k.centres.map(([t]) => [t, arcs.centre(jet, t as number)]),
      };
    });
    expect(differences(c.jets, jets)).toEqual([]);
  });

  it("refuses jets, ages and pieces the engine refuses", () => {
    const page: arcs.Jet = { head_m: 1, angle_deg: 45, nozzle_m: 0.008, open_s: 0.1 };
    expect(() => arcs.figures({ ...page, head_m: 0.05 })).toThrow(/0.1 to 5 m/);
    expect(() => arcs.figures({ ...page, angle_deg: 90 })).toThrow(/5° to 85°/);
    expect(() => arcs.figures({ ...page, nozzle_m: 0.03 })).toThrow(/1 to 20 mm/);
    expect(() => arcs.figures({ ...page, open_s: Number.NaN })).toThrow(/0.01 to 2 s/);
    expect(() => arcs.position(page, -0.1)).toThrow(/naught or more/);
    expect(() => arcs.speedAt(page, Number.POSITIVE_INFINITY)).toThrow(/naught or more/);
    expect(() => arcs.centre(page, 0.05)).toThrow(/not yet all out/);
  });
});

describe("the ballistic pendulum's port (ballistic)", () => {
  const c = cases.ballistic;
  const notPorted = ["START_MASS_KG", "START_LENGTH_M", "START_BALL_KG", "START_SPEED_M_S", "HARD_RESTITUTION"];

  it("keeps the engine's constants and Robins' pendulum", () => {
    expectEngineConstants([ballistic], c.constants, [...notPorted, "START_PENDULUM", "START_FACE"]);
    expect(differences(c.robins, ballistic.ROBINS)).toEqual([]);
  });

  it("answers every pendulum's hit, swing, angles, figures and ribbon as the engine does", () => {
    const pendulums = c.pendulums.map((k) => {
      const p = k.pendulum as ballistic.Pendulum;
      ballistic.checkPendulum(p);
      return {
        pendulum: p,
        struck_kg: ballistic.struckKg(p),
        chords: k.chords.map(([chord]) => [chord, ballistic.speedFromChord(p, 0.0577, chord)]),
        shots: k.shots.map((x) => {
          const s = x.shot as ballistic.Shot;
          return {
            shot: s,
            hit: ballistic.hit(p, s),
            moment_kg_m: ballistic.momentKgM(p, s),
            inertia_kg_m2: ballistic.inertiaKgM2(p, s),
            modulus: ballistic.modulus(p, s),
            figures: ballistic.figures(p, s),
            angles: x.angles.map(([t]) => [t, ballistic.angleDeg(p, s, t)]),
          };
        }),
      };
    });
    expect(differences(c.pendulums, pendulums)).toEqual([]);
  });

  it("refuses pendulums, balls, times and ribbons the engine refuses", () => {
    const page = ballistic.box();
    const shot: ballistic.Shot = { ball_kg: 0.0577, speed_m_s: 15, restitution: 0 };
    expect(() => ballistic.box(0.01)).toThrow(/0.05 to 200 kg/);
    expect(() => ballistic.box(1, 6)).toThrow(/0.05 to 5 m/);
    expect(() => ballistic.figures({ ...page, oscillation_m: 0.5 }, shot)).toThrow(/no nearer the axis/);
    expect(() => ballistic.figures(page, { ...shot, ball_kg: 0 })).toThrow(/0.1 g to 10 kg/);
    expect(() => ballistic.figures(page, { ...shot, speed_m_s: -1 })).toThrow(/naught to 2000 m\/s/);
    expect(() => ballistic.figures(page, { ...shot, restitution: 1.5 })).toThrow(/naught to one/);
    expect(() => ballistic.angleDeg(page, shot, Number.NaN)).toThrow(/naught or more/);
    expect(() => ballistic.speedFromChord(page, 0.0577, 2.5)).toThrow(/twice its distance/);
  });
});

describe("fire from air's port (piston)", () => {
  const c = cases.piston;

  it("keeps the engine's constants: γ, the room, j₀₁, the bounds, the steps, the table and the tinders", () => {
    expectEngineConstants([piston], c.constants, ["START_TINDER"]);
    expect(differences(c.air, piston.AIR_W_M_K)).toEqual([]);
    expect(differences(c.tinders, piston.TINDERS)).toEqual([]);
    const conductivity = c.conductivity.map(([t]) => [t, piston.conductivity(t)]);
    expect(differences(c.conductivity, conductivity)).toEqual([]);
  });

  it("answers every push's steps, time constants, shares, run and figures as the engine does", () => {
    const thinned = (r: piston.PistonRun) => ({
      ...r,
      t_s: r.t_s.filter((_, i) => i % c.every === 0),
      temp_k: r.temp_k.filter((_, i) => i % c.every === 0),
      work_j: r.work_j.filter((_, i) => i % c.every === 0),
    });
    const pushes = c.pushes.map((k) => {
      const p = k.piston as piston.Piston;
      const tinder = k.tinder as piston.Tinder;
      return {
        piston: p,
        tinder,
        steps: piston.steps(p),
        taus: k.taus.map(([v]) => [v, piston.timeConstantS(p, v, p.room_k)]),
        shares: k.shares.map(([t]) => [t, piston.share(p, t)]),
        run: thinned(piston.run(p)),
        figures: piston.figures(p, tinder),
      };
    });
    expect(differences(c.pushes, pushes)).toEqual([]);
  });

  it("finds no squeeze needed in a room as hot as the tinder", () => {
    const page: piston.Piston = {
      bore_m: 0.0065,
      length_m: 0.1,
      ratio: 3,
      stroke_s: 0.1,
      room_k: 293.15,
      wall: "cools",
    };
    expect(piston.leastRatio(page, 290)).toBe(1);
    expect(piston.peakK(page)).toBe(piston.figures(page, "cotton").peak_k);
  });

  it("refuses pistons, tinders, temperatures and shares the engine refuses", () => {
    const page: piston.Piston = {
      bore_m: 0.0065,
      length_m: 0.1,
      ratio: 3,
      stroke_s: 0.1,
      room_k: 293.15,
      wall: "cools",
    };
    expect(() => piston.figures({ ...page, bore_m: 0.002 }, "cotton")).toThrow(/3 to 30 mm/);
    expect(() => piston.run({ ...page, length_m: 1 })).toThrow(/5 to 50 cm/);
    expect(() => piston.peakK({ ...page, ratio: 0.5 })).toThrow(/1 to 40 times/);
    expect(() => piston.figures({ ...page, stroke_s: 0 }, "cotton")).toThrow(/0.001 to 20 s/);
    expect(() => piston.run({ ...page, room_k: 400 })).toThrow(/−50 to 60 °C/);
    expect(() => piston.run({ ...page, wall: "glass" as piston.Wall })).toThrow(/cools or insulates/);
    expect(() => piston.figures(page, "straw" as piston.Tinder)).toThrow(/no tinder/);
    expect(() => piston.conductivity(2000)).toThrow(/100 to 1500 K/);
    expect(() => piston.timeConstantS(page, 0, 300)).toThrow(/at most one/);
    expect(() => piston.leastRatio(page, -1)).toThrow(/above naught kelvin/);
    expect(() => piston.slowestS(page, Number.POSITIVE_INFINITY)).toThrow(/above naught kelvin/);
  });
});

describe("the cube through the cube's port (rupert)", () => {
  const c = cases.rupert;
  const passage = (p: unknown) => p as rupert.Passage;

  it("keeps the engine's constants, the five solids and the views", () => {
    expectEngineConstants([rupert], c.constants);
    const solids = c.solids.map((k) => {
      const s = k.solid as rupert.Solid;
      const [vertices, faces, edges] = [rupert.vertices(s), rupert.faces(s), rupert.edges(s)];
      return { solid: s, vertices, faces, edges, edge_length: rupert.edgeLength(s) };
    });
    expect(differences(c.solids, solids)).toEqual([]);
    const frames = c.frames.map(([th, ph]) => [th, ph, rupert.frame(th as number, ph as number)]);
    expect(differences(c.frames, frames)).toEqual([]);
  });

  it("answers every passage's shadows, sizes, best turn, rim, turn in space and scene as the engine does", () => {
    for (const k of c.passages) {
      const p = passage(k.passage);
      const port = {
        passage: k.passage,
        figures: rupert.figures(p),
        scene: rupert.scene(p),
        rotation: rupert.rotation(p),
      };
      expect(differences(k, port)).toEqual([]);
    }
  });

  it("sets Wallis's, Nieuwland's and the published passages and maps the cube as the engine does", () => {
    const presets = {
      wallis: rupert.wallis(),
      nieuwland: rupert.nieuwland(),
      published: rupert.SOLIDS.map(rupert.published),
    };
    expect(differences(c.presets, presets)).toEqual([]);
    expect(differences(c.map, rupert.cubeMap(7))).toEqual([]);
  });

  it("refuses the solids, angles, shifts and maps the engine refuses", () => {
    const page = passage(c.passages[0].passage);
    expect(() => rupert.figures({ ...page, solid: "prism" as rupert.Solid })).toThrow(/the solids are/);
    expect(() => rupert.figures({ ...page, phi_deg: 361 })).toThrow(/−360° to 360°/);
    expect(() => rupert.scene({ ...page, turn_deg: Number.NaN })).toThrow(/−360° to 360°/);
    expect(() => rupert.figures({ ...page, shift_x: 0.6 })).toThrow(/at most 0.5 across/);
    expect(() => rupert.published("prism" as rupert.Solid)).toThrow(/the solids are/);
    expect(() => rupert.cubeMap(1)).toThrow(/2 to 91 whole steps/);
    expect(() => rupert.cubeMap(2.5)).toThrow(/2 to 91 whole steps/);
  });
});

describe("the bucket radio's port (bucket)", () => {
  const c = cases.bucket;

  it("keeps the engine's constants and vessels, J₁, the resistance, the short circuit and the levels", () => {
    expectEngineConstants([bucket], c.constants);
    expect(differences(c.vessels, bucket.VESSELS)).toEqual([]);
    expect(differences(c.half_x, bucket.halfX())).toEqual([]);
    const j1 = c.j1.map(([x]) => [x, bucket.besselJ1(x)]);
    const wall = c.wall.map(([ka]) => [ka, bucket.wallResistance(ka)]);
    const short = c.short.map(([kd]) => [kd, bucket.shortCircuit(kd)]);
    const levels = c.levels.map(([p]) => [p, bucket.levelDb(p)]);
    expect(differences(c.j1, j1)).toEqual([]);
    expect(differences(c.wall, wall)).toEqual([]);
    expect(differences(c.short, short)).toEqual([]);
    expect(differences(c.levels, levels)).toEqual([]);
  });

  it("answers every vessel's path, corner and figures at every tone as the engine does", () => {
    const radios = c.radios.map((k) => {
      const r = k.radio as bucket.Radio;
      return {
        radio: r,
        path_m: bucket.pathM(r),
        corner_hz: bucket.cornerHz(r),
        figures: k.figures.map(([hz]) => [hz, bucket.figures(r, hz as number)]),
      };
    });
    expect(differences(c.radios, radios)).toEqual([]);
  });

  it("refuses the vessels, tones and arguments the engine refuses", () => {
    const page = bucket.vessel("bucket");
    expect(() => bucket.figures({ ...page, pin_d_m: 0.02 }, 440)).toThrow(/1 to 10 mm/);
    expect(() => bucket.figures({ ...page, bottom_d_m: 0.002 }, 440)).toThrow(/from the pin's tip to 60 cm/);
    expect(() => bucket.figures({ ...page, depth_m: -0.01 }, 440)).toThrow(/naught to 60 cm deep/);
    expect(() => bucket.figures({ ...page, lid: 1 as unknown as boolean }, 440)).toThrow(/on or off/);
    expect(() => bucket.figures({ ...page, speed_m_s: 0.2 }, 440)).toThrow(/0.01 mm\/s to 10 cm\/s/);
    expect(() => bucket.figures(page, 19)).toThrow(/20 Hz to 20000 Hz/);
    expect(() => bucket.vessel("barrel" as bucket.VesselName)).toThrow(/no vessel/);
    expect(() => bucket.besselJ1(Number.POSITIVE_INFINITY)).toThrow(/up to 10/);
    expect(() => bucket.wallResistance(0)).toThrow(/more than naught/);
    expect(() => bucket.shortCircuit(-1)).toThrow(/naught or more/);
    expect(() => bucket.powerW(0, 1, 1)).toThrow(/wider than naught/);
    expect(() => bucket.powerW(0.1, 1, -1)).toThrow(/resistance is naught or more/);
    expect(() => bucket.levelDb(-1)).toThrow(/power is naught or more/);
    expect(bucket.levelDb(0)).toBe(Number.NEGATIVE_INFINITY);
  });
});

describe("bubbles in thick oil's port (bubbles)", () => {
  const c = cases.bubbles;

  it("keeps the engine's constants: gravity, the air, the sheet's grades, the oil, the column, the bounds", () => {
    expectEngineConstants([bubbles], c.constants);
  });

  it("answers the sheet's densities, each size's speed, drag, relaxation and inertia as the engine does", () => {
    const densities = c.densities.map(([v]) => [v, bubbles.densityKgM3(v)]);
    expect(differences(c.densities, densities)).toEqual([]);
    const sizes = c.sizes.map((k) => {
      const surface = k.surface as bubbles.Surface;
      return {
        ...k,
        speed_m_s: bubbles.speedMS(k.viscosity_mm2_s, k.d_m, surface),
        drag_n_s_m: bubbles.dragNSM(k.viscosity_mm2_s, k.d_m, surface),
        relaxation_s: bubbles.relaxationS(k.viscosity_mm2_s, k.d_m, surface),
      };
    });
    expect(differences(c.sizes, sizes)).toEqual([]);
    const inertia = c.inertia.map(([v, d]) => [v, d, bubbles.inertiaSpeedMS(v, d)]);
    expect(differences(c.inertia, inertia)).toEqual([]);
  });

  it("answers every pair's figures and heights at each moment as the engine does", () => {
    const sets = c.sets.map((k) => {
      const b = k.bubbles as bubbles.Bubbles;
      return {
        bubbles: b,
        figures: bubbles.figures(b),
        moments: k.moments.map(([t]) => [t, bubbles.moment(b, t as number)]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: bubbles.Bubbles = {
      viscosity_mm2_s: 1000,
      first_m: 0.004,
      second_m: 0.006,
      delay_s: 10,
      surface: "mobile",
    };
    expect(() => bubbles.figures({ ...page, viscosity_mm2_s: 50 })).toThrow(/100 to 1,000,000/);
    expect(() => bubbles.figures({ ...page, first_m: 0.02 })).toThrow(/0\.2 to 10 mm/);
    expect(() => bubbles.figures({ ...page, second_m: Number.NaN })).toThrow(/0\.2 to 10 mm/);
    expect(() => bubbles.figures({ ...page, delay_s: -1 })).toThrow(/600 s/);
    expect(() => bubbles.figures({ ...page, surface: "soapy" as bubbles.Surface })).toThrow(/mobile or rigid/);
    expect(() => bubbles.speedMS(1000, 0, "mobile")).toThrow(/positive length/);
    expect(() => bubbles.densityKgM3(Number.POSITIVE_INFINITY)).toThrow(/100 to 1,000,000/);
    expect(() => bubbles.moment(page, -1)).toThrow(/naught or more seconds/);
  });
});

describe("the heat pad with the click's port (heatpack)", () => {
  const c = cases.heatpack;

  it("keeps the engine's constants: the salt, the pad, the air and the wool, the bounds", () => {
    expectEngineConstants([heatpack], c.constants);
  });

  it("answers the heat in a kilogram, every pad's figures and its moments as the engine does", () => {
    const heats = c.heats.map(([temp, solid]) => [temp, solid, heatpack.enthalpyJKg(temp, solid)]);
    expect(differences(c.heats, heats)).toEqual([]);
    const sets = c.sets.map((k) => {
      const pad = k.pad as heatpack.Pad;
      return {
        pad,
        figures: heatpack.figures(pad),
        moments: k.moments.map(([t]) => [t, heatpack.moment(pad, t as number)]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: heatpack.Pad = { mass_kg: 0.15, start_c: 20, air_c: 20, wrap_mm: 0 };
    expect(() => heatpack.figures({ ...page, mass_kg: 0.01 })).toThrow(/20 g to 1 kg/);
    expect(() => heatpack.figures({ ...page, start_c: Number.NaN })).toThrow(/−15 to 100 °C/);
    expect(() => heatpack.figures({ ...page, air_c: 40 })).toThrow(/−15 to 35 °C/);
    expect(() => heatpack.moment({ ...page, wrap_mm: -1 }, 0)).toThrow(/20 mm of wool/);
    expect(() => heatpack.moment(page, -1)).toThrow(/naught or more seconds/);
    expect(() => heatpack.enthalpyJKg(20, 1.5)).toThrow(/naught to one/);
  });
});

describe("the bell under the glass's port (vacuum)", () => {
  const c = cases.vacuum;

  it("keeps the engine's constants: the air, its viscosity and loss, the bell, the glass, the pad, the bounds", () => {
    expectEngineConstants([vacuum], c.constants);
  });

  it("answers the ring's scalars, each mount's share, floor and crossing, and levels to distances", () => {
    const scalars = {
      omega: vacuum.omega(),
      viscosity_pa_s: vacuum.viscosityPaS(),
      speed_m_s: vacuum.speedMS(),
      surface_kg_m2: vacuum.surfaceKgM2(),
      pad_transmission: vacuum.padTransmission(),
      continuum_pa: vacuum.continuumPa(),
    };
    expect(differences(c.scalars, scalars)).toEqual([]);
    const mounts = Object.fromEntries(
      vacuum.MOUNTS.map((m) => [
        m,
        { share: vacuum.mountShare(m), floor_db: vacuum.mountDb(m), crossing_pa: vacuum.crossingPa(m) },
      ]),
    );
    expect(differences(c.mounts, mounts)).toEqual([]);
    const heard = c.heard.map(([level]) => [level, vacuum.heardM(level)]);
    expect(differences(c.heard, heard)).toEqual([]);
  });

  it("answers every pressure's air, shares and both mounts' figures as the engine does", () => {
    const pressures = c.pressures.map(({ pressure_pa: p }) => ({
      pressure_pa: p,
      density_kg_m3: vacuum.densityKgM3(p),
      impedance: vacuum.impedance(p),
      glass_share: vacuum.glassShare(p),
      absorption_np_m: vacuum.absorptionNpM(p),
      air_db: vacuum.airDb(p),
      free_path_m: vacuum.freePathM(p),
      figures: Object.fromEntries(vacuum.MOUNTS.map((m) => [m, vacuum.figures({ pressure_pa: p, mount: m })])),
    }));
    expect(differences(c.pressures, pressures)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: vacuum.BellJar = { pressure_pa: 101_325, mount: "foam" };
    expect(() => vacuum.figures({ ...page, pressure_pa: 0 })).toThrow(/0\.001 Pa to 101325 Pa/);
    expect(() => vacuum.figures({ ...page, pressure_pa: 2e5 })).toThrow(/0\.001 Pa to 101325 Pa/);
    expect(() => vacuum.figures({ ...page, pressure_pa: Number.NaN })).toThrow(/0\.001 Pa to 101325 Pa/);
    expect(() => vacuum.figures({ ...page, mount: "rope" as vacuum.Mount })).toThrow(/stick or on foam/);
    expect(() => vacuum.heardM(Number.POSITIVE_INFINITY)).toThrow(/finite number/);
  });
});

describe("floating in sound's port (acoustic)", () => {
  const c = cases.acoustic;

  it("keeps the engine's constants: the air, gravity, the reference pressure, the gap, Gor'kov's tenth, the bounds", () => {
    expectEngineConstants([acoustic], c.constants);
    expect(differences(c.materials, acoustic.MATERIALS)).toEqual([]);
  });

  it("answers the air at five temperatures and levels to amplitudes both ways", () => {
    const airs = c.airs.map(([t]) => [t, acoustic.speedMS(t), acoustic.airKgM3(t)]);
    expect(differences(c.airs, airs)).toEqual([]);
    const levels = c.levels.map(([level]) => [level, acoustic.amplitudePa(level)]);
    expect(differences(c.levels, levels)).toEqual([]);
    const amplitudes = c.amplitudes.map(([p]) => [p, acoustic.levelDb(p)]);
    expect(differences(c.amplitudes, amplitudes)).toEqual([]);
  });

  it("answers every levitator's nodes, wave, push, potential and figures as the engine does", () => {
    const sets = c.sets.map((k) => {
      const lev = k.levitator as acoustic.Levitator;
      return {
        levitator: lev,
        nodes: acoustic.nodesM(lev),
        heights: k.heights.map(([z]) => [
          z,
          acoustic.pressurePa(lev, z),
          acoustic.pushN(lev, z),
          acoustic.potentialJ(lev, z),
        ]),
        figures: acoustic.figures(lev),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: acoustic.Levitator = {
      frequency_hz: 40_000,
      level_db: 150,
      diameter_m: 0.001,
      material: "eps",
      temp_c: 20,
    };
    expect(() => acoustic.figures({ ...page, frequency_hz: 10_000 })).toThrow(/15 kHz to 200 kHz/);
    expect(() => acoustic.figures({ ...page, level_db: Number.NaN })).toThrow(/60 dB to 190 dB/);
    expect(() => acoustic.figures({ ...page, diameter_m: 0.03 })).toThrow(/0\.1 mm to 20 mm/);
    expect(() => acoustic.figures({ ...page, material: "lead" as acoustic.Material })).toThrow(/silica or iridium/);
    expect(() => acoustic.figures({ ...page, temp_c: 80 })).toThrow(/−40 °C and 60 °C/);
    expect(() => acoustic.speedMS(-50)).toThrow(/−40 °C and 60 °C/);
    expect(() => acoustic.levelDb(0)).toThrow(/more than naught/);
    expect(() => acoustic.amplitudePa(Number.POSITIVE_INFINITY)).toThrow(/finite number/);
    expect(() => acoustic.pushN(page, Number.NaN)).toThrow(/finite number/);
  });
});

describe("the corner reflector's port (catseye)", () => {
  const c = cases.catseye;
  type V = catseye.Vec;

  it("keeps the engine's constants: the indices, light, the Moon, the eye, the axes, the orders, the bounds", () => {
    expectEngineConstants([catseye], c.constants);
    expect(differences(c.kinds, catseye.KINDS)).toEqual([]);
  });

  it("answers the lamp's directions, the mirrors' normals, refraction and the openings as the engine does", () => {
    const lamps = c.lamps.map(([t, p]) => [t, p, catseye.lampDir(t as number, p as number)]);
    expect(differences(c.lamps, lamps)).toEqual([]);
    const normals = c.normals.map(([e]) => [e, catseye.mirrorNormals(e as number)]);
    expect(differences(c.normals, normals)).toEqual([]);
    const bent = c.refractions.map(([d, n, a, b]) => {
      const out = catseye.refract(d as unknown as V, n as unknown as V, a as number, b as number);
      return [d, n, a, b, out];
    });
    expect(differences(c.refractions, bent)).toEqual([]);
    const kinds = Object.keys(catseye.KINDS) as catseye.KindName[];
    expect(differences(c.head_on, Object.fromEntries(kinds.map((k) => [k, catseye.headOnArea(k)])))).toEqual([]);
    expect(differences(c.airy, Object.fromEntries(kinds.map((k) => [k, catseye.airyRad(k)])))).toEqual([]);
    const trips = c.trips.map(([m]) => [m, catseye.roundTripS(m)]);
    expect(differences(c.trips, trips)).toEqual([]);
  });

  it("answers the share returned and total reflection's limit over tilts and turns as the engine does", () => {
    const eff = c.efficiency.map(([k, t, p]) => {
      const kind = k as catseye.KindName;
      return [k, t, p, catseye.efficiencyOf(kind, t as number, p as number)];
    });
    expect(differences(c.efficiency, eff)).toEqual([]);
    const limits = c.tir_limits.map(([k, p]) => [k, p, catseye.tirLimitDeg(k as catseye.KindName, p as number)]);
    expect(differences(c.tir_limits, limits)).toEqual([]);
  });

  it("answers every corner's opening, overlap, beams, rays and figures as the engine does", () => {
    // Places in a plane about the box's edge across, compared a step away from naught: a corner at
    // 2·10⁻¹⁶ here and −2·10⁻¹⁶ there is the same place, which a relative comparison would not see.
    const placed = (v: unknown): unknown => (Array.isArray(v) ? v.map(placed) : typeof v === "number" ? v + 1 : v);
    const port = c.sets.map((k) => {
      const corner = k.corner as catseye.Corner;
      const d = catseye.insideDir(corner);
      return {
        corner,
        inside: d,
        outline: placed(d === null ? null : catseye.outline(corner.kind, d)),
        returned: placed(catseye.returned(corner.kind, d)),
        tir: catseye.tirHolds(corner),
        beams: catseye.beams(corner),
        deviation_rad: catseye.meanDeviationRad(corner),
        rays: k.rays.map(([x, y]) => {
          const path = catseye.rayPath(corner, x as number, y as number);
          return [x, y, { ...path, points: placed(path.points) }];
        }),
        figures: catseye.figures(corner),
      };
    });
    const engine = c.sets.map((k) => ({
      ...k,
      outline: placed(k.outline),
      returned: placed(k.returned),
      rays: k.rays.map(([x, y, path]) => [
        x,
        y,
        { ...(path as object), points: placed((path as unknown as catseye.RayPath).points) },
      ]),
    }));
    expect(differences(engine, port)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: catseye.Corner = {
      kind: "mirrors",
      tilt_deg: 20,
      turn_deg: 0,
      error_arcmin: 0,
      distance_m: 50,
      eye_m: 0.85,
    };
    expect(() => catseye.figures({ ...page, kind: "sphere" as catseye.KindName })).toThrow(/or the Moon's/);
    expect(() => catseye.figures({ ...page, tilt_deg: 90 })).toThrow(/0° to 89°/);
    expect(() => catseye.figures({ ...page, turn_deg: Number.NaN })).toThrow(/finite angle/);
    expect(() => catseye.figures({ ...page, error_arcmin: 61 })).toThrow(/0′ to 60′/);
    expect(() => catseye.figures({ ...page, distance_m: 0.5 })).toThrow(/1 m to 1000 m/);
    expect(() => catseye.beams({ ...page, eye_m: 6 })).toThrow(/0 m to 5 m/);
    expect(() => catseye.efficiencyOf("prism", -1, 0)).toThrow(/0° to 89°/);
  });
});

describe("the echo that chirps' port (stairs)", () => {
  const c = cases.stairs;

  it("keeps the engine's constants: the speed of sound and the most steps", () => {
    expectEngineConstants([stairs], c.constants);
  });

  it("answers every staircase's ways, echoes, tones, angles, limits and figures as the engine does", () => {
    const port = c.sets.map((k) => {
      const s = k.stairs as stairs.Stairs;
      const pairs = Array.from({ length: s.steps - 1 }, (_, i) => i);
      return {
        stairs: s,
        paths: Array.from({ length: s.steps }, (_, i) => stairs.pathM(s, i)),
        arrivals: stairs.arrivalsS(s),
        glide: stairs.glide(s),
        seconds: pairs.map((i) => stairs.pitchHz(s, i, 2)),
        elevations: k.elevations.map(([x]) => [x, stairs.elevationDeg(s, x)]),
        far: k.far.map(([e, m]) => [e, m, stairs.farPitchHz(s, e, m)]),
        limits: k.limits.map(([m]) => [m, stairs.levelHz(s, m), stairs.slopeHz(s, m)]),
        figures: stairs.figures(s),
      };
    });
    expect(differences(c.sets, port)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: stairs.Stairs = { tread_m: 0.262, riser_m: 0.264, steps: 92, distance_m: 10, ear_m: 1.8 };
    expect(() => stairs.figures({ ...page, tread_m: 0.05 })).toThrow(/10 cm to 1 m deep/);
    expect(() => stairs.figures({ ...page, riser_m: Number.NaN })).toThrow(/5 to 50 cm high/);
    expect(() => stairs.figures({ ...page, steps: 1.5 })).toThrow(/whole steps/);
    expect(() => stairs.figures({ ...page, distance_m: 200 })).toThrow(/in front of the stairs/);
    expect(() => stairs.figures({ ...page, ear_m: -1 })).toThrow(/naught to 3 m/);
    expect(() => stairs.figures({ ...page, distance_m: 1, ear_m: 2, tread_m: 0.2, riser_m: 0.3 })).toThrow(/nearer/);
    expect(() => stairs.pathM(page, 92)).toThrow(/a step is one of/);
    expect(() => stairs.pitchHz(page, 91)).toThrow(/a pair of echoes/);
    expect(() => stairs.pitchHz(page, 0, 0)).toThrow(/a harmonic/);
    expect(() => stairs.farPitchHz(page, -60)).toThrow(/right angle below/);
    expect(() => stairs.elevationDeg(page, 91.5)).toThrow(/a point on the stairs/);
  });
});

describe("the table that stops wobbling's port (table)", () => {
  const c = cases.table;
  /** Numbers within a trillionth of naught as naught: a hover or a coordinate
   *  there the engine and the browser round apart in the last bits. */
  const snapped = (value: unknown): unknown => {
    if (typeof value === "number") return Math.abs(value) < 1e-12 ? 0 : value;
    if (Array.isArray(value)) return value.map(snapped);
    if (typeof value === "object" && value !== null) {
      return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, snapped(v)]));
    }
    return value;
  };

  it("keeps the engine's constants: the tables, the grounds, the halvings and the search", () => {
    expectEngineConstants([wobbly], c.constants);
  });

  it("answers every ground's heights, hovers, stances, turns and figures as the engine does", () => {
    const sets = c.sets.map((k) => {
      const ground = k.ground as wobbly.Ground;
      const table = k.table as wobbly.Table;
      const g = wobbly.surface(ground);
      return {
        ground,
        table,
        waves: ground.kind === "terrace" ? wobbly.waves(ground) : [],
        heights: k.heights.map(([x, y]) => [x, y, g(x, y)]),
        hovers: k.hovers.map((h) => wobbly.hover(ground, table, h.turn_deg)),
        stances: k.stances.map((s) => wobbly.stance(ground, table, s.turn_deg)),
        partners: k.partners.map(([d]) => [d, wobbly.partnerDeg(ground, table, d)]),
        next: k.next.map(([d]) => [d, wobbly.nextStandingDeg(ground, table, d as number)]),
        figures: wobbly.figures(ground, table, 0),
      };
    });
    expect(differences(snapped(c.sets), snapped(sets))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: wobbly.Ground = { kind: "terrace", steepness_deg: 5, seed: 4, offset_m: 0.3 };
    const square: wobbly.Table = { side_m: 0.7, ratio: 1, leg_m: 0.72 };
    expect(() => wobbly.hover({ ...page, kind: "sand" as wobbly.Kind }, square, 0)).toThrow(/terrace, hump, slope/);
    expect(() => wobbly.hover({ ...page, steepness_deg: 36 }, square, 0)).toThrow(/35\.26°/);
    expect(() => wobbly.hover({ ...page, seed: -1 }, square, 0)).toThrow(/whole number/);
    expect(() => wobbly.hover({ ...page, seed: 1.5 }, square, 0)).toThrow(/whole number/);
    expect(() => wobbly.hover({ ...page, offset_m: 0.7 }, square, 0)).toThrow(/60 cm/);
    expect(() => wobbly.hover(page, { ...square, side_m: 0.2 }, 0)).toThrow(/30 cm to 1\.2 m across/);
    expect(() => wobbly.hover(page, { ...square, ratio: 0.4 }, 0)).toThrow(/twice as long/);
    expect(() => wobbly.hover(page, { ...square, leg_m: Number.POSITIVE_INFINITY }, 0)).toThrow(/legs/);
    expect(() => wobbly.hover(page, square, Number.NaN)).toThrow(/number of degrees/);
  });
});

describe("when to take it's port (secretary)", () => {
  const c = cases.secretary;

  it("keeps the engine's constants, the places' worth and the limits", () => {
    expectEngineConstants([secretary], c.constants);
    const worths = c.worths.map(([n, k, x, goal]) => [
      n,
      k,
      x,
      goal,
      secretary.worth(n as number, k as number, x as number, goal as secretary.Goal),
    ]);
    expect(differences(c.worths, worths)).toEqual([]);
    const limits = { shares: secretary.twoLimitShares(), best: secretary.limit("best"), two: secretary.limit("two") };
    expect(differences(c.limits, limits)).toEqual([]);
  });

  it("finds the best rules for both goals by backward induction as the engine does", () => {
    const best = c.best.map(([n, goal]) => [n, goal, ...secretary.bestRule(n as number, goal as secretary.Goal)]);
    expect(differences(c.best, best)).toEqual([]);
  });

  it("answers every rule's places taken, chances, figures and rounds as the engine does", () => {
    const sets = c.sets.map((k) => {
      const rule = secretary.checkRule(k.rule);
      return {
        rule,
        accepted: k.accepted.map((_, i) => secretary.accepted(rule, i + 1)),
        reach_last: secretary.reachLast(rule),
        figures: { best: secretary.figures(rule, "best"), two: secretary.figures(rule, "two") },
        rounds: k.rounds.map(([seed, found]) => [
          seed,
          secretary.rounds(rule, seed as number, (found as number[][]).length),
        ]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("shuffles every round and names the places so far as the engine does", () => {
    const orders = c.orders.map(([n, seed]) => [n, seed, secretary.order(n as number, seed as number)]);
    expect(differences(c.orders, orders)).toEqual([]);
    const soFar = c.so_far.map(([n, seed]) => [
      n,
      seed,
      secretary.placesSoFar(secretary.order(n as number, seed as number)),
    ]);
    expect(differences(c.so_far, soFar)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: secretary.Rule = { applicants: 100, look: 10, look_two: 100 };
    expect(() => secretary.checkRule({ ...page, applicants: 0 })).toThrow(/the applicants/);
    expect(() => secretary.checkRule({ ...page, look: 100 })).toThrow(/only looked at/);
    expect(() => secretary.checkRule({ ...page, look_two: 5 })).toThrow(/second best/);
    expect(() => secretary.chance(page, "worst" as secretary.Goal)).toThrow(/a goal is one of/);
    expect(() => secretary.order(10, -1)).toThrow(/a seed/);
    expect(() => secretary.rounds(page, 0, 10_001)).toThrow(/the rounds/);
    expect(() => secretary.play(page, [1, 2, 3])).toThrow(/as many places/);
    expect(() => secretary.takes(page, 3, 4)).toThrow(/a place so far/);
  });
});

describe("the one comes first most often's port (benford)", () => {
  const c = cases.benford;

  it("keeps the engine's constants, its laws and its lists number for number", () => {
    expectEngineConstants([benford], c.constants);
    expect(differences(c.laws, { first: benford.law(1), second: benford.law(2) })).toEqual([]);
    expect(benfordLists.COUNTRIES).toEqual(c.lists.countries);
    expect(benfordLists.CONSTANTS).toEqual(c.lists.constants);
    expect(benfordLists.BENFORD_TABLE).toEqual(c.lists.table);
    expect(benfordLists.BENFORD_AVERAGE).toEqual(c.lists.average);
  });

  it("reads every number's digits, breaks the sticks and counts every list as the engine does", () => {
    const numbers = c.numbers.map(([x]) => [x, benford.significand(x), benford.digit(x, 1), benford.digit(x, 2)]);
    expect(numbers).toEqual(c.numbers);
    const pieces = c.pieces.map((k) => ({ ...k, pieces: benford.pieces(k.seed, k.breaks, 12) }));
    expect(pieces).toEqual(c.pieces);
    const tallies = c.tallies.map((k) => ({ setup: k.setup, tally: benford.tally(k.setup as benford.Setup) }));
    expect(differences(c.tallies, tallies)).toEqual([]);
    expect(tallies.map((k) => k.tally.counts)).toEqual(c.tallies.map((k) => k.tally.counts));
  });

  it("answers the stick's exact law, the χ² chances and the limits as the engine does", () => {
    const broken = c.broken.map(([k, f, p]) => [k, f, p, benford.brokenLaw(k as number, f as number, p as number)]);
    expect(differences(c.broken, broken)).toEqual([]);
    const chances = c.p_values.map(([x, f]) => [x, f, benford.pValue(x, f)]);
    expect(differences(c.p_values, chances)).toEqual([]);
    const limits = c.limits.map(([f, level]) => [f, level, benford.limit(f, level)]);
    expect(differences(c.limits, limits)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: benford.Setup = {
      data: "countries",
      position: 1,
      factor: 1,
      group: "mean",
      powers: 96,
      houses: 200,
      breaks: 1,
      seed: 1881,
    };
    expect(() => benford.digit(0)).toThrow(/finite and not naught/);
    expect(() => benford.law(3)).toThrow(/the place/);
    expect(() => benford.counts([1], 1, 0)).toThrow(/a change of unit/);
    expect(() => benford.powers(1001)).toThrow(/the powers/);
    expect(() => benford.houses(0)).toThrow(/the houses/);
    expect(() => benford.pieces(0, 51)).toThrow(/the breaks/);
    expect(() => benford.pieces(-1, 1)).toThrow(/a seed/);
    expect(() => benford.tally({ ...page, data: "benford", position: 2 })).toThrow(/first digits only/);
    expect(() => benford.tally({ ...page, data: "benford", group: "U" })).toThrow(/Benford's group/);
    expect(() => benford.tally({ ...page, data: "rivers" as benford.BenfordData })).toThrow(/a list is one of/);
    expect(() => benford.pValue(-1, 8)).toThrow(/naught or more/);
    expect(() => benford.chiSquare([0.5, 0.5], 10)).toThrow(/a share for every digit/);
  });
});

describe("the crystal that sees double's port (spar)", () => {
  const c = cases.spar;
  // Places, leans and shares compared a step away from naught: an image 4·10⁻¹⁶ mm aside here and
  // none there, or a lean of −2·10⁻¹⁶° across the axis, is the same, which a relative comparison would not see.
  const placed = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(placed);
    if (typeof v === "number") return v + 1;
    if (v !== null && typeof v === "object")
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, placed(x)]));
    return v;
  };
  const page: spar.Crystal = {
    thickness_mm: 30,
    turn_deg: 0,
    cut: "rhomb",
    plate_axis_deg: 45,
    wavelength_nm: 589.3,
    above: "none",
    filter_deg: 0,
    second_turn_deg: 0,
  };

  it("keeps the engine's constants: Ghosh's coefficients, the cleavage, the page's crystal, the bounds", () => {
    expectEngineConstants([spar], c.constants);
    expect(differences(c.geometry, [spar.axisTiltDeg(), spar.faceAngleDeg(), spar.edgeTiltDeg()])).toEqual([]);
  });

  it("answers the indices, the wave's index, the ray's lean and the largest lean as the engine does", () => {
    const indices = c.indices.map(([nm]) => [nm, ...spar.indices(nm)]);
    expect(differences(c.indices, indices)).toEqual([]);
    const waves = c.waves.map(([o, e, t]) => [o, e, t, spar.waveIndex(o, e, t), spar.walkOffDeg(o, e, t)]);
    expect(differences(placed(c.waves), placed(waves))).toEqual([]);
    const steepest = c.steepest.map(([o, e]) => [o, e, ...spar.steepest(o, e)]);
    expect(differences(c.steepest, steepest)).toEqual([]);
  });

  it("answers every crystal's distance, images and figures as the engine does", () => {
    const port = c.sets.map((k) => {
      const crystal = k.crystal as spar.Crystal;
      return { crystal, separation_mm: spar.separationMm(crystal), figures: spar.figures(crystal) };
    });
    expect(differences(placed(c.sets), placed(port))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => spar.figures({ ...page, thickness_mm: 0.1 })).toThrow(/0.5 to 100 mm thick/);
    expect(() => spar.figures({ ...page, cut: "disc" as spar.Cut })).toThrow(/rhomb or a cut plate/);
    expect(() => spar.figures({ ...page, plate_axis_deg: 91 })).toThrow(/0 to 90° from its normal/);
    expect(() => spar.figures({ ...page, wavelength_nm: 300 })).toThrow(/380 to 780 nm/);
    expect(() => spar.figures({ ...page, above: "mirror" as spar.Above })).toThrow(/a filter or a second crystal/);
    expect(() => spar.figures({ ...page, turn_deg: 400 })).toThrow(/the crystal is turned/);
    expect(() => spar.figures({ ...page, filter_deg: Number.NaN })).toThrow(/the filter is turned/);
    expect(() => spar.figures({ ...page, second_turn_deg: -361 })).toThrow(/the second crystal is turned/);
    expect(() => spar.indices(800)).toThrow(/380 to 780 nm/);
    expect(() => spar.walkOffDeg(0.5, 1.5, 30)).toThrow(/1 or more/);
    expect(() => spar.waveIndex(1.6, 1.5, -1)).toThrow(/0 to 90°/);
  });
});

describe("the wheel turned by heat's port (curie)", () => {
  const c = cases.curie;

  it("keeps the engine's constants: the physics, both metals, the ring, the field, the heat, the drag, the bounds", () => {
    expectEngineConstants([curie], c.constants);
  });

  it("answers the mean field across its regimes as the engine does", () => {
    const shares = c.shares.map(([name, temp, field, demag]) => [
      name,
      temp,
      field,
      demag,
      curie.share(curie.MATERIALS[name as curie.MaterialName], temp as number, field as number, demag as number),
    ]);
    expect(differences(c.shares, shares)).toEqual([]);
  });

  it("turns every wheel as the engine does: its figures, torques, loops, profile and field", () => {
    const sets = c.sets.map((k) => {
      const wheel = k.wheel as curie.Wheel;
      return {
        wheel,
        figures: curie.figures(wheel),
        rim_cycle_j_kg: curie.cycleJKg(wheel, curie.DEMAG),
        torques: c.speeds.map((omega) => curie.torqueNM(wheel, omega)),
        loops: c.speeds.map((omega) => curie.loop(wheel, omega)),
        profile: k.profile.map(([s]) => [s, curie.profileC(wheel, curie.loop(wheel, 3.0), s as number)]),
        fields: k.fields.map(([s]) => [s, curie.fieldT(wheel, s as number)]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: curie.Wheel = { material: "gadolinium", heat_c: 40, field_t: 0.22, room_c: 20 };
    expect(() => curie.figures({ ...page, material: "iron" as curie.MaterialName })).toThrow(/nickel or gadolinium/);
    expect(() => curie.figures({ ...page, heat_c: Number.NaN })).toThrow(/−20 to 900 °C/);
    expect(() => curie.figures({ ...page, field_t: 2 })).toThrow(/0\.01 to 1 T/);
    expect(() => curie.figures({ ...page, room_c: 50 })).toThrow(/−20 to 40 °C/);
    expect(() => curie.figures({ ...page, heat_c: 10 })).toThrow(/no colder than the room/);
    expect(() => curie.loop(page, -1)).toThrow(/naught or more/);
    expect(() => curie.share(curie.MATERIALS.gadolinium, 0, 0.2, 0.5)).toThrow(/above absolute zero/);
  });
});

describe("the simplest motor's port (homopolar)", () => {
  const c = cases.homopolar;

  it("runs on the engine's constants and its integral", () => {
    expectEngineConstants([homopolar], c.constants);
    const port = c.cels.map(([kc, p, a, b]) => [kc, p, a, b, homopolar.cel(kc, p, a, b)]);
    expect(differences(c.cels, port)).toEqual([]);
  });

  it.each(c.sets.map((k) => [JSON.stringify(k.motor), k] as const))("answers as the engine does: %s", (_n, k) => {
    const motor = k.motor as homopolar.Motor;
    const port = {
      motor,
      figures: homopolar.figures(motor),
      frame: homopolar.frame(motor),
      rise: homopolar.rise(motor),
      times: k.times.map(([t]) => [t, homopolar.speedRadS(motor, t), homopolar.turnedRad(motor, t)]),
      speeds: k.speeds.map(([w]) => [
        w,
        homopolar.pushNM(motor, w),
        homopolar.backEmfV(motor, w),
        homopolar.airNM(motor, w),
      ]),
      fluxes: k.fluxes.map(([r, z]) => [r, z, homopolar.fluxWb(motor, r, z)]),
    };
    expect(differences(k, port)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: homopolar.Motor = { diameter_m: 0.015, thickness_m: 0.006, ring_m: 0, press_n: 0.005, cell_ohm: 0.15 };
    expect(() => homopolar.figures({ ...page, diameter_m: 0.04 })).toThrow(/5 to 30 mm across/);
    expect(() => homopolar.figures({ ...page, thickness_m: Number.NaN })).toThrow(/1 to 40 mm thick/);
    expect(() => homopolar.figures({ ...page, ring_m: -0.001 })).toThrow(/naught to 10 mm/);
    expect(() => homopolar.figures({ ...page, press_n: 0.1 })).toThrow(/naught to 50 mN/);
    expect(() => homopolar.figures({ ...page, cell_ohm: 0 })).toThrow(/0\.05 to 5 Ω/);
    expect(() => homopolar.fluxWb(page, 0, 0)).toThrow(/radius above naught/);
    expect(() => homopolar.backEmfV(page, -1)).toThrow(/naught or more/);
    expect(() => homopolar.speedRadS(page, -1)).toThrow(/a time is naught or more/);
    expect(() => homopolar.cel(0, 1, 1, 1)).toThrow(/other than naught/);
  });
});

describe("the bungee jump's port (bungee)", () => {
  const c = cases.bungee;
  const page: bungee.Jump = { jumper_kg: 75, rope_m: 20, cords: 4, rope_mass: true, height_m: 50 };

  it("keeps the engine's constants and its rope, slack, pulling and stretched", () => {
    expectEngineConstants([bungee, shared], c.constants);
    const slack = c.slack.map(([y]) => [y, bungee.slackSpeedSq(page, y), bungee.slackAcceleration(page, y, 20)]);
    expect(differences(c.slack, slack)).toEqual([]);
    const states = c.states.map(([s]) => {
      const state = s as bungee.State;
      return [state, bungee.tensionN(page, state), bungee.acceleration(page, state)];
    });
    expect(differences(c.states, states)).toEqual([]);
    const stretches = c.stretches.map(([s, mu]) => [s, mu, bungee.pullWeightsAt(s, mu)]);
    expect(differences(c.stretches, stretches)).toEqual([]);
  });

  it("splits a step where the rope is first straight and places a turning point", () => {
    const steps = c.steps.map(([s, h]) => [s, h, bungee.advance(page, s as bungee.State, h as number)]);
    expect(differences(c.steps, steps)).toEqual([]);
  });

  it.each(c.sets.map((k) => [JSON.stringify(k.jump), k] as const))("jumps as the engine does: %s", (_n, k) => {
    const jump = k.jump as bungee.Jump;
    const course = bungee.run(jump);
    const port = {
      jump,
      figures: bungee.figures(jump),
      run: course,
      moments: k.moments.map(([t]) => [t, bungee.moment(course, t as number)]),
    };
    expect(differences(k, port)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => bungee.figures({ ...page, jumper_kg: 10 })).toThrow(/20 to 200 kg/);
    expect(() => bungee.figures({ ...page, rope_m: 101 })).toThrow(/2 to 100 m long/);
    expect(() => bungee.figures({ ...page, cords: 2.5 })).toThrow(/1 to 12 whole cords/);
    expect(() => bungee.run({ ...page, height_m: Number.NaN })).toThrow(/5 to 500 m high/);
    expect(() => bungee.run(page, 0)).toThrow(/at most 300 s/);
    expect(() => bungee.advance(page, { t_s: 0, depth_m: 0, speed_m_s: 0, taut: false }, 0.002)).toThrow(
      /at most 1 ms/,
    );
    expect(() => bungee.slackSpeedSq(page, 21)).toThrow(/slack from the bridge/);
    expect(() => bungee.pullWeightsAt(1, 0)).toThrow(/longer than it was/);
    expect(() => bungee.pullWeightsAt(2, -0.1)).toThrow(/naught or more/);
    expect(() => bungee.moment(bungee.run(page, 0.1), Number.POSITIVE_INFINITY)).toThrow(/finite time/);
  });
});

describe("the chain falling on a scale's port (scale)", () => {
  const c = cases.scale;

  it("keeps the engine's constants", () => {
    expectEngineConstants([scale, shared], c.constants);
  });

  it.each(c.sets.map((k) => [JSON.stringify(k.chain), k] as const))("falls as the engine does: %s", (_n, k) => {
    const chain = k.chain as scale.Chain;
    const port = {
      chain,
      figures: scale.figures(chain),
      samples: scale.samples(chain),
      moments: k.moments.map(([t]) => [t, scale.moment(chain, t as number)]),
      heights: k.heights.map(([y]) => [
        y,
        scale.speedSq(chain, y),
        scale.tensionN(chain, y),
        scale.pushN(chain, y),
        scale.readingN(chain, y),
      ]),
      times: k.times.map(([y]) => [y, scale.timeAt(chain, y)]),
    };
    expect(differences(k, port)).toEqual([]);
  });

  it("gives the page's chains by their names, the ideal one at the start", () => {
    const ball = scale.chainOf("ball", scale.HG_LENGTH_M, scale.HG_MASS_KG);
    expect([ball.length_m, ball.mass_kg, ball.gamma, ball.link_m]).toEqual([1.898, 0.0296, 0.83, 4.46e-3]);
    expect(scale.chainOf()).toEqual({ length_m: 1, mass_kg: 0.1, gamma: 1, link_m: 0 });
  });

  it("refuses what the engine refuses", () => {
    const page = scale.chainOf("ideal");
    expect(() => scale.chainOf("ideal", 0.05)).toThrow(/0.1 to 5 m long/);
    expect(() => scale.chainOf("ball", 1, 0)).toThrow(/1 g to 10 kg/);
    expect(() => scale.figures({ ...page, gamma: 0.4 })).toThrow(/between ½/);
    expect(() => scale.figures({ ...page, link_m: -1e-3 })).toThrow(/naught to 5 cm/);
    expect(() => scale.figures({ ...page, gamma: 0.9 })).toThrow(/needs links/);
    expect(() => scale.speedSq(page, 1.1)).toThrow(/naught to the whole chain/);
    expect(() => scale.moment(scale.chainOf("ball"), Number.POSITIVE_INFINITY)).toThrow(/finite time/);
  });
});

describe("the falling cat's port (cat)", () => {
  const c = cases.cat;
  const start: cat.State = { t_s: 0, phase: 0, turn_rad: 0 };
  const page: cat.Fall = { body: "cat", slender: 2, bend_deg: 60, round_s: 0.3, drop_m: 0.508 };

  it("keeps the engine's constants", () => {
    expectEngineConstants([cat, shared], c.constants);
  });

  it.each(c.sets.map((k) => [JSON.stringify(k.fall), k] as const))("turns as the engine does: %s", (_n, k) => {
    const fall = k.fall as cat.Fall;
    const port = {
      fall,
      figures: cat.figures(fall),
      run: cat.run(fall),
      moments: k.moments.map(([t]) => {
        const s = cat.advance(fall, start, t as number);
        return [t, s, cat.pose(fall, s), cat.momentum(fall, s), cat.heightM(fall, t as number)];
      }),
    };
    expect(differences(k, port)).toEqual([]);
  });

  it("answers the halves, the shares, the round, the steps and the feet as the engine does", () => {
    const alphas = c.alphas.map(([s]) => [s, cat.alpha(s), cat.flipBendDeg(s)]);
    expect(differences(c.alphas, alphas)).toEqual([]);
    const shares = c.shares.map(([a, b]) => [a, b, cat.share(a, b)]);
    expect(differences(c.shares, shares)).toEqual([]);
    const rounds = c.rounds.map(([u]) => [u, cat.roundAngle(u), cat.roundRate(u, 0.3)]);
    expect(differences(c.rounds, rounds)).toEqual([]);
    const steps = c.steps.map(([f, s, dt]) => [f, s, dt, cat.advance(f as cat.Fall, s as cat.State, dt as number)]);
    expect(differences(c.steps, steps)).toEqual([]);
    const feet = c.feet.map(([d]) => [d, cat.onFeet(d as number)]);
    expect(differences(c.feet, feet)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => cat.figures({ ...page, body: "dog" as cat.Body })).toThrow(/one of cat, astronaut/);
    expect(() => cat.figures({ ...page, slender: 0.1 })).toThrow(/0.25 to 10 times/);
    expect(() => cat.figures({ ...page, bend_deg: 171 })).toThrow(/naught to 170°/);
    expect(() => cat.figures({ ...page, round_s: 0.01 })).toThrow(/0.05 to 10 s/);
    expect(() => cat.figures({ ...page, drop_m: 11 })).toThrow(/0.05 to 10 m/);
    expect(() => cat.advance(page, start, -0.1)).toThrow(/goes forward/);
    expect(() => cat.pose(page, { ...start, phase: 1.5 })).toThrow(/naught to one/);
    expect(() => cat.momentum(page, { ...start, turn_rad: Number.POSITIVE_INFINITY })).toThrow(/finite angle/);
    expect(() => cat.heightM(page, -1)).toThrow(/after the release/);
    expect(() => cat.share(0, 30)).toThrow(/above naught/);
    expect(() => cat.share(0.5, 181)).toThrow(/naught to 180/);
    expect(() => cat.roundAngle(1.01)).toThrow(/naught to one/);
  });
});

describe("the pendulum with a free disc's port (clutch)", () => {
  const c = cases.clutch;
  const page: clutch.Rig = {
    rod_m: 1,
    rod_kg: 0.5,
    disc_kg: 3,
    radius_m: 0.35,
    at_m: 0.5,
    shape: "disc",
    start_deg: 20,
  };

  it("keeps the engine's constants and clamps, releases and waits as it does", () => {
    expectEngineConstants([clutch], c.constants, ["START_SIDES", "START_WAIT"]);
    const states = c.states.map((k) => {
      const s = k.state as clutch.State;
      return {
        state: s,
        clamped: clutch.clamp(page, s),
        released: clutch.release(page, s),
        requested: Object.fromEntries(clutch.WAITS.map((w) => [w, clutch.request(page, s, w)])),
        swing_j: clutch.swingJ(page, s),
        amplitude_deg: clutch.amplitudeDeg(page, s),
      };
    });
    expect(differences(c.states, states)).toEqual([]);
  });

  it("steps, places a turning point and throws a waiting clutch at its moment", () => {
    const steps = c.steps.map(([s, h, w]) => [
      s,
      h,
      w,
      clutch.advance(page, s as clutch.State, h as number, w as clutch.Wait),
    ]);
    expect(differences(c.steps, steps)).toEqual([]);
  });

  it.each(c.sets.map((k) => [JSON.stringify(k.rig), k] as const))("swings as the engine does: %s", (_n, k) => {
    const rig = k.rig as clutch.Rig;
    const runs = { free: clutch.run(rig, false, 6), clamped: clutch.run(rig, true, 6) };
    const port = {
      rig,
      figures: clutch.figures(rig),
      runs,
      periods: { free: clutch.periods(runs.free.events), clamped: clutch.periods(runs.clamped.events) },
    };
    expect(differences(k, port)).toEqual([]);
  });

  it("moves the lever as the engine does, at once, at the bottom and at a turning point", () => {
    const throws = c.throws.map((k) => ({
      ...k,
      run: clutch.run(page, k.clamped, 6, k.requests, k.wait as clutch.Wait),
    }));
    expect(differences(c.throws, throws)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => clutch.figures({ ...page, rod_m: 0.05 })).toThrow(/0.1 to 5 m long/);
    expect(() => clutch.figures({ ...page, rod_kg: -1 })).toThrow(/naught to 100 kg/);
    expect(() => clutch.figures({ ...page, disc_kg: 0 })).toThrow(/0.01 to 100 kg/);
    expect(() => clutch.figures({ ...page, radius_m: 2 })).toThrow(/radius is 0.01 to 1 m/);
    expect(() => clutch.figures({ ...page, at_m: 1.1 })).toThrow(/from the pivot to its end/);
    expect(() => clutch.figures({ ...page, shape: "cone" as clutch.Shape })).toThrow(/solid disc or a ring/);
    expect(() => clutch.start({ ...page, start_deg: 91 }, false)).toThrow(/naught to 90°/);
    expect(() => clutch.figures({ ...page, rod_kg: 0, at_m: 0 })).toThrow(/weight below its pivot/);
    expect(() => clutch.advance(page, clutch.start(page, false), 0.002)).toThrow(/at most 1 ms/);
    expect(() => clutch.run(page, false, 0)).toThrow(/at most 300 s/);
    expect(() => clutch.run(page, false, 1, [0.5, 0.2])).toThrow(/rising moments/);
    expect(() => clutch.request(page, clutch.start(page, false), "later" as clutch.Wait)).toThrow(/at once/);
  });
});

describe("the clock's escapement's port (escapement)", () => {
  const c = cases.escapement;
  const page: escapement.Clock = {
    weight_kg: escapement.START_WEIGHT_KG,
    kind: "deadbeat",
    place_deg: 0,
    q: 10_000,
    hooked: true,
  };

  it("keeps the engine's constants, its circular error and its averaged swing", () => {
    expectEngineConstants([escapement], c.constants);
    const circular = c.circular.map(([a]) => [a, escapement.circularSDay(a * TO_RAD)]);
    expect(differences(c.circular, circular)).toEqual([]);
    const averaged = c.averaged.map(([q, b]) => [q, b, escapement.averagedRad(q, b)]);
    expect(differences(c.averaged, averaged)).toEqual([]);
  });

  it("steps, pushes and turns over as the engine does", () => {
    const near: escapement.State = { t_s: 0.7, theta_rad: -0.0004, omega_rad_s: 0.16, side: 1, beats: 3 };
    const steps = c.steps.map(([h, hooked]) => [
      h,
      hooked,
      escapement.advance({ ...page, hooked: hooked as boolean }, near, h as number),
    ]);
    expect(differences(c.steps, steps)).toEqual([]);
  });

  it("runs every clock, maps its beats and settles it as the engine does", () => {
    // The two differences of nearly equal rates as the rates they come from (the writer says why).
    const shown = (clock: escapement.Clock) => {
      const { escapement_s_day: escape, heavier_s_day: heavier, ...rest } = escapement.figures(clock);
      const gain = rest.gain_s_day;
      expect(escape).toBe(gain === null || rest.circular_s_day === null ? null : gain - rest.circular_s_day);
      return { ...rest, heavier_gain_s_day: heavier === null || gain === null ? null : gain + heavier };
    };
    const sets = c.sets.map((k) => {
      const clock = k.clock as escapement.Clock;
      let s = escapement.start();
      const events: escapement.ClockEvent[] = [];
      const states: escapement.State[] = [];
      for (let i = 0; i < 1200; i++) {
        const [next, happened] = escapement.advance(clock, s);
        s = next;
        events.push(...happened);
        if (i % 50 === 0) states.push(s);
      }
      const beat = escapement.beatJ(clock);
      const guess = escapement.averagedRad(clock.q, beat);
      const place = escapement.placeRad(clock);
      const speed = escapement.OMEGA0 * Math.sqrt(2 * Math.max(0.0, Math.cos(place) - Math.cos(guess)));
      const maps = beat > 0 && speed > 0 ? [speed, speed * 1.2].map((w) => escapement.beatMap(clock, beat, w)) : [];
      return {
        clock,
        figures: shown(clock),
        run: { events, states, end: s },
        maps,
        swings: k.swings.map(([r, t]) => [r, t, escapement.swingAt(clock, r, t)]),
        settles: k.settles.map(([r]) => [r, escapement.settleS(clock, r as number)]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => escapement.figures({ ...page, weight_kg: 0.1 })).toThrow(/0.5 to 20 kg/);
    expect(() => escapement.figures({ ...page, kind: "verge" as escapement.Kind })).toThrow(/deadbeat or the anchor/);
    expect(() => escapement.figures({ ...page, place_deg: 3 })).toThrow(/before or after the middle/);
    expect(() => escapement.figures({ ...page, q: 100 })).toThrow(/quality factor/);
    expect(() => escapement.advance(page, escapement.start(), 0.01)).toThrow(/at most 5 ms/);
    expect(() => escapement.start(90)).toThrow(/less than 90°/);
    expect(() => escapement.swingAt(page, 0.1, -1)).toThrow(/naught or more/);
  });
});

describe("the stone on a film of water's port (stone)", () => {
  const c = cases.stone;

  it("keeps the engine's constants: granite, water, the push, the bounds", () => {
    expectEngineConstants([stone, shared], c.constants);
  });

  it("answers every stone's figures, pressures, spins and courses as the engine does", () => {
    const sets = c.sets.map((k) => {
      const s = k.stone as stone.Stone;
      return {
        stone: s,
        figures: stone.figures(s),
        pressures: k.pressures.map(([r]) => [r, stone.pressurePa(s, r)]),
        holds: k.holds.map(([v]) => [v, stone.holdN(s, v as number)]),
        spins: k.spins.map(([o, p, t]) => [o, p, t, stone.spin(s, o as number, p as boolean, t as number)]),
        courses: k.courses.map(([o, t]) => [o, t, stone.course(s, o as number, stone.PUSH_S, t as number)]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: stone.Stone = { mass_kg: 8000, radius_m: 0.5, pocket: 0.53, flow_l_min: 20, force_n: 100 };
    expect(() => stone.figures({ ...page, mass_kg: 100 })).toThrow(/500 kg to 30 tonnes/);
    expect(() => stone.figures({ ...page, radius_m: Number.NaN })).toThrow(/0\.2 to 1\.5 m/);
    expect(() => stone.figures({ ...page, pocket: 1 })).toThrow(/nine tenths/);
    expect(() => stone.figures({ ...page, flow_l_min: -1 })).toThrow(/naught to 120 L\/min/);
    expect(() => stone.figures({ ...page, force_n: 2000 })).toThrow(/naught to 1000 N/);
    expect(() => stone.pressurePa(page, 0.6)).toThrow(/naught to its radius/);
    expect(() => stone.spin(page, -1, false, 1)).toThrow(/one way/);
    expect(() => stone.spin(page, 0, false, -1)).toThrow(/seconds on/);
    expect(() => stone.course(page, 0, -1, 1)).toThrow(/push lasts/);
    expect(() => stone.holdN(page, -1)).toThrow(/rim moves one way/);
  });
});

describe("the pump without a motor's port (ram)", () => {
  const c = cases.ram;

  it("keeps the engine's constants: the water, the steel, the friction, the bounds, the phases", () => {
    expectEngineConstants([ram, shared], c.constants);
  });

  it("answers every ram's figures, rises, beats and moments as the engine does", () => {
    const sets = c.sets.map((k) => {
      const r = k.ram as ram.Ram;
      const first = ram.figures(r).beats ? ram.beat(r, 0) : null;
      return {
        ram: r,
        figures: ram.figures(r),
        rises: k.rises.map(([s, t]) => [s, t, ram.rise(r, (s as number) * r.closing_m_s, t as number)]),
        beats: first ? [first, ram.beat(r, first.next_m_s)] : [],
        moments: k.moments.map(([t]) => [t, ram.moment(r, t as number)]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: ram.Ram = { supply_m: 3, delivery_m: 35, length_m: 11.9, diameter_m: 0.038, closing_m_s: 1.2 };
    expect(() => ram.figures({ ...page, supply_m: 0.1 })).toThrow(/0\.2 to 10 m/);
    expect(() => ram.figures({ ...page, delivery_m: 600 })).toThrow(/1 to 500 m/);
    expect(() => ram.figures({ ...page, delivery_m: 3.4 })).toThrow(/half a metre above the source/);
    expect(() => ram.figures({ ...page, length_m: 0.5 })).toThrow(/1 to 100 m long/);
    expect(() => ram.figures({ ...page, diameter_m: 0.3 })).toThrow(/1 to 20 cm wide/);
    expect(() => ram.figures({ ...page, closing_m_s: Number.NaN })).toThrow(/0\.1 to 4 m\/s/);
    expect(() => ram.rise(page, 0.5, 1)).toThrow(/back flow/);
    expect(() => ram.rise(page, 0, -1)).toThrow(/seconds on/);
    expect(() => ram.moment(page, Number.POSITIVE_INFINITY)).toThrow(/seconds on/);
    expect(() => ram.beat({ ...page, closing_m_s: 2.2 }, 0)).toThrow(/never shuts/);
  });
});

describe("sticks standing in the air's port (tensegrity)", () => {
  const c = cases.tensegrity;
  const rad = (deg: number) => deg * (Math.PI / 180);

  it("keeps the engine's constants: Burkhardt's model, the line, the dowels, the members, the bounds", () => {
    expectEngineConstants([tensegrity], c.constants);
  });

  it("answers every prism's strings, shapes, corners, rests and figures as the engine does", () => {
    const sets = c.sets.map((k) => {
      const p = k.prism as tensegrity.Prism;
      const r0 = tensegrity.radiusM(p);
      const held = k.shapes.map((s) => tensegrity.shape(p, s.twist_deg));
      return {
        prism: p,
        sides: k.sides.map(([d]) => [d, tensegrity.sideM(p, r0, rad(d)), tensegrity.heightM(p, r0, rad(d))]),
        shapes: held,
        corners: held.filter((_, i) => i % 3 === 0).map(tensegrity.corners),
        gaps: held.map(tensegrity.strutGapM),
        let_go: k.let_go.map(([d]) => [d, tensegrity.letGo(p, d)]),
        free: tensegrity.freeRangeDeg(p),
        figures: tensegrity.figures(p),
        held_figures: tensegrity.figures(p, 130),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: tensegrity.Prism = { strut_m: tensegrity.STRUT_M, end_m: tensegrity.END_M, tighten_m: 0.001 };
    expect(() => tensegrity.figures({ ...page, strut_m: 0.05 })).toThrow(/10 to 40 cm/);
    expect(() => tensegrity.figures({ ...page, end_m: 0.2 })).toThrow(/4 to 15 cm/);
    expect(() => tensegrity.figures({ ...page, strut_m: 0.1, end_m: 0.1 })).toThrow(/1\.4 times/);
    expect(() => tensegrity.figures({ ...page, tighten_m: Number.NaN })).toThrow(/1 cm longer to 5 mm shorter/);
    expect(() => tensegrity.shape(page, 175)).toThrow(/90° to 170°/);
    expect(() => tensegrity.figures(page, 80)).toThrow(/90° to 170°/);
  });
});

describe("music through the bone's port (bone)", () => {
  const c = cases.bone;

  it("keeps the engine's constants: the air, the impedances, the two ISO tables, the skull, the plug, the bounds", () => {
    expectEngineConstants([bone], c.constants, ["START_PATH"]);
  });

  it("reads the tables, the impedance and the occlusion at every tone as the engine does", () => {
    const tables = c.tables.map(([f]) => [
      f,
      bone.retflDb(f),
      bone.airThresholdDb(f),
      bone.skullNsM(f),
      bone.occlusionDb(f),
    ]);
    expect(differences(c.tables, tables)).toEqual([]);
    const passed = c.transmissions.map(([z1, z2]) => [z1, z2, bone.transmission(z1, z2)]);
    expect(differences(c.transmissions, passed)).toEqual([]);
  });

  it("answers every rod's motion, pressure, power, force and figures by each path as the engine does", () => {
    const sets = c.sets.map((k) => {
      const rod = k.rod as bone.Rod;
      return {
        rod,
        velocity_m_s: bone.velocityMS(rod),
        pressure_pa: bone.pressurePa(rod),
        power_w: bone.powerW(rod),
        force_n: bone.forceN(rod),
        figures: Object.fromEntries(bone.PATHS.map((path) => [path, bone.figures(rod, path)])),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: bone.Rod = { frequency_hz: 500, amplitude_nm: 100, diameter_mm: 8, distance_m: 0.3 };
    expect(() => bone.figures({ ...page, frequency_hz: 100 }, "air")).toThrow(/250 to 4000 Hz/);
    expect(() => bone.figures({ ...page, amplitude_nm: 0 }, "air")).toThrow(/moves/);
    expect(() => bone.figures({ ...page, diameter_mm: 20 }, "air")).toThrow(/across/);
    expect(() => bone.figures({ ...page, distance_m: Number.NaN }, "air")).toThrow(/from the rod/);
    expect(() => bone.figures(page, "elbow" as bone.Path)).toThrow(/a path is one of/);
    expect(() => bone.retflDb(5000)).toThrow(/tables are read/);
    expect(() => bone.transmission(0, 1)).toThrow(/more than naught/);
  });
});

describe("the grease spot between two lamps' port (photometer)", () => {
  const c = cases.photometer;

  it("keeps the engine's lamps, paper and eye, and sheets as the engine does", () => {
    expectEngineConstants([photometer], c.constants);
    expect(differences(c.paper, photometer.paper())).toEqual([]);
    const sheets = c.sheets.map(([s, k]) => [s, k, ...Object.values(photometer.sheet(s, k))]);
    expect(differences(c.sheets, sheets)).toEqual([]);
  });

  it("shows the spot, its nulls and the eye's band as the engine does", () => {
    const plain = photometer.paper();
    const contrasts = c.contrasts.map(([front, back, g]) => [
      front,
      back,
      g,
      photometer.contrast(front, back, plain, photometer.spot(g)),
    ]);
    expect(differences(c.contrasts, contrasts)).toEqual([]);
    const nulls = c.nulls.map(([g]) => [g, photometer.nullRatio(plain, photometer.spot(g as number))]);
    expect(differences(c.nulls, nulls)).toEqual([]);
    const finiteOrNull = (x: number) => (Number.isFinite(x) ? x : null);
    const bands = c.bands.map(([g, t]) => [
      g,
      t,
      ...photometer.band(plain, photometer.spot(g as number), t as number).map(finiteOrNull),
    ]);
    expect(differences(c.bands, bands)).toEqual([]);
  });

  it.each(c.sets.map((k, i) => [i, k] as const))("works out bench %i as the engine does", (_i, k) => {
    const bench = k.bench as photometer.Bench;
    const sweep = k.sweep.map(([x]) => {
      const f = photometer.figures({ ...bench, position_m: x });
      return [x, f.contrast_left, f.contrast_right];
    });
    const port = {
      bench,
      ratio: photometer.ratio(bench),
      balance_m: photometer.positionFor(bench, 1),
      figures: photometer.figures(bench),
      sweep,
    };
    expect(differences(k, port)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: photometer.Bench = {
      left: "bulb25",
      right: "bulb25",
      length_m: 1.2,
      position_m: 0.4,
      open_share: 1,
      grease: 0.2,
      threshold: 0.01,
    };
    expect(() => photometer.figures({ ...page, left: "sun" as photometer.Lamp })).toThrow(/a lamp is one of/);
    expect(() => photometer.figures({ ...page, length_m: 0.2, position_m: 0.1 })).toThrow(/0.5 to 5 m/);
    expect(() => photometer.figures({ ...page, position_m: 1.195 })).toThrow(/a centimetre from either lamp/);
    expect(() => photometer.figures({ ...page, open_share: 0 })).toThrow(/open/);
    expect(() => photometer.figures({ ...page, grease: 1.5 })).toThrow(/scattering/);
    expect(() => photometer.figures({ ...page, threshold: Number.NaN })).toThrow(/threshold/);
    expect(() => photometer.sheet(0, 0.1)).toThrow(/scatters more than naught/);
    expect(() => photometer.illuminanceLx(1, 0)).toThrow(/candelas/);
    expect(() => photometer.contrast(0, 0, photometer.paper(), photometer.spot(0.2))).toThrow(/lit from one side/);
    expect(() => photometer.positionFor(page, -1)).toThrow(/ratio of light/);
    expect(() => photometer.band(photometer.paper(), photometer.spot(0.2), 0)).toThrow(/threshold is more/);
  });
});

describe("the jump in the sink's port (jump)", () => {
  const c = cases.jump;

  it("keeps the engine's constants: gravity, Watson's c and its shares, the liquids, the bounds, the search", () => {
    expectEngineConstants([jump], c.constants);
  });

  it("answers every sink's figures, film, push and travel times as the engine does", () => {
    const sets = c.sets.map((k) => {
      const s = k.sink as jump.Sink;
      const w = jump.worked(s);
      return {
        sink: s,
        figures: jump.figures(s),
        film: k.film.map(([r]) => [r, jump.film(s, r as number)]),
        push: k.push.map(([r]) => [r, jump.pushM3S2(s, r, true), jump.pushM3S2(s, r, false)]),
        travel: k.travel.map(([r]) => [r, jump.travelWorkedS(w, r)]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: jump.Sink = {
      flow_l_min: 3,
      nozzle_m: 0.004,
      fall_m: 0.2,
      liquid: "water",
      edge: "open",
      depth_m: 0.006,
    };
    expect(() => jump.figures({ ...page, flow_l_min: 0.2 })).toThrow(/0\.5 to 10 L\/min/);
    expect(() => jump.figures({ ...page, nozzle_m: Number.NaN })).toThrow(/1 to 8 mm/);
    expect(() => jump.figures({ ...page, fall_m: -0.1 })).toThrow(/50 cm/);
    expect(() => jump.figures({ ...page, liquid: "honey" as jump.Liquid })).toThrow(/water, soapy/);
    expect(() => jump.figures({ ...page, edge: "weir" as jump.Edge })).toThrow(/open or a wall/);
    expect(() => jump.figures({ ...page, depth_m: 0.1 })).toThrow(/0\.5 to 50 mm/);
    expect(() => jump.film(page, 0.001)).toThrow(/jet's radius/);
    expect(() => jump.pushM3S2(page, 0)).toThrow(/positive radius/);
    expect(() => jump.travelWorkedS(jump.worked(page), Number.POSITIVE_INFINITY)).toThrow(/jet's radius/);
  });
});

describe("the prism goggles' port (goggles)", () => {
  const c = cases.goggles;

  it("keeps the engine's constants: the learning, the scatter, the ring, the bounds", () => {
    // The start comes with the defaults, not the port.
    expectEngineConstants([goggles], c.constants, ["START_WORN", "START_SEED"]);
    expect(differences(c.clear_m, goggles.clearM())).toEqual([]);
    expect(differences(c.ratio, goggles.ratio())).toEqual([]);
    expect(differences(c.halving, goggles.halving())).toEqual([]);
  });

  it("turns the light, sets a miss aside, settles it and looks ahead as the engine does", () => {
    const deviations = c.deviations.map(([p]) => [p, goggles.deviationDeg(p), goggles.apexDeg(p)]);
    expect(differences(c.deviations, deviations)).toEqual([]);
    const asides = c.asides.map(([a, d]) => [a, d, goggles.asideM(a, d)]);
    expect(differences(c.asides, asides)).toEqual([]);
    const settled = c.settled.map(([a]) => [a, goggles.settledDeg(a)]);
    expect(differences(c.settled, settled)).toEqual([]);
    const expected = c.expected.map(([a, k, n]) => [a, k, n, goggles.expectedDeg(a, k, n)]);
    expect(differences(c.expected, expected)).toEqual([]);
  });

  it("answers every pair of goggles' figures and seeded throws as the engine does", () => {
    const sets = c.sets.map((k) => {
      const g = k.goggles as goggles.Goggles;
      return {
        goggles: g,
        figures: goggles.figures(g),
        runs: k.runs.map((r) => {
          const run = goggles.throws(g, r.worn, r.seed);
          return {
            worn: r.worn,
            seed: r.seed,
            throws: r.throws.map(([i]) => [i, run.throws[i as number]]),
            correction_deg: run.correction_deg,
          };
        }),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: goggles.Goggles = { dioptres: 30, distance_m: 2 };
    expect(() => goggles.checkGoggles({ ...page, dioptres: -1 })).toThrow(/naught to 100 prism dioptres/);
    expect(() => goggles.checkGoggles({ ...page, distance_m: 11 })).toThrow(/0\.5 to 10 m away/);
    expect(() => goggles.deviationDeg(Number.NaN)).toThrow(/prism dioptres/);
    expect(() => goggles.asideM(90, 2)).toThrow(/less than a right angle/);
    expect(() => goggles.settledDeg(Infinity)).toThrow(/less than a right angle/);
    expect(() => goggles.expectedDeg(10, 0, 1.5)).toThrow(/whole throws/);
    expect(() => goggles.throws(page, [true], -1)).toThrow(/a seed is a whole number/);
    expect(() => goggles.throws(page, [true], 2 ** 32)).toThrow(/a seed is a whole number/);
    const many = Array.from({ length: 1001 }, () => true);
    expect(() => goggles.throws(page, many, 1)).toThrow(/at most 1000 throws/);
    expect(() => goggles.ringThrow({ ...page, distance_m: 0.1 })).toThrow(/0\.5 to 10 m away/);
  });
});

describe("one wire, two shapes' port (cylinder)", () => {
  const c = cases.cylinder;

  it("keeps the engine's constants: the outlines, the star's inner corners, the steps, the bounds", () => {
    // The start comes with the defaults, not the port.
    expectEngineConstants([cylinder], c.constants, ["START_AROUND_DEG", "START_UP_DEG"]);
  });

  it("answers every outline's corners, length and distances as the engine does", () => {
    const outlines = c.outlines.map((k) => {
      const shape = k.shape as cylinder.Shape;
      return {
        ...k,
        corners: cylinder.corners(shape, k.width_m),
        perimeter_m: cylinder.perimeterM(shape, k.width_m),
        radii: k.radii.map(([phi]) => [phi, cylinder.outlineM(shape, k.width_m, phi)]),
      };
    });
    expect(differences(c.outlines, outlines)).toEqual([]);
  });

  it("answers every wire's figures, points, eyes, views and pictures as the engine does", () => {
    // At an eye point a miss is rounding alone, some 10⁻¹⁶ m either way: naught on both sides.
    const settled = <V extends { front_miss_m: number; back_miss_m: number }>(v: V): V => ({
      ...v,
      front_miss_m: v.front_miss_m < 1e-12 ? 0 : v.front_miss_m,
      back_miss_m: v.back_miss_m < 1e-12 ? 0 : v.back_miss_m,
    });
    const engine = c.wires.map((k) => ({ ...k, views: k.views.map((v) => ({ ...v, view: settled(v.view) })) }));
    const wires = c.wires.map((k) => {
      const w = k.wire as cylinder.Wire;
      const points = cylinder.wire(w);
      return {
        wire: w,
        figures: cylinder.figures(w),
        points: k.points.map(([i]) => [i, points[i as number]]),
        views: k.views.map((v) => {
          const picture = cylinder.picture(w, v.around_deg, v.up_deg);
          return {
            around_deg: v.around_deg,
            up_deg: v.up_deg,
            eye: cylinder.eye(w, v.around_deg, v.up_deg),
            view: settled(cylinder.view(w, v.around_deg, v.up_deg)),
            picture: v.picture.map(([i]) => [i, picture[i as number]]),
          };
        }),
      };
    });
    expect(differences(engine, wires)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: cylinder.Wire = { front: "square", back: "circle", front_m: 0.3, back_m: 0.3, eye_m: 1 };
    expect(() => cylinder.wire({ ...page, front: "heart" as cylinder.Shape })).toThrow(/a square, a circle/);
    expect(() => cylinder.wire({ ...page, back_m: 0.5 })).toThrow(/5 to 40 cm/);
    expect(() => cylinder.wire({ ...page, front_m: Number.NaN })).toThrow(/5 to 40 cm/);
    expect(() => cylinder.wire({ ...page, eye_m: 0.3 })).toThrow(/0\.4 to 4 m/);
    expect(() => cylinder.eye(page, 400, 0)).toThrow(/once round/);
    expect(() => cylinder.eye(page, 0, -61)).toThrow(/60° up or down/);
    expect(() => cylinder.image([0, 0, -1], [0, 0, -2])).toThrow(/not in front of the eye/);
    expect(() => cylinder.corners("heart" as cylinder.Shape, 0.3)).toThrow(/a square, a circle/);
  });
});

describe("the rings under the lens' port (rings)", () => {
  const c = cases.rings;

  it("keeps the engine's constants, the beat, the lines' colours and the Airy distribution", () => {
    expectEngineConstants([rings], c.constants);
    expect(differences(c.beat_rings, rings.beatRings())).toEqual([]);
    expect(differences(c.washout_path_m, rings.washoutPathM())).toEqual([]);
    const lineColours = c.line_colours.map(([nm]) => [nm, rings.lineColour(nm as number)]);
    expect(differences(c.line_colours, lineColours)).toEqual([]);
    const airy = c.reflectance.map(([r1, r2, p]) => [r1, r2, p, rings.reflectance(r1, r2, p)]);
    expect(differences(c.reflectance, airy)).toEqual([]);
  });

  it("answers every setting's figures, gaps, light, contrast and dark rings as the engine does", () => {
    const sets = c.sets.map((k) => {
      const r = k.rings as rings.Rings;
      const dark = r.light !== "white";
      return {
        rings: r,
        figures: rings.figures(r),
        amplitudes: rings.amplitudes(r),
        extremes: rings.extremes(r),
        centre_dark: rings.centreDark(r),
        span_m: rings.spanM(r),
        mean_nm: rings.meanNm(r),
        lines: rings.lines(r),
        gaps: k.gaps.map(([x, y]) => [x, y, rings.gapM(r, x, y)]),
        colours: k.colours.map(([t]) => [t, rings.colour(r, t as number)]),
        shares: k.shares.map(([t, nm]) => [t, nm, rings.share(r, t, nm)]),
        visibility: k.visibility.map(([p]) => [p, rings.visibility(r, p)]),
        dark_gaps: dark ? k.dark_gaps.map(([m]) => [m, rings.darkGapM(r, m)]) : [],
        between: dark ? k.between.map(([lo, hi]) => [lo, hi, rings.darkRingsBetween(r, lo, hi)]) : [],
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.sets[0].rings as rings.Rings;
    expect(() => rings.figures({ ...page, light: "candle" as rings.Light })).toThrow(/the light is one of/);
    expect(() => rings.figures({ ...page, gap: "honey" as rings.Gap })).toThrow(/the gap's filling/);
    expect(() => rings.figures({ ...page, mono_nm: 200 })).toThrow(/380 to 780 nm/);
    expect(() => rings.figures({ ...page, radius_m: Number.NaN })).toThrow(/0\.1 to 100 m/);
    expect(() => rings.figures({ ...page, hollow_um: 11 })).toThrow(/naught to 10 µm/);
    expect(() => rings.figures({ ...page, field_mm: 0 })).toThrow(/0\.1 to 50 mm/);
    expect(() => rings.share(page, -1e-9, 589)).toThrow(/naught or more/);
    expect(() => rings.visibility(page, Number.POSITIVE_INFINITY)).toThrow(/naught or more/);
    expect(() => rings.darkGapM({ ...page, light: "white" }, 1)).toThrow(/coloured, not dark/);
    expect(() => rings.darkGapM({ ...page, seen: "below" }, 0)).toThrow(/naught-th/);
    expect(() => rings.ringRadiusM({ ...page, glass: "flat" }, 1)).toThrow(/only a lens/);
    expect(() => rings.darkRingsBetween(page, 2e-6, 1e-6)).toThrow(/runs up from naught/);
  });
});

describe("the magnet that turns light's port (faraday)", () => {
  const c = cases.faraday;

  it("keeps the engine's constants: the coil, the samples, the colours, the bounds", () => {
    expectEngineConstants([faraday], c.constants, ["START_CURRENT_A", "START_ON"]);
  });

  it("answers the samples' constants, the coil's field, its sums, the turns there and back as the engine does", () => {
    const verdets = c.verdets.map(([s, nm]) => [s, nm, faraday.verdetRadTM(s as faraday.Sample, nm as number)]);
    expect(differences(c.verdets, verdets)).toEqual([]);
    const fields = c.fields.map(([i, z]) => [i, z, faraday.axisFieldT(i, z)]);
    expect(differences(c.fields, fields)).toEqual([]);
    const paths = c.paths.map(([i, a, b]) => [i, a, b, faraday.fieldPathTM(i, a, b)]);
    expect(differences(c.paths, paths)).toEqual([]);
    const trips = c.round_trips.map(([f, n]) => [f, n, faraday.roundTripRad(f, n)]);
    expect(differences(c.round_trips, trips)).toEqual([]);
    const lines = c.lines.map(([nm]) => [nm, faraday.lineRgb(nm as number)]);
    expect(differences(c.lines, lines)).toEqual([]);
    const lengths = c.lengths.map(([s, nm, b, t]) => [
      s,
      nm,
      b,
      t,
      faraday.lengthForM(s as faraday.Sample, nm as number, b as number, t as number),
    ]);
    expect(differences(c.lengths, lengths)).toEqual([]);
  });

  it("answers every setup's figures, spectrum, turns and brightness over the analyser as the engine does", () => {
    const sets = c.sets.map((k) => {
      const setup = k.setup as faraday.Setup;
      return {
        setup,
        figures: faraday.figures(setup),
        spectrum: faraday.spectrum(setup),
        rotations: k.rotations.map(([nm]) => [nm, faraday.rotationRad(setup, nm)]),
        brightness: k.brightness.map(([a]) => [a, faraday.brightness({ ...setup, analyser_deg: a })]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: faraday.Setup = {
      sample: "water",
      length_m: 0.3,
      current_a: 10,
      analyser_deg: 90,
      light: "white",
      nm: 589,
      passes: 1,
    };
    expect(() => faraday.figures({ ...page, sample: "sugar" as faraday.Sample })).toThrow(/water, flint glass/);
    expect(() => faraday.figures({ ...page, length_m: 0.31 })).toThrow(/1 mm to 30 cm/);
    expect(() => faraday.figures({ ...page, current_a: Number.NaN })).toThrow(/at most 100 A/);
    expect(() => faraday.figures({ ...page, analyser_deg: 400 })).toThrow(/whole turn/);
    expect(() => faraday.figures({ ...page, light: "laser" as faraday.Light })).toThrow(/white or a single line/);
    expect(() => faraday.figures({ ...page, nm: 300 })).toThrow(/380 to 780 nm/);
    expect(() => faraday.figures({ ...page, passes: 3 as 1 })).toThrow(/once, or there and back/);
    expect(() => faraday.verdetRadTM("oil" as faraday.Sample, 500)).toThrow(/water, flint glass/);
    expect(() => faraday.lengthForM("garnet", 633, 0, 1)).toThrow(/more than naught/);
    expect(() => faraday.lineRgb(900)).toThrow(/380 to 780 nm/);
  });
});

describe("when does the spark jump?'s port (spark)", () => {
  const c = cases.spark;
  const g = (name: string) => name as spark.GasName;

  it("keeps the engine's constants: the gases, the units, Paschen's air, the pump, the bounds", () => {
    expectEngineConstants([spark], c.constants);
  });

  it("answers every gas's law, its least voltage, its wall and the supplies' windows as the engine does", () => {
    const measured = c.measured.map(([name]) => [name, spark.measuredLeastPd(g(name as string))]);
    expect(differences(c.measured, measured)).toEqual([]);
    const laws = c.laws.map((k) => ({
      gas: k.gas,
      gamma: k.gamma,
      needed: spark.needed(k.gamma),
      least_pd: spark.leastPd(g(k.gas), k.gamma),
      least_v: spark.leastV(g(k.gas), k.gamma),
      wall_pd: spark.wallPd(g(k.gas), k.gamma),
      breakdowns: k.breakdowns.map(([pd]) => [pd, spark.breakdownV(g(k.gas), k.gamma, pd as number)]),
      windows: k.windows.map(([v]) => [v, spark.windowPd(g(k.gas), k.gamma, v as number)]),
    }));
    expect(differences(c.laws, laws)).toEqual([]);
    const ions = c.ionizations.map(([name, pd, v]) => [name, pd, v, spark.ionizations(g(name as string), +pd, +v)]);
    expect(differences(c.ionizations, ions)).toEqual([]);
    const fits = c.fitted.map(([name, ep]) => [name, ep, spark.fitted(g(name as string), ep as number)]);
    expect(differences(c.fitted, fits)).toEqual([]);
  });

  it("answers the pump, Paschen's own air and every tube's figures as the engine does", () => {
    const pumped = c.pumped.map(([p, t]) => [p, t, spark.pumpedPa(p, t)]);
    expect(differences(c.pumped, pumped)).toEqual([]);
    expect(differences(c.paschen_1889, spark.paschen1889())).toEqual([]);
    const sets = c.sets.map((k) => {
      const tube = k.tube as spark.Tube;
      return { tube, figures: spark.figures(tube) };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: spark.Tube = { gas: "air", gap_m: 0.01, pressure_pa: 101_325, gamma: 0.01, supply_v: 1000 };
    expect(() => spark.figures({ ...page, gas: "neon" as spark.GasName })).toThrow(/air, nitrogen, argon/);
    expect(() => spark.figures({ ...page, gap_m: 2 })).toThrow(/10 µm to 1 m/);
    expect(() => spark.figures({ ...page, pressure_pa: Number.NaN })).toThrow(/0.01 Pa to 10 bar/);
    expect(() => spark.figures({ ...page, gamma: 0 })).toThrow(/10⁻⁶ to 1 electron/);
    expect(() => spark.figures({ ...page, supply_v: 2e7 })).toThrow(/1 V to 10 MV/);
    expect(() => spark.breakdownV("air", 0.01, 0)).toThrow(/positive product/);
    expect(() => spark.pumpedPa(101_325, -1)).toThrow(/naught or more seconds/);
    expect(() => spark.pumpedPa(2e6, 1)).toThrow(/0.01 Pa to 10 bar/);
  });
});

describe("the pumped pendulum's port (pumping)", () => {
  const c = cases.pumping;
  const page: pumping.Rope = { length_m: 2, pull: 0.05, start_deg: 10, friction: true, timing_deg: 0 };
  const RUN_S = 12;

  it("keeps the engine's constants and runs every rope as the engine does", () => {
    // Who pulls as the page opens comes with the defaults.
    expectEngineConstants([pumping], c.constants, ["START_HAND"]);
    expect(differences(c.threshold, pumping.thresholdPull())).toEqual([]);
    const sets = c.sets.map((k) => {
      const rope = k.rope as pumping.Rope;
      return { rope, figures: pumping.figures(rope), run: pumping.run(rope, RUN_S) };
    });
    expect(differences(c.sets, sets)).toEqual([]);
    expect(differences(c.idle, pumping.run(page, RUN_S, false))).toEqual([]);
  });

  it("jumps, steps and gains as the engine does", () => {
    const jumps = c.jumps.map((k) => {
      const s = k.state as pumping.State;
      return {
        state: s,
        pulled: pumping.pullIn(page, s),
        let_out: pumping.letOut(page, s),
        tension: pumping.tension(page, s),
        energy_j_kg: pumping.energyJKg(page, s),
      };
    });
    expect(differences(c.jumps, jumps)).toEqual([]);
    const near: pumping.State = { t_s: 0.7, theta_rad: 0.0004, omega_rad_s: -0.38, short: false, work_j_kg: 0 };
    const steps = c.steps.map(([h, auto]) => [h, auto, pumping.advance(page, near, h as number, auto as boolean)]);
    expect(differences(c.steps, steps)).toEqual([]);
    const gains = c.gains.map(([r, d]) => {
      const rope = r as pumping.Rope;
      return [rope, d, pumping.gainAt(rope, d as number), pumping.gainRule(rope, d as number)];
    });
    expect(differences(c.gains, gains)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => pumping.figures({ ...page, length_m: 0.4 })).toThrow(/0.5 to 25 m/);
    expect(() => pumping.figures({ ...page, pull: 0.3 })).toThrow(/quarter of the rope/);
    expect(() => pumping.start({ ...page, start_deg: 91 })).toThrow(/naught to 90°/);
    expect(() => pumping.start({ ...page, timing_deg: Number.NaN })).toThrow(/90° before and 90° after/);
    expect(() => pumping.advance(page, pumping.start(page), 0.003, true)).toThrow(/at most 2 ms/);
    expect(() => pumping.run(page, 0)).toThrow(/at most 300 s/);
  });
});

describe("the ball in the loop's port (loop)", () => {
  const c = cases.loop;
  const page: loop.Loop = { loop_m: 0.15, ball_m: 0.02, gap_m: 0, body: "solid", start_m: 0.36 };

  it("keeps the engine's constants, ratios and figures", () => {
    expectEngineConstants([loop], c.constants);
    const ratios = c.ratios.map(([body, share]) => [body, share, loop.leastRatio(body as loop.Body, share as number)]);
    expect(differences(c.ratios, ratios)).toEqual([]);
  });

  it("lays every track, runs every ball and places it as the engine does", () => {
    const sets = c.sets.map((k) => {
      const set = k.loop as loop.Loop;
      const course = loop.run(set);
      const track = loop.pieces(set);
      return {
        loop: set,
        figures: loop.figures(set),
        run: course,
        moments: k.moments.map(([t]) => [t, loop.moment(set, course, t as number)]),
        pushes: k.pushes.map(([phi]) => [phi, loop.normalG(set, phi)]),
        pieces: track,
        points: k.points.map(([s]) => [s, loop.point(track, s as number)]),
        bend_top_m: loop.bendTopM(set),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => loop.figures({ ...page, loop_m: 1.1 })).toThrow(/5 cm to 1 m/);
    expect(() => loop.figures({ ...page, ball_m: 0.07 })).toThrow(/four tenths/);
    expect(() => loop.figures({ ...page, gap_m: 0.019 })).toThrow(/nine tenths/);
    expect(() => loop.run({ ...page, body: "cube" as loop.Body })).toThrow(/solid, hollow, block/);
    expect(() => loop.run({ ...page, start_m: 0.01 })).toThrow(/above its bend/);
    expect(() => loop.leastRatio("solid", 0.95)).toThrow(/nine tenths/);
  });
});

describe("the racket that turns over's port (racket)", () => {
  const c = cases.racket;
  const page: racket.Throw = {
    shape: "racket",
    length_m: 0.2,
    width_m: 0.1,
    thickness_m: 0.04,
    axis: 2,
    spin_hz: 2,
    wobble_deg: 3,
  };

  it("keeps the engine's constants, boxes, turnings, paths and ideal flips", () => {
    expectEngineConstants([racket], c.constants);
    const cuboids = c.cuboids.map(([mass, sides]) => [mass, sides, racket.cuboid(mass as number, sides as number[])]);
    expect(differences(c.cuboids, cuboids)).toEqual([]);
    const turns = c.turns.map(([q, v]) => [q, v, racket.rotate(q as number[], v as number[])]);
    expect(differences(c.turns, turns)).toEqual([]);
    const m = racket.moments(page);
    const paths = c.paths.map(([towards]) => [towards, racket.polhode(m, towards as number[], 12)]);
    expect(differences(c.paths, paths)).toEqual([]);
    const shaped = (shape: string) => racket.moments({ ...page, shape: shape as racket.Shape });
    const ideal = c.ideal.map(([shape]) => [shape, racket.idealDeg(shaped(shape as string))]);
    expect(differences(c.ideal, ideal)).toEqual([]);
  });

  it("throws, steps and counts the flips of every throw as the engine does", () => {
    const sets = c.sets.map((k) => {
      const t = k.throw as racket.Throw;
      const m = racket.moments(t);
      const first = racket.start(t);
      let state = first;
      const states = k.states.map(([at]) => {
        state = racket.advanceTo(t, state, at as number);
        return [at, state, racket.energyDrift(t, state)];
      });
      return {
        throw: t,
        moments: m,
        start: first,
        figures: racket.figures(t),
        linear: racket.linearRate(t),
        elliptic: racket.elliptic(m, first.w),
        states,
        path: racket.polhode(
          m,
          [0, 1, 2].map((i) => m[i] * first.w[i]),
          24,
        ),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => racket.figures({ ...page, shape: "ball" as racket.Shape })).toThrow(/racket, a phone/);
    expect(() => racket.figures({ ...page, width_m: 0.2 })).toThrow(/longer than wide/);
    expect(() => racket.figures({ ...page, length_m: 0.6 })).toThrow(/1 to 50 cm/);
    expect(() => racket.figures({ ...page, thickness_m: Number.NaN })).toThrow(/lengths/);
    expect(() => racket.figures({ ...page, axis: 4 as racket.Axis })).toThrow(/axis 1, 2 or 3/);
    expect(() => racket.start({ ...page, spin_hz: 11 })).toThrow(/0.1 to 10 turns/);
    expect(() => racket.start({ ...page, wobble_deg: 0 })).toThrow(/0.0001° to 30°/);
    const later = racket.advanceTo(page, racket.start(page), 0.5);
    expect(() => racket.advanceTo(page, later, 0.4)).toThrow(/forwards/);
    expect(() => racket.advanceTo(page, racket.start(page), 601)).toThrow(/at most 600 s/);
    expect(() => racket.advanceTo(page, racket.start(page), Number.POSITIVE_INFINITY)).toThrow(/a moment/);
    expect(() => racket.polhode(racket.moments(page), [1, 0, 0], 2)).toThrow(/three points/);
    expect(() => racket.polhode(racket.moments(page), [0, 0, 0], 12)).toThrow(/through a direction/);
  });
});

describe("the tippe top's port (tippe)", () => {
  const c = cases.tippe;
  const page: tippe.Top = {
    radius_m: 0.025,
    mass_kg: 0.015,
    offset: 0.2,
    axial: 0.4,
    ratio: 1,
    friction: 0.3,
    spin_rad_s: 100,
    tilt_rad: 0.1,
  };

  it("keeps the engine's constants", () => {
    expectEngineConstants([tippe], c.constants);
  });

  it("spins, steps and ends every top, and sorts the kinds' edges, as the engine does", () => {
    const sets = c.sets.map((k) => {
      const top = k.top as tippe.Top;
      const r = tippe.run(top, k.duration_s, c.every_s);
      return {
        top,
        step_s: tippe.stepS(top),
        figures: tippe.figures(top),
        run: r,
        outcome: tippe.outcome(r),
        duration_s: k.duration_s,
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
    const edges = c.edges.map((k) => ({ top: k.top, figures: tippe.figures(k.top as tippe.Top) }));
    expect(differences(c.edges, edges)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => tippe.figures({ ...page, radius_m: 0.2 })).toThrow(/5 mm to 10 cm/);
    expect(() => tippe.figures({ ...page, mass_kg: 0 })).toThrow(/1 g to 1 kg/);
    expect(() => tippe.figures({ ...page, offset: 0.6 })).toThrow(/0.01 to 0.5 of the radius/);
    expect(() => tippe.figures({ ...page, axial: 1.5 })).toThrow(/0.1 to 1 times/);
    expect(() => tippe.figures({ ...page, ratio: 0.4 })).toThrow(/A\/C is 0.5 to 2/);
    expect(() => tippe.figures({ ...page, friction: 0 })).toThrow(/0.01 to 1/);
    expect(() => tippe.run({ ...page, spin_rad_s: -1 })).toThrow(/naught to 500 rad\/s/);
    expect(() => tippe.run({ ...page, tilt_rad: Number.NaN })).toThrow(/0.001 to 1 rad/);
    expect(() => tippe.run(page, 61)).toThrow(/at most 60 s/);
    expect(() => tippe.run(page, 1, 1e-5)).toThrow(/at most every step/);
  });
});

describe("two blocks counting π's port (blocks)", () => {
  const c = cases.blocks;
  const page: blocks.Blocks = { ratio: 100, speed_m_s: 0.5, restitution: 1 };

  it("keeps the engine's constants, angles, counts, thresholds and laps", () => {
    expectEngineConstants([blocks], c.constants);
    const ratios = c.ratios.map(([value]) => {
      const r = value as number;
      return [r, blocks.angleRad(r), blocks.formulaHits(r), blocks.collapseRestitution(r), blocks.collapses(r, 0.9)];
    });
    expect(differences(c.ratios, ratios)).toEqual([]);
    const laps = c.laps.map(([r, e]) => [r, e, blocks.lapRad(r as number, e as number)]);
    expect(differences(c.laps, laps)).toEqual([]);
  });

  it("steps every hit of every set of blocks and reads its figures as the engine does", () => {
    const sets = c.sets.map((k) => {
      const b = k.blocks as blocks.Blocks;
      const course = blocks.run(b);
      return { blocks: b, figures: blocks.figures(b, course), run: course };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("counts the hits for 100^N exactly, and as doubles would, as the engine does", () => {
    const digits = c.digits.map(([n]) => [
      n,
      String(blocks.digitsHits(n as number)),
      String(blocks.doublesHits(n as number)),
    ]);
    expect(differences(c.digits, digits)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => blocks.run({ ...page, ratio: 0.5 })).toThrow(/1 to 1e\+10 times as heavy/);
    expect(() => blocks.run({ ...page, speed_m_s: 0 })).toThrow(/0\.01 to 10 m\/s/);
    expect(() => blocks.run({ ...page, restitution: 1.1 })).toThrow(/0\.5 to all/);
    expect(() => blocks.lapRad(100, Number.NaN)).toThrow(/0\.5 to all/);
    expect(() => blocks.angleRad(Infinity)).toThrow(/times as heavy/);
    expect(() => blocks.digitsHits(-1)).toThrow(/whole N/);
    expect(() => blocks.doublesHits(101)).toThrow(/whole N/);
  });
});

describe("the rope round the bollard's port (capstan)", () => {
  const c = cases.capstan;
  const page: capstan.Bollard = {
    turns: 1,
    mu_static: 0.25,
    mu_kinetic: 0.23,
    load_n: 20_000,
    hand_n: 200,
    radius_m: 0.15,
  };

  it("keeps the engine's constants, pairs, factors a turn and the turns it takes", () => {
    expectEngineConstants([capstan], c.constants, ["START_PAIR"]);
    expect(differences(c.pairs, capstan.PAIRS)).toEqual([]);
    const perTurn = c.per_turn.map(([mu]) => [mu, capstan.perTurn(mu)]);
    expect(differences(c.per_turn, perTurn)).toEqual([]);
    const turns = c.turns_to.map(([load, hand, mu]) => [load, hand, mu, capstan.turnsTo(load, hand, mu)]);
    expect(differences(c.turns_to, turns)).toEqual([]);
  });

  it("answers every bollard's limits, motion, figures and tension along the rope as the engine does", () => {
    const motions: capstan.Motion[] = ["rest", "out", "in"];
    const sets = c.sets.map((k) => {
      const b = k.bollard as capstan.Bollard;
      const shown = motions.map((before) => [before, capstan.figures(b, before)] as const);
      const phi = capstan.angleRad(b);
      const along = (moving: capstan.Motion) =>
        Array.from({ length: 9 }, (_, i) => [(phi * i) / 8, capstan.tensionN(b, moving, (phi * i) / 8)]);
      return {
        bollard: b,
        limits: [capstan.holdN(b), capstan.catchN(b), capstan.haulN(b), capstan.keepN(b)],
        figures: shown,
        along: shown.map(([before, f]) => [before, along(f.moving)]),
      };
    });
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("goes on as it went: a running rope needs the catching pull, a hauled one stops below the keeping pull", () => {
    const three = { ...page, turns: 3, hand_n: 240 };
    expect(capstan.motion(three, "rest")).toBe("rest");
    expect(capstan.motion(three, "out")).toBe("out");
    expect(capstan.motion({ ...three, hand_n: 262 }, "out")).toBe("rest");
  });

  it("refuses what the engine refuses", () => {
    expect(() => capstan.figures({ ...page, turns: 11 }, "rest")).toThrow(/naught to 10 turns/);
    expect(() => capstan.figures({ ...page, mu_static: 0 }, "rest")).toThrow(/0\.01 to 1/);
    expect(() => capstan.figures({ ...page, mu_kinetic: 0.3 }, "rest")).toThrow(/at most the static/);
    expect(() => capstan.figures({ ...page, load_n: 0 }, "rest")).toThrow(/1 mN to 10 GN/);
    expect(() => capstan.figures({ ...page, hand_n: Number.NaN }, "rest")).toThrow(/1 mN to 10 GN/);
    expect(() => capstan.figures({ ...page, radius_m: 2 }, "rest")).toThrow(/5 mm to 1 m/);
    expect(() => capstan.figures(page, "up" as capstan.Motion)).toThrow(/rests, runs out or is hauled in/);
    expect(() => capstan.tensionN(page, "rest", 7)).toThrow(/between its two ends/);
    expect(() => capstan.turnsTo(0, 1, 0.2)).toThrow(/above naught/);
    expect(() => capstan.turnsTo(1, 1, 0)).toThrow(/coefficient is above naught/);
  });
});

describe("the plank, flat and on edge's port (girder)", () => {
  const c = cases.girder;
  const page: girder.Plank = {
    span_m: 3,
    width_m: 0.2,
    thickness_m: 0.03,
    section: "flat",
    material: "spruce",
    load_kg: 30,
    at: 0.5,
    own_weight: true,
  };

  it("keeps the engine's constants and materials", () => {
    expectEngineConstants([girder], c.constants);
    expect(differences(c.materials, girder.MATERIALS)).toEqual([]);
  });

  it("answers every plank's section, bend, moment, deepest point, breaking load and figures as the engine does", () => {
    const planks = c.planks.map((k) => {
      const p = k.plank as girder.Plank;
      const xs = [...Array.from({ length: 9 }, (_, i) => (p.span_m * i) / 8), girder.placeM(p)];
      return {
        plank: p,
        shape: girder.shape(p),
        along: xs.map((x) => [x, girder.sagM(p, x), girder.slope(p, x), girder.momentNm(p, x)]),
        deepest: girder.deepest(p),
        most_moment: girder.mostMoment(p),
        break_n: girder.breakN(p),
        figures: girder.figures(p),
      };
    });
    expect(differences(c.planks, planks)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => girder.figures({ ...page, span_m: 0.1 })).toThrow(/0\.2 to 20 m/);
    expect(() => girder.figures({ ...page, width_m: Number.NaN })).toThrow(/1 cm to 1 m wide/);
    expect(() => girder.figures({ ...page, thickness_m: 0.11 })).toThrow(/half its width/);
    expect(() => girder.figures({ ...page, section: "box" as girder.Section })).toThrow(/I-beam or a tube/);
    expect(() => girder.figures({ ...page, material: "glass" as girder.Material })).toThrow(/spruce, oak or steel/);
    expect(() => girder.figures({ ...page, load_kg: -1 })).toThrow(/naught to 10000 kg/);
    expect(() => girder.figures({ ...page, at: 1.5 })).toThrow(/between the two supports/);
    expect(() => girder.figures({ ...page, own_weight: 1 as unknown as boolean })).toThrow(/on or off/);
    expect(() => girder.sagM(page, 3.5)).toThrow(/between its supports/);
    expect(() => girder.momentNm(page, -0.1)).toThrow(/between its supports/);
  });
});

describe("the strip of two metals' port (bimetal)", () => {
  const c = cases.bimetal;
  const page: bimetal.Strip = {
    top: "steel",
    bottom: "brass",
    top_m: 0.0005,
    bottom_m: 0.0005,
    length_m: 0.1,
    temp_c: 20,
    gap_m: 0.003,
  };

  it("keeps the engine's constants and metals", () => {
    expectEngineConstants([bimetal], c.constants);
    expect(differences(c.materials, bimetal.MATERIALS)).toEqual([]);
  });

  it("answers every strip's bend, best, arc, tip, contact and figures as the engine does", () => {
    const strips = c.strips.map((k) => {
      const s = k.strip as bimetal.Strip;
      return {
        strip: s,
        bend: bimetal.bend(s),
        per_kelvin: bimetal.perKelvin(s),
        share_of_best: bimetal.shareOfBest(s),
        best_ratio: bimetal.bestRatio(s),
        points: k.points.map(([a]) => [a, ...bimetal.point(s, a)]),
        tip: bimetal.tip(s),
        switch_c: bimetal.switchC(s),
        figures: bimetal.figures(s),
      };
    });
    expect(differences(c.strips, strips)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => bimetal.figures({ ...page, top: "gold" as bimetal.Metal })).toThrow(/aluminium or invar/);
    expect(() => bimetal.figures({ ...page, bottom_m: 0.02 })).toThrow(/0\.01 mm to 10 mm/);
    expect(() => bimetal.figures({ ...page, top_m: Number.NaN })).toThrow(/0\.01 mm to 10 mm/);
    expect(() => bimetal.figures({ ...page, length_m: 3 })).toThrow(/1 mm to 2 m/);
    expect(() => bimetal.figures({ ...page, temp_c: 500 })).toThrow(/between −100 °C and 400 °C/);
    expect(() => bimetal.figures({ ...page, gap_m: 0 })).toThrow(/no further than the strip is long/);
    expect(() => bimetal.point(page, 0.2)).toThrow(/between the clamp and the tip/);
  });
});

describe("thrown or made up?'s port (runs)", () => {
  const c = cases.runs;

  it("keeps the engine's constants", () => {
    expectEngineConstants([runs], c.constants);
  });

  it("answers the longest run's and the switches' chances at every length and share as the engine does", () => {
    const longest = c.longest.map((k) => ({
      n: k.n,
      share: k.share,
      chances: runs.longestChances(k.n, k.share),
      mean: runs.meanLongest(k.n, k.share),
      below: k.below.map(([x]) => [x, runs.longestBelow(k.n, x, k.share)]),
    }));
    expect(differences(c.longest, longest)).toEqual([]);
    const switches = c.switches.map((k) => ({ n: k.n, share: k.share, chances: runs.switchChances(k.n, k.share) }));
    expect(differences(c.switches, switches)).toEqual([]);
  });

  it("measures every row, says where rows stand, and throws and counts rows as the engine does", () => {
    expect(
      differences(
        c.measures,
        c.measures.map((k) => ({ row: k.row, measures: runs.measure(k.row) })),
      ),
    ).toEqual([]);
    const standings = c.standings.map((k) => ({ at: k.at, standing: runs.standing(k.at[0], k.at[1], k.at[2]) }));
    expect(differences(c.standings, standings)).toEqual([]);
    const throws = c.throws.map((k) => ({ seed: k.seed, n: k.n, row: runs.throwRow(k.seed, k.n) }));
    expect(differences(c.throws, throws)).toEqual([]);
    const tallies = c.tallies.map((k) => ({ ...k, tally: runs.tally(k.seed, k.count, k.n) }));
    expect(differences(c.tallies, tallies)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => runs.longestChances(1001)).toThrow(/a row's length is a whole number from 0 to 1000/);
    expect(() => runs.longestBelow(10, -1)).toThrow(/a run is/);
    expect(() => runs.switchChances(10, 0.8)).toThrow(/a share of switches is 0.25 to 0.75/);
    expect(() => runs.switchChances(10, Number.NaN)).toThrow(/a share of switches/);
    expect(() => runs.measure("HTX")).toThrow(/each H or T/);
    expect(() => runs.standing(10, 11, 0)).toThrow(/a run is/);
    expect(() => runs.standing(10, 3, 10)).toThrow(/the switches/);
    expect(() => runs.throwRow(-1, 3)).toThrow(/a seed/);
    expect(() => runs.tally(0, 10_001, 3)).toThrow(/the rows/);
  });
});

describe("two losing games that win's port (parrondo)", () => {
  const c = cases.parrondo;
  const starts = ["START_EPSILON", "START_PATTERN", "START_ROUNDS", "START_PLAYERS", "START_SEED"];

  it("keeps the engine's constants, the coins' chances and the break-even shares", () => {
    expectEngineConstants([parrondo], c.constants, starts);
    const chances = c.chances.map(([game, r, eps]) => [
      game,
      r,
      eps,
      parrondo.chance(game as string, r as number, eps as number),
    ]);
    expect(differences(c.chances, chances)).toEqual([]);
    const evens = c.break_even.map(([eps]) => [eps, parrondo.breakEven(eps)]);
    expect(differences(c.break_even, evens)).toEqual([]);
  });

  it("follows every pattern's course, cycle and figures as the engine does", () => {
    const answered = c.sets.map((k) => {
      const g = k.games as parrondo.Games;
      const course = parrondo.course(g, k.rounds);
      return {
        games: k.games,
        rounds: k.rounds,
        course: k.course.map(([n]) => [n, course.means[n as number], course.shares[n as number]]),
        matrix: parrondo.cycleMatrix(g),
        figures: parrondo.figures(g, k.rounds),
      };
    });
    expect(differences(c.sets, answered)).toEqual([]);
  });

  it("plays every crowd round by round to the engine's means, capitals and shares", () => {
    const played = c.crowds.map((k) => {
      const g = k.games as parrondo.Games;
      let crowd = parrondo.crowdStart(k.players, k.seed);
      const means = [parrondo.crowdStats(crowd).mean];
      for (let n = 0; n < k.rounds; n++) {
        crowd = parrondo.crowdRound(crowd, g);
        means.push(parrondo.crowdStats(crowd).mean);
      }
      const { ahead, remainders } = parrondo.crowdStats(crowd);
      return { ...k, crowd: { means, finals: crowd.capitals, ahead, remainders } };
    });
    expect(differences(c.crowds, played)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: parrondo.Games = { epsilon: 0.005, pattern: "AABB" };
    expect(() => parrondo.figures({ ...page, epsilon: -0.001 }, 100)).toThrow(/naught to 0.1/);
    expect(() => parrondo.figures({ ...page, epsilon: Number.NaN }, 100)).toThrow(/naught to 0.1/);
    expect(() => parrondo.course({ ...page, pattern: "C" as parrondo.Pattern }, 10)).toThrow(/one of/);
    expect(() => parrondo.course(page, 1001)).toThrow(/whole rounds/);
    expect(() => parrondo.figures(page, 2.5)).toThrow(/whole rounds/);
    expect(() => parrondo.criticalEpsilon("AABB", -1)).toThrow(/whole rounds/);
    expect(() => parrondo.crowdStart(0, 1)).toThrow(/whole players/);
    expect(() => parrondo.crowdStart(10, -1)).toThrow(/seed/);
    expect(() => parrondo.chance("C", 0, 0)).toThrow(/a coin choosing/);
    let crowd = parrondo.crowdStart(1, 0);
    for (let n = 0; n < parrondo.MOST_ROUNDS; n++) crowd = parrondo.crowdRound(crowd, page);
    expect(() => parrondo.crowdRound(crowd, page)).toThrow(/whole rounds/);
  });
});

describe("the bottle organ's port (bottles)", () => {
  const c = cases.bottles;

  it("keeps the engine's constants, bottles and tunes, the neck's root, the notes and the formula's levels", () => {
    expectEngineConstants([bottles], c.constants);
    expect(differences(c.scale, bottles.SCALE)).toEqual([]);
    expect(differences(c.bottles, bottles.BOTTLES)).toEqual([]);
    expect(differences(c.melodies, bottles.MELODIES)).toEqual([]);
    expect(differences(c.fails_x, bottles.failsX())).toEqual([]);
    const neck = c.neck_x.map(([q]) => [q, bottles.neckX(q)]);
    const notes = c.notes.map(([hz]) => [hz, bottles.note(hz as number)]);
    const levels = c.formula_shares.map(([s]) => [s, bottles.formulaShare(s)]);
    const speeds = c.speeds.map(([t]) => [t, bottles.soundMS(t)]);
    expect(differences(c.neck_x, neck)).toEqual([]);
    expect(differences(c.notes, notes)).toEqual([]);
    expect(differences(c.formula_shares, levels)).toEqual([]);
    expect(differences(c.speeds, speeds)).toEqual([]);
    expect(bottles.neckX(Number.POSITIVE_INFINITY)).toBe(Math.PI / 2);
  });

  it("answers every bottle's figures at every level and its water for every tone as the engine does", () => {
    const answered = c.cases.map((k) => {
      const b = k.bottle as bottles.Bottle;
      return {
        bottle: b,
        figures: k.figures.map(([s]) => [s, bottles.figures(b, s as number)]),
        shares_for: k.shares_for.map(([hz]) => [hz, bottles.shareForHz(b, hz as number)]),
      };
    });
    expect(differences(c.cases, answered)).toEqual([]);
  });

  it("refuses the bottles, levels and tones the engine refuses", () => {
    const wine = bottles.bottle("wine");
    expect(() => bottles.figures({ ...wine, body_d_m: 0.01 }, 0)).toThrow(/2 to 30 cm across/);
    expect(() => bottles.figures({ ...wine, volume_m3: Number.NaN }, 0)).toThrow(/20 mL to 10 L/);
    expect(() => bottles.figures({ ...wine, body_d_m: 0.03, neck_d_m: 0.03 }, 0)).toThrow(/narrower than the body/);
    expect(() => bottles.figures({ ...wine, neck_l_m: -0.01 }, 0)).toThrow(/naught to 30 cm long/);
    expect(() => bottles.figures({ ...wine, air_c: 70 }, 0)).toThrow(/−30 to 60 °C/);
    expect(() => bottles.figures(wine, 1.01)).toThrow(/naught to all of the body/);
    expect(() => bottles.formulaHz(wine, 1)).toThrow(/no air left/);
    expect(() => bottles.bottle("barrel" as bottles.BottleName)).toThrow(/no bottle/);
    expect(() => bottles.neckX(-1)).toThrow(/naught or more/);
    expect(() => bottles.shareForHz(wine, 0)).toThrow(/above nothing/);
    expect(() => bottles.note(-1)).toThrow(/above nothing/);
    expect(() => bottles.cents(0, 1)).toThrow(/between two tones/);
    expect(() => bottles.formulaShare(25)).toThrow(/naught to two octaves/);
  });
});

describe("the prisoner's dilemma's port (dilemma)", () => {
  const c = cases.dilemma;
  const notPorted = ["START_MISTAKE", "START_W", "START_OPPONENT", "START_GENERATIONS", "EXHIBIT_SEED"];

  it("keeps the engine's constants and draws Mulberry32's numbers bit for bit", () => {
    expectEngineConstants([dilemma], c.constants, notPorted);
    const draws = c.draws.map(([seed, i]) => [seed, i, dilemma.draw(seed, i)]);
    expect(draws).toEqual(c.draws);
  });

  it("answers every payoff's forgiveness, rules, mistakes and matches as the engine does", () => {
    const payoffs = c.payoffs.map((k) => {
      const p = k.payoffs as dilemma.Payoffs;
      dilemma.checkPayoffs(p);
      const each = (f: (s: dilemma.Strategy) => dilemma.Rule) =>
        Object.fromEntries(dilemma.STRATEGIES.map((s) => [s, f(s)]));
      return {
        payoffs: p,
        generosity: dilemma.generosity(p),
        rules: each((s) => dilemma.rule(s, p)),
        trembling: each((s) => dilemma.trembling(dilemma.rule(s, p), 0.25)),
        matches: k.matches.map(([one, other, eps, w]) => [
          one,
          other,
          eps,
          w,
          dilemma.tournament([one as dilemma.Strategy, other as dilemma.Strategy], p, eps as number, w as number).table,
        ]),
      };
    });
    expect(differences(c.payoffs, payoffs)).toEqual([]);
  });

  it("plays every round robin and population as the engine does", () => {
    const tournaments = c.tournaments.map((k) => {
      const p = k.payoffs as dilemma.Payoffs;
      const series = dilemma.ecology(k.names, p, k.eps, k.w, k.generations);
      return {
        ...k,
        figures: dilemma.figures(k.names, p, k.eps, k.w, k.generations),
        series: k.series.map(([g]) => [g, series[g as number]]),
      };
    });
    expect(differences(c.tournaments, tournaments)).toEqual([]);
  });

  it("deals every game and duel as the engine does, move for move", () => {
    const games = c.games.map((k) => ({
      ...k,
      game: dilemma.game(
        k.opponent as dilemma.Strategy,
        k.moves as dilemma.Move[],
        k.payoffs as dilemma.Payoffs,
        k.eps,
        k.w,
        k.seed,
      ),
    }));
    expect(differences(c.games, games)).toEqual([]);
    const page = c.payoffs[0].payoffs as dilemma.Payoffs;
    const duels = c.duels.map((k) => ({
      ...k,
      duel: dilemma.duel(
        k.first as dilemma.Strategy,
        k.second as dilemma.Strategy,
        k.rounds,
        page,
        k.eps,
        k.seed,
        k.slips,
      ),
    }));
    expect(differences(c.duels, duels)).toEqual([]);
  });

  it("stops the longest game at its thousandth round", () => {
    const page = c.payoffs[0].payoffs as dilemma.Payoffs;
    const moves = new Array<dilemma.Move>(dilemma.MOST_ROUNDS).fill("C");
    const g = dilemma.game("allc", moves, page, 0, 0.9999, 3);
    expect(g.rounds.length <= dilemma.MOST_ROUNDS).toBe(true);
    expect(g.mine).toBe(3 * g.rounds.length);
  });

  it("refuses payoffs, strategies, chances, seeds and moves the engine refuses", () => {
    const page = c.payoffs[0].payoffs as dilemma.Payoffs;
    expect(() => dilemma.checkPayoffs({ ...page, temptation: 2 })).toThrow(/T > R > P > S/);
    expect(() => dilemma.checkPayoffs({ ...page, temptation: 6.5 })).toThrow(/2R > T \+ S/);
    expect(() => dilemma.checkPayoffs({ ...page, sucker: -1 })).toThrow(/≥ 0/);
    expect(() => dilemma.checkPayoffs({ ...page, temptation: Number.NaN })).toThrow(/a number up to/);
    expect(() => dilemma.rule("pavlov" as dilemma.Strategy, page)).toThrow(/no strategy/);
    expect(() => dilemma.tournament(["tft"], page, 0.6, 0.9)).toThrow(/mistake/);
    expect(() => dilemma.tournament(["tft"], page, 0, 1)).toThrow(/another round/);
    expect(() => dilemma.tournament(["tft", "tft"], page, 0, 0.9)).toThrow(/different strategies/);
    expect(() => dilemma.ecology(["tft"], page, 0, 0.9, 2001)).toThrow(/generations/);
    expect(() => dilemma.game("tft", ["X" as dilemma.Move], page, 0, 0.9, 1)).toThrow(/each C or D/);
    expect(() => dilemma.game("tft", ["C"], page, 0, 0.9, -1)).toThrow(/seed/);
    expect(() => dilemma.duel("tft", "tft", 4, page, 0, 1, [4])).toThrow(/slip/);
  });
});

describe("the tablecloth trick's port (tablecloth)", () => {
  const c = cases.tablecloth;

  it("keeps the engine's constants and dishes", () => {
    expectEngineConstants([tablecloth], c.constants);
    expect(differences(c.dishes, tablecloth.DISHES)).toEqual([]);
  });

  it("answers every table's course, figures, moments and least speeds as the engine does", () => {
    const tables = c.tables.map((k) => {
      const table = k.table as tablecloth.Tablecloth;
      tablecloth.checkTablecloth(table);
      const course = tablecloth.course(table);
      return {
        table,
        leave_s: tablecloth.leaveS(table),
        leave_speed: tablecloth.leaveSpeedMS(table),
        slide_m: tablecloth.slideM(table),
        speed_for: k.speed_for.map(([s]) => [s, tablecloth.speedForMS(table, s as number)]),
        course,
        figures: tablecloth.figures(table),
        moments: k.moments.map(([t]) => [t, tablecloth.at(table, t as number, course)]),
      };
    });
    expect(differences(c.tables, tables)).toEqual([]);
    const lifts = c.lifts.map(([name, mu]) => [
      name,
      mu,
      tablecloth.lifts(tablecloth.DISHES[name as tablecloth.DishName], mu as number),
    ]);
    expect(differences(c.lifts, lifts)).toEqual([]);
  });

  it("refuses tables, moments and slides the engine refuses", () => {
    const page: tablecloth.Tablecloth = {
      speed_m_s: 1.5,
      cloth_mu: 0.16,
      table_mu: 0.4,
      behind_m: 0.4,
      edge_m: 0.4,
      dish: "plate",
    };
    expect(() => tablecloth.checkTablecloth({ ...page, speed_m_s: 0.05 })).toThrow(/0.1 to 20 m\/s/);
    expect(() => tablecloth.checkTablecloth({ ...page, cloth_mu: 0 })).toThrow(/friction coefficient/);
    expect(() => tablecloth.checkTablecloth({ ...page, table_mu: 1.5 })).toThrow(/friction coefficient/);
    expect(() => tablecloth.checkTablecloth({ ...page, behind_m: 0.01 })).toThrow(/m away/);
    expect(() => tablecloth.checkTablecloth({ ...page, edge_m: 2 })).toThrow(/m away/);
    expect(() => tablecloth.checkTablecloth({ ...page, dish: "cup" as tablecloth.DishName })).toThrow(/a dish is/);
    expect(() => tablecloth.figures({ ...page, speed_m_s: 25 })).toThrow(/0.1 to 20 m\/s/);
    expect(() => tablecloth.at(page, -1)).toThrow(/at or after/);
    expect(() => tablecloth.speedForMS(page, 0)).toThrow(/more than naught/);
  });
});

describe("power from the legs' port (pedal)", () => {
  const c = cases.pedal;
  type Ohm = number | null;

  it("keeps the engine's constants and the shared machine's relations", () => {
    expectEngineConstants([pedal], c.constants, ["START_RIDER"]);
    const machines = c.machines.map((k) => {
      const m = k.machine as dcMachine.DcMachine;
      return {
        machine: k.machine,
        speeds: k.speeds.map(([w, r]) => {
          const i = dcMachine.currentA(m, w as number, r as Ohm);
          return [w, r, dcMachine.emfV(m, w as number), i, dcMachine.terminalV(m, w as number, i)].concat(
            dcMachine.shaftNm(m, w as number, i),
          );
        }),
        speed_for: k.speed_for.map(([r, p]) => [r, p, dcMachine.speedFor(m, r as Ohm, p as number)]),
      };
    });
    expect(differences(c.machines, machines)).toEqual([]);
  });

  it("answers as the engine for every set of loads: the points, the cadences, the lamps' 12 V", () => {
    const loads = c.loads.map((k) => {
      const ls = k.loads as pedal.Loads;
      return {
        loads: k.loads,
        ohms: pedal.loadOhms(ls),
        ohm: pedal.loadOhm(ls),
        points: k.points.map(([n]) => [n, pedal.point(ls, n as number)]),
        cadence_for: k.cadence_for.map(([w]) => [w, pedal.cadenceFor(ls, w as number)]),
        at_volts: k.at_volts.map(([v]) => [v, pedal.cadenceAtVolts(ls, v as number)]),
      };
    });
    expect(differences(c.loads, loads)).toEqual([]);
    const kept = c.keeps_up.map(([w]) => [w, pedal.keepsUp(w as number)]);
    expect(differences(c.keeps_up, kept)).toEqual([]);
    const forces = c.forces.map(([w, n]) => [w, n, pedal.pedalForceN(w, n)]);
    expect(differences(c.forces, forces)).toEqual([]);
  });

  it("answers as the engine for every cup: its heat, its temperature, when it boils, the page's figures", () => {
    const hottest = c.hottest.map(([h]) => [h, pedal.hottestC(h)]);
    const food = c.food.map(([w, t]) => [w, t, pedal.foodKcal(w, t)]);
    const socket = c.socket.map(([e]) => [e, pedal.socketRp(e)]);
    expect(differences(c.hottest, hottest)).toEqual([]);
    expect(differences(c.food, food)).toEqual([]);
    expect(differences(c.socket, socket)).toEqual([]);
    const cups = c.cups.map((k) => {
      const cup = k.cup as pedal.Cup;
      return {
        cup: k.cup,
        capacity: pedal.heatCapacityJK(cup),
        heat_j: pedal.heatJ(cup),
        tau_s: pedal.tauS(cup),
        kettle_s: pedal.kettleS(cup),
        riders: k.riders.map(([r]) => [r, pedal.riderBoilS(cup, r as pedal.Rider)]),
        temperatures: k.temperatures.map(([f, h, t]) => [f, h, t, pedal.temperatureC(cup, f, h, t)]),
        boils: k.boils.map(([f, h]) => [f, h, pedal.boilS(cup, f as number, h as number)]),
        figures: k.figures.map(([ls, n]) => [ls, n, pedal.figures(cup, ls as pedal.Loads, n as number)]),
      };
    });
    expect(differences(c.cups, cups)).toEqual([]);
  });

  it("refuses cups, cadences, powers, voltages, heats, times and energies the engine refuses", () => {
    const heater: pedal.Loads = { heater: true, bulb: false, led: false };
    const cup: pedal.Cup = { water_kg: 0.25, start_c: 15 };
    expect(() => pedal.checkCup({ ...cup, water_kg: 3 })).toThrow(/0.05 to 2 kg/);
    expect(() => pedal.checkCup({ ...cup, start_c: 101 })).toThrow(/poured/);
    expect(() => pedal.point(heater, 131)).toThrow(/0 to 130 rpm/);
    expect(() => pedal.pedalForceN(-1, 60)).toThrow(/rider/);
    expect(() => pedal.cadenceAtVolts(heater, -1)).toThrow(/voltage/);
    expect(() => pedal.hottestC(Infinity)).toThrow(/heater/);
    expect(() => pedal.temperatureC(cup, 15, 10, -1)).toThrow(/time/);
    expect(() => pedal.boilS(cup, 120, 10)).toThrow(/0 to 100/);
    expect(() => pedal.foodKcal(1, -1)).toThrow(/naught or more/);
    expect(() => pedal.socketRp(-1)).toThrow(/energy/);
    expect(() => dcMachine.emfV(pedal.GENERATOR, -1)).toThrow(/forwards/);
    expect(() => dcMachine.currentA(pedal.GENERATOR, 1, 0)).toThrow(/load/);
    expect(() => dcMachine.speedFor(pedal.GENERATOR, 1, -1)).toThrow(/shaft/);
  });
});

describe("solar cells in a row's port (solar)", () => {
  const c = cases.solar;

  it("keeps the engine's constants, W, the shared machine as a motor, the cells and the lamp", () => {
    // Silicon's limit is a figure of the texts only.
    expectEngineConstants([solar], c.constants, ["START_SOURCE", "START_DISTANCE_M", "SILICON_LIMIT"]);
    const motors = c.motors.map((k) => {
      const m = k.machine as dcMachine.DcMachine;
      return {
        machine: k.machine,
        currents: k.currents.map(([v, w]) => [v, w, dcMachine.motorCurrentA(m, v, w)]),
        volts: k.volts.map(([w, i]) => [w, i, dcMachine.motorV(m, w, i)]),
        shafts: k.shafts.map(([i]) => [i, dcMachine.motorShaftNm(m, i)]),
      };
    });
    expect(differences(c.motors, motors)).toEqual([]);
    const ws = c.w.map(([x]) => [x, solar.lambertWExp(x)]);
    expect(differences(c.w, ws)).toEqual([]);
    const cells = c.cells.map((k) => ({
      light: k.light,
      volts: k.volts.map(([i]) => [i, solar.cellV(k.light, i), solar.rowV([k.light], i, true)]),
      currents: k.currents.map(([v]) => [v, solar.cellI(k.light, v)]),
    }));
    expect(differences(c.cells, cells)).toEqual([]);
    const lamps = c.lamps.map(([d]) => [d, solar.lampWM2(d), solar.irradianceWM2("lamp", d)]);
    expect(differences(c.lamps, lamps)).toEqual([]);
    expect(differences([c.beam_sr, c.sun], [solar.beamSr(), solar.irradianceWM2("sun", 0.3)])).toEqual([]);
    const lights = c.lights.map(([e, k]) => [e, k, solar.lightA(e, k)]);
    expect(differences(c.lights, lights)).toEqual([]);
  });

  it("answers as the engine for every row: its voltages, its short circuit, its best, the motor on it", () => {
    const rows = c.rows.map((k) => ({
      lights: k.lights,
      bypass: k.bypass,
      volts: k.volts.map(([i]) => [i, solar.rowV(k.lights, i, k.bypass)]),
      short: solar.rowShortA(k.lights, k.bypass),
      best: solar.bestPoint(k.lights, k.bypass),
      point: solar.operatingPoint(k.lights, k.bypass),
    }));
    expect(differences(c.rows, rows)).toEqual([]);
    const motor = c.motor.map(([i]) => [i, solar.motorSpeedRadS(i), solar.motorLineV(i)]);
    expect(differences(c.motor, motor)).toEqual([]);
    expect(differences([c.need_a, c.start], [solar.needA(), [solar.startWM2(), solar.startDistanceM()]])).toEqual([]);
  });

  it("answers as the engine for the page's figures", () => {
    const played = c.figures.map(([src, d, covers, b]) => [
      src,
      d,
      covers,
      b,
      solar.figures(src as solar.Source, d as number, covers as number[], b as boolean),
    ]);
    expect(differences(c.figures, played)).toEqual([]);
  });

  it("refuses lights, covers, currents, voltages, rows and lamps the engine refuses", () => {
    expect(() => solar.lampWM2(0.2)).toThrow(/25 to 100 cm/);
    expect(() => solar.irradianceWM2("moon" as solar.Source, 0.3)).toThrow(/lamp's or the sun's/);
    expect(() => solar.lightA(500, 1.5)).toThrow(/0 to 100 %/);
    expect(() => solar.lightA(-1, 0)).toThrow(/light is naught/);
    expect(() => solar.cellV(-0.1, 0)).toThrow(/light current/);
    expect(() => solar.cellV(0.1, -0.1)).toThrow(/forwards/);
    expect(() => solar.cellI(0.1, NaN)).toThrow(/finite/);
    expect(() => solar.rowV([], 0.1, false)).toThrow(/a cell or more/);
    expect(() => solar.figures("lamp", 0.3, [0, 0], false)).toThrow(/4 cells/);
    expect(() => solar.lambertWExp(Infinity)).toThrow(/finite logarithm/);
    expect(() => dcMachine.motorCurrentA(solar.MOTOR, NaN, 1)).toThrow(/finite/);
    expect(() => dcMachine.motorShaftNm(solar.MOTOR, Infinity)).toThrow(/finite/);
  });
});

describe("Caesar's shift's port (caesar)", () => {
  const c = cases.caesar;
  const L = (lang: string) => lang as caesar.Language;

  it("keeps the engine's constants, letter shares and folds", () => {
    expectEngineConstants([caesar], c.constants);
    expect(differences(c.weights, Object.fromEntries(caesar.LANGUAGES.map((l) => [l, caesar.weights(l)])))).toEqual([]);
    expect(differences(c.commonest, Object.fromEntries(caesar.LANGUAGES.map((l) => [l, caesar.commonest(l)])))).toEqual(
      [],
    );
  });

  it("folds, shifts and shifts back every text as the engine does", () => {
    const texts = c.texts.map(({ text }) => ({
      text,
      fold: caesar.fold(text),
      letters: caesar.letters(text),
      encrypted: [0, 3, 23, 25].map((s) => caesar.encrypt(text, s)),
      decrypted: [0, 3, 23, 25].map((s) => caesar.decrypt(caesar.encrypt(text, s), s)),
    }));
    expect(differences(c.texts, texts)).toEqual([]);
  });

  it("cracks every book from its first letter on, ties and the worked example as the engine does", () => {
    for (const lang of caesar.LANGUAGES) {
      const found = caesar.letters(caesar.SAMPLES[lang]);
      const cracks = c.cracks[lang].map(({ shift, n }) => {
        const counted = caesar.counts(found.map((i) => (i + shift) % caesar.LETTERS).slice(0, n));
        return { shift, n, crack: caesar.crack(counted, lang), commonest: caesar.commonestShifts(counted, lang) };
      });
      expect(differences(c.cracks[lang], cracks), lang).toEqual([]);
    }
    const ties = [caesar.crack(caesar.counts([...Array(26).keys()]), "de"), caesar.crack(caesar.counts([0, 13]), "de")];
    expect(differences(c.ties, ties)).toEqual([]);
    // Practical Cryptography's worked example, as the cases script writes it out.
    const worked =
      "aoljhlzhyjpwolypzvulvmaollhysplzaruvduhukzptwslzajpwolyzpapzhafwlvmzbizapabapvujpwolypudopjolhjoslaalypuaolwsh" +
      "pualeapzzopmalkhjlyahpuubtilyvmwshjlzkvduaolhswohila";
    expect(differences(c.worked, caesar.crack(caesar.counts(caesar.letters(worked)), "en"))).toEqual([]);
  });

  it("runs the page's random texts as the engine does, bit for bit", () => {
    const first = Object.fromEntries(
      caesar.LANGUAGES.map((l) => [l, caesar.chances(l, c.seed, caesar.TEXTS_A_PRESS, caesar.MOST_LETTERS)]),
    );
    expect(first).toEqual(c.first);
    expect(caesar.chances("de", c.seed, caesar.TEXTS_A_PRESS, caesar.TRICK_LETTERS)).toEqual(c.trick);
    for (const run of c.runs)
      expect(caesar.chances(L(run.language), run.seed, run.texts, run.length)).toEqual({ chi: run.chi, top: run.top });
    for (const r of c.random) expect(caesar.randomLetters(L(r.language), r.seed, 50)).toEqual(r.letters);
  });

  it("names the fewest letters and the unicity distances as the engine does", () => {
    const fewest = c.fewest.map(([curve, share]) => [curve, share, caesar.fewest(curve as number[], share as number)]);
    expect(fewest).toEqual(c.fewest);
    const unicity = c.unicity.map(([keys]) => [keys, caesar.unicityLetters(keys)]);
    expect(differences(c.unicity, unicity)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => caesar.weights("hu" as caesar.Language)).toThrow(/a language is one of/);
    expect(() => caesar.encrypt("a", 26)).toThrow(/a shift is a whole number from 0 to 25/);
    expect(() => caesar.decrypt("A", 1.5)).toThrow(/a shift/);
    expect(() => caesar.chiSquares(new Array(26).fill(0), "de")).toThrow(/no letters/);
    expect(() => caesar.crack(new Array(25).fill(1), "de")).toThrow(/26 whole numbers/);
    expect(() => caesar.counts([26])).toThrow(/a letter is a whole number/);
    expect(() => caesar.chances("de", -1, 1, 1)).toThrow(/a seed/);
    expect(() => caesar.chances("de", 0, caesar.MOST_TEXTS + 1, 1)).toThrow(/texts/);
    expect(() => caesar.randomLetters("de", 0, caesar.TRICK_LETTERS + 1)).toThrow(/letters/);
    expect(() => caesar.fewest([0.5], 0)).toThrow(/a share/);
    expect(() => caesar.unicityLetters(0.5)).toThrow(/keys from one/);
  });
});

describe("the talking tubes' port (vowels)", () => {
  const c = cases.vowels;
  const air = c.air as [number, boolean][];
  /** What the engine wrote for a tube, from the port's own tube. */
  const asked = (tube: vowels.Tube) => ({
    tube: { areas_cm2: tube.areas_cm2, length_m: tube.length_m },
    end_m: vowels.endCorrectionM(tube),
    figures: air.map(([t, corrected]) => vowels.figures(tube, t, corrected)),
    d: air.map(([t, corrected]) => c.at.map((f) => vowels.denominator(tube, f, vowels.speedOfSoundMS(t), corrected))),
  });

  it("has the engine's constants, speeds of sound, quarter waves and widths", () => {
    expectEngineConstants([vowels], c.constants);
    expect(differences(c.speeds, [-30, 0, 20, 37, 60].map(vowels.speedOfSoundMS))).toEqual([]);
    const quarters = c.quarters.map(([length, n]) => [length, n, vowels.quarterWaveHz(length, 343.0, n)]);
    expect(differences(c.quarters, quarters)).toEqual([]);
    expect(differences(c.bandwidths, [1, 2, 3, 4, 5, 6, 7, 8].map(vowels.bandwidthHz))).toEqual([]);
  });

  it("builds every tube the page offers and finds its formants as the engine does", () => {
    const presets = c.presets.map((k) => ({
      kind: k.kind,
      vowel: k.vowel,
      ...asked(vowels.preset(k.kind as vowels.Kind, k.vowel as vowels.Vowel)),
    }));
    expect(differences(c.presets, presets)).toEqual([]);
  });

  it("finds the formants of tubes a reader can drag to as the engine does", () => {
    const own = c.own.map((k) => asked(vowels.makeTube(k.tube.areas_cm2, k.tube.length_m)));
    expect(differences(c.own, own)).toEqual([]);
  });

  it("sounds as the engine does: the source, the resonances, the radiation and the harmonics", () => {
    const at = [0, 50, 100, 500, 1234.5, 5000, 10_000];
    const levels = c.levels.map((k) => ({
      formants: k.formants,
      source: at.map(vowels.sourceLevel),
      transfer: at.map((f) => vowels.transfer(f, k.formants)),
      level: at.map((f) => vowels.level(f, k.formants)),
      harmonics: [50, 120, 300, 500].map((p) => vowels.harmonics(p, k.formants)),
    }));
    expect(differences(c.levels, levels)).toEqual([]);
  });

  it("narrows the trick's tube and charts its formants as the engine does", () => {
    const narrowed = [1.5, 8.75, 16]
      .map(vowels.narrowed)
      .map((t) => ({ areas_cm2: t.areas_cm2, length_m: t.length_m }));
    expect(differences(c.narrowed, narrowed)).toEqual([]);
    expect(differences(c.nomogram, vowels.nomogram())).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => vowels.makeTube([], 0.1)).toThrow(/1 to 64 sections/);
    expect(() => vowels.makeTube([0.01], 0.1)).toThrow(/0.05 to 20 cm²/);
    expect(() => vowels.makeTube([3], 0.4)).toThrow(/5 to 30 cm/);
    expect(() => vowels.preset("bent" as vowels.Kind, "a")).toThrow(/straight, plates or mri/);
    expect(() => vowels.preset("plates", "y" as vowels.Vowel)).toThrow(/a, e, i, o or u/);
    expect(() => vowels.speedOfSoundMS(70)).toThrow(/−30 to 60 °C/);
    const tube = vowels.preset("straight", "a");
    expect(() => vowels.denominator(tube, 100, 50, true)).toThrow(/100 to 1000 m\/s/);
    expect(() => vowels.denominator(tube, -1, 343, true)).toThrow(/naught or more/);
    expect(() => vowels.quarterWaveHz(0.175, 343, 0)).toThrow(/counted from 1/);
    expect(() => vowels.sourceLevel(20_000)).toThrow(/0 to 10000 Hz/);
    expect(() => vowels.bandwidthHz(0)).toThrow(/counted from 1/);
    expect(() => vowels.transfer(100, [-5])).toThrow(/above naught/);
    expect(() => vowels.harmonics(20, [500])).toThrow(/50 to 500 Hz/);
    expect(() => vowels.narrowed(1)).toThrow(/within the tube/);
  });
});

describe("the tuning fork's port (tuningfork)", () => {
  const c = cases.tuningfork;
  const forks = c.forks.map((k) => k.fork as tuningfork.Fork);
  const strikes = c.strikes as tuningfork.Strike[];
  const ears = c.ears as tuningfork.Ear[];

  it("keeps the engine's constants: the steel, the page's fork, Q, the air, the mallets and the start", () => {
    expectEngineConstants([tuningfork], c.constants);
  });

  it("finds the clamped beam's roots, the modes' shapes and their nodes as the engine does", () => {
    const roots = c.roots.map(([n]) => [n, tuningfork.root(n), tuningfork.ratio(n)]);
    expect(differences(c.roots, roots)).toEqual([]);
    const shapes = [1, 2, 3, 4].map((n) => c.places.map((xi) => tuningfork.shape(n, xi)));
    expect(differences(c.shapes, shapes)).toEqual([]);
    expect(differences(c.nodes, [1, 2, 3, 4].map(tuningfork.nodes))).toEqual([]);
    const pulses = c.pulses.map(([f, t]) => [f, t, tuningfork.pulse(f, t)]);
    expect(differences(c.pulses, pulses)).toEqual([]);
  });

  it("answers every fork's tones, decays, swings and figures for every blow and ear as the engine does", () => {
    c.forks.forEach((k, i) => {
      const fork = forks[i];
      const port = {
        fork: k.fork,
        stiffness: tuningfork.stiffnessM2S(fork),
        tones: [1, 2, 3, 4].map((n) => tuningfork.frequencyHz(fork, n)),
        decays: [1, 2, 3].map((n) => tuningfork.decayS(fork, n)),
        swings: strikes.slice(0, -1).map((s) => c.times.map((t) => tuningfork.swings(fork, s, t))),
        figures: strikes.map((s) => ears.map((ear) => tuningfork.figures(fork, s, ear))),
      };
      expect(differences(k, port)).toEqual([]);
    });
  });

  it("draws the quadrupole's pattern, its quietest direction and the levels at the ear as the engine does", () => {
    const patterns = c.kr.map((kr) => c.turns.map((deg) => tuningfork.pattern(kr, deg)));
    expect(differences(c.patterns, patterns)).toEqual([]);
    expect(differences(c.quietest, c.kr.map(tuningfork.quietestDeg))).toEqual([]);
    const shares = c.shares.map(([x]) => [x, tuningfork.decibels(x)]);
    expect(differences(c.shares, shares)).toEqual([]);
    const heard = strikes
      .slice(0, 2)
      .map((s) => ears.map((ear) => [0.0, 0.5, 3.0].map((t) => tuningfork.heard(forks[0], s, ear, t))));
    expect(differences(c.heard, heard)).toEqual([]);
  });

  it("refuses a fork, a blow, an ear, a place, a time and an angle the engine refuses", () => {
    const fork = forks[0];
    expect(() => tuningfork.frequencyHz({ ...fork, length_m: 3 }, 1)).toThrow(/5 cm to 2 m/);
    expect(() => tuningfork.frequencyHz({ ...fork, length_m: 0.15 }, 1)).toThrow(/5 times as long/);
    expect(() => tuningfork.frequencyHz({ ...fork, density_kg_m3: 100 }, 1)).toThrow(/500 to 25,000/);
    expect(() => tuningfork.swings(fork, { at: 1.2, contact_s: 1e-3 }, 0)).toThrow(/to its tip/);
    expect(() => tuningfork.swings(fork, { at: 1, contact_s: 1 }, 0)).toThrow(/1 µs to 50 ms/);
    expect(() => tuningfork.swings(fork, strikes[0], -1)).toThrow(/from the blow on/);
    expect(() => tuningfork.heard(fork, strikes[0], { distance_m: 20, turn_deg: 0 }, 0)).toThrow(/1 cm to 10 m/);
    expect(() => tuningfork.root(0)).toThrow(/counted from 1/);
    expect(() => tuningfork.shape(1, 1.5)).toThrow(/from the yoke to the tip/);
    expect(() => tuningfork.pattern(0, 10)).toThrow(/kr is above naught/);
    expect(() => tuningfork.pattern(1, Number.NaN)).toThrow(/an angle is finite/);
    expect(() => tuningfork.pulse(-1, 1e-3)).toThrow(/naught or more/);
    expect(() => tuningfork.decibels(-0.1)).toThrow(/naught or more/);
  });
});

describe("the sounding bars' port (xylophone)", () => {
  const c = cases.xylophone;
  const bars = c.bars.map((k) => k.bar as xylophone.Bar);
  const runs = c.runs.map((k) => k.run as xylophone.Run);

  it("keeps the engine's constants: the rosewood, the page's bar and run, the scale, the tunes and the tunings", () => {
    // The page's start comes with the defaults (the cut's width is in the port
    // for the trick's chart).
    expectEngineConstants([xylophone], c.constants, [
      "YOUNGS_PA",
      "DENSITY_KG_M3",
      "LENGTH_M",
      "THICKNESS_M",
      "START_DEPTH",
      "START_AT",
      "ANGLE_DEG",
      "START_MELODY",
    ]);
  });

  it("finds every cut's roots, determinants, profile, shapes and nodes as the engine does", () => {
    const port = c.cuts.map(({ depth, width }) => ({
      depth,
      width,
      roots: xylophone.roots(depth, width),
      ratios: [1, 2, 3, 4].map((n) => xylophone.ratio(depth, width, n)),
      determinants: c.lambdas.map((lam) => xylophone.determinant(depth, width, lam)),
      profile: c.places.map((xi) => xylophone.thicknessShare(depth, width, xi)),
      shapes: [1, 2, 3].map((n) => c.places.map((xi) => xylophone.shape(depth, width, n, xi))),
      nodes: [1, 2, 3].map((n) => xylophone.nodes(depth, width, n)),
    }));
    expect(differences(c.cuts, port)).toEqual([]);
    expect(
      differences(c.tuned, { xylophone: xylophone.tuned("xylophone"), marimba: xylophone.tuned("marimba") }),
    ).toEqual([]);
  });

  it("answers every bar's tones, decays, swings, notes and figures as the engine does", () => {
    c.bars.forEach((k, i) => {
      const bar = bars[i];
      const port = {
        bar: k.bar,
        stiffness: xylophone.stiffnessM2S(bar),
        tones: [1, 2, 3, 4].map((n) => xylophone.frequencyHz(bar, n)),
        decays: [1, 2, 3].map((n) => xylophone.decayS(bar, n)),
        swings: c.places.map((at) => c.times.map((t) => xylophone.swings(bar, at, t))),
        notes: xylophone.SCALE.map((_, d) => [xylophone.noteHz(bar, d), xylophone.noteLengthM(bar, d)]),
        figures: [0.5, 0.0].flatMap((at) => runs.slice(0, 2).map((run) => xylophone.figures(bar, at, run))),
      };
      expect(differences(k, port)).toEqual([]);
    });
  });

  it("rolls the ball down every run as the engine does", () => {
    const port = runs.map((run) => {
      const places = Array.from({ length: xylophone.BARS }, (_, k) => k);
      return {
        run,
        acceleration: xylophone.accelerationMS2(run),
        distances: places.map((k) => xylophone.distanceM(run, k)),
        arrivals: places.map((k) => xylophone.arrivalS(run, k)),
        speeds: places.map((k) => xylophone.speedMS(run, k)),
        rolled: c.times.map((t) => xylophone.rolledM(run, t)),
      };
    });
    expect(differences(c.runs, port)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const bar = bars[0];
    expect(() => xylophone.frequencyHz({ ...bar, length_m: 3 }, 1)).toThrow(/5 cm to 2 m/);
    expect(() => xylophone.frequencyHz({ ...bar, length_m: 0.08 }, 1)).toThrow(/5 times as long/);
    expect(() => xylophone.roots(0.95, 0.5)).toThrow(/0.9 of the thickness/);
    expect(() => xylophone.roots(0.5, 0.05)).toThrow(/0.1 of the length/);
    expect(() => xylophone.shape(0, 0.6, 1, 1.5)).toThrow(/one end to the other/);
    expect(() => xylophone.ratio(0, 0.6, 5)).toThrow(/counted from 1 to 4/);
    expect(() => xylophone.swings(bar, 0.5, -1)).toThrow(/from the blow on/);
    expect(() => xylophone.arrivalS({ ...runs[0], angle_deg: 45 }, 0)).toThrow(/1° to 30°/);
    expect(() => xylophone.arrivalS(runs[0], 8)).toThrow(/counted 0 to 7/);
    expect(() => xylophone.rolledM(runs[0], -1)).toThrow(/from the start on/);
    expect(() => xylophone.noteHz(bar, 8)).toThrow(/step of the scale/);
  });
});

describe("vortices in the gap's port (couette)", () => {
  const c = cases.couette;

  it("keeps the engine's constants: the ratios, the bounds, the steps and Brent's tolerance", () => {
    expectEngineConstants([couette], c.constants, [
      "WATER_PA_S",
      "WATER_KG_M3",
      "WATER_M2_S",
      "OUTER_RADIUS_M",
      "INNER_RADIUS_M",
      "HEIGHT_M",
      "START_INNER_RPM",
      "START_OUTER_RPM",
    ]);
  });

  // Rayleigh's Φ at a place, which the page does without (it shows only the
  // criterion, `rayleigh_stable`), written out here as the engine has it, on
  // the port's profile: Φ = 4·A·(A + B/r²).
  const rayleigh = (cylinders: couette.Cylinders, innerRpm: number, outerRpm: number, r: number) => {
    const [a, b] = couette.profile(cylinders, innerRpm, outerRpm);
    return 4 * a * (a + b / (r * r));
  };

  it("answers every apparatus's figures, Couette's flow and Rayleigh's Φ as the engine does", () => {
    for (const k of c.cylinders) {
      const cylinders = k.cylinders as couette.Cylinders;
      const pairs: [number, number][] = [
        [3.0, 1.5],
        [3.0, -3.0],
        [0.0, 2.0],
      ];
      const looks = k.looks.map((look) => ({
        ...look,
        figures: couette.figures(cylinders, look.inner_rpm, look.outer_rpm),
      }));
      const places = k.flow.places;
      const flow = {
        places,
        profiles: pairs.map(([i, o]) => couette.profile(cylinders, i, o)),
        speeds: pairs.map(([i, o]) => places.map((r) => couette.speedMS(cylinders, i, o, r))),
        rayleigh: pairs.map(([i, o]) => places.map((r) => rayleigh(cylinders, i, o, r))),
        nodal: pairs.map(([i, o]) => couette.nodalRadiusM(cylinders, i, o)),
        reynolds: pairs.map(([i, o]) => couette.reynolds(cylinders, i, o)),
        rpm_at: [0.0, 94.7, 412.0].map((re) => couette.innerRpmAt(cylinders, re)),
      };
      const port = { cylinders, ratio: couette.radiusRatio(cylinders), gap_m: couette.gapM(cylinders), looks, flow };
      expect(differences(k, port)).toEqual([]);
    }
    const stable = c.stable.map(([eta, o, i]) => [
      eta,
      o,
      i,
      couette.rayleighStable(eta as number, o as number, i as number),
      couette.rayleighBound(eta as number, o as number),
    ]);
    expect(differences(c.stable, stable)).toEqual([]);
  });

  it("shoots across the gap, finds the neutral number, the onset, the rings' shape and the line as the engine does", () => {
    const dets = c.dets.map(([eta, o, i, k]) => [eta, o, i, k, couette.neutralDet(eta, o, i, k)]);
    expect(differences(c.dets, dets)).toEqual([]);
    const neutral = c.neutral.map(([eta, o, k, hint]) => [
      eta,
      o,
      k,
      hint,
      couette.neutralRe(eta as number, o as number, k as number, hint as number | null),
    ]);
    expect(differences(c.neutral, neutral)).toEqual([]);
    const onsets = c.onsets.map((k) => ({ ...k, onset: couette.onset(k.eta, k.re_outer) }));
    expect(differences(c.onsets, onsets)).toEqual([]);
    const modes = c.modes.map((k) => ({
      ...k,
      shape: couette.mode(k.eta, k.re_outer, couette.onset(k.eta, k.re_outer)),
    }));
    expect(differences(c.modes, modes)).toEqual([]);
    const line = { ...c.line, onsets: couette.boundary(c.line.eta, c.line.re_outers) };
    expect(differences(c.line, line)).toEqual([]);
  });

  it("refuses an apparatus, a speed, a place, a ratio, an outer speed and a wavenumber the engine refuses", () => {
    const page: couette.Cylinders = { inner_radius_m: 0.04, outer_radius_m: 0.05, height_m: 0.3, viscosity_m2_s: 1e-6 };
    expect(() => couette.checkCylinders({ ...page, outer_radius_m: 2 })).toThrow(/5 mm to 1 m/);
    expect(() => couette.checkCylinders({ ...page, inner_radius_m: 0.02 })).toThrow(/0.5 to 0.99 of the outer/);
    expect(() => couette.checkCylinders({ ...page, height_m: 3 })).toThrow(/1 cm to 2 m/);
    expect(() => couette.checkCylinders({ ...page, viscosity_m2_s: 1 })).toThrow(/0.1 to 1000 mm²\/s/);
    expect(() => couette.figures({ ...page, height_m: 3 }, 1, 0)).toThrow(/1 cm to 2 m/);
    expect(() => couette.reynolds(page, -1, 0)).toThrow(/turns forwards/);
    expect(() => couette.reynolds(page, 1, 20_000)).toThrow(/either way/);
    expect(() => couette.speedMS(page, 1, 0, 0.06)).toThrow(/between the walls/);
    expect(() => couette.onset(0.3, 0)).toThrow(/radius ratio/);
    expect(() => couette.onset(0.8, 30_000)).toThrow(/outer Reynolds number/);
    expect(() => couette.neutralDet(0.8, 0, 90, 20)).toThrow(/wavenumber/);
  });
});

describe("kites and darts' port (penrose)", () => {
  const c = cases.penrose;

  // What only the texts state, written out here as the engine has it: the
  // substitution matrix's power Mⁿ, M = [[2, 1], [1, 1]]; and from the
  // port's vertices (which the page draws), the ways the corners meet and the
  // darts' notches, with those that hold two kites and nothing else.
  const substitution = (n: number) => {
    let [a, b, cc, d] = [1, 0, 0, 1];
    for (let i = 0; i < n; i++) [a, b, cc, d] = [2 * a + cc, 2 * b + d, a + cc, b + d];
    return [
      [a, b],
      [cc, d],
    ];
  };
  const cornerPatterns = (start: penrose.Start, steps: number) =>
    new Set(penrose.vertices(start, steps).map((v) => v.corners.join(","))).size;
  const notchesFilled = (start: penrose.Start, steps: number) => {
    const notch = penrose.CORNERS.indexOf("notch");
    const notches = penrose
      .vertices(start, steps)
      .map((v) => v.corners)
      .filter((k) => k[notch] > 0);
    const filled = notches.filter((k) => k[0] + k[1] + k[2] === 2 && k[3] + k[4] + k[5] === 1).length;
    return [notches.length, filled];
  };

  it("keeps the engine's constants, its matrix powers and its tiles' areas", () => {
    expectEngineConstants([penrose], c.constants, ["START", "START_STEPS"]);
    const powers = c.substitution.map((_, n) => substitution(n));
    expect(differences(c.substitution, powers)).toEqual([]);
    expect(differences(c.areas, { kite: penrose.tileArea("kite"), dart: penrose.tileArea("dart") })).toEqual([]);
  });

  it("cuts the sun and the star as the engine does: the counts, the kept halves and their corners, the vertices", () => {
    for (const k of c.patches) {
      const start = k.start as penrose.Start;
      const halves = penrose.patch(start, k.steps);
      const corners = penrose.vertices(start, k.steps);
      const kept = halves.filter((_, i) => i % k.every === 0);
      const port = {
        start: k.start,
        steps: k.steps,
        figures: penrose.figures(start, k.steps),
        tally: penrose.tally(start, k.steps),
        corner_patterns: cornerPatterns(start, k.steps),
        notches: notchesFilled(start, k.steps),
        count: halves.length,
        every: k.every,
        halves: kept,
        xy: kept.map((h) => [...penrose.xy(h.a), ...penrose.xy(h.b), ...penrose.xy(h.c)]),
        areas: kept.map(penrose.halfArea),
        vertex_count: corners.length,
        every_vertex: k.every_vertex,
        vertices: corners.filter((_, i) => i % k.every_vertex === 0),
      };
      expect(differences(k, port)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => penrose.patch("rhomb" as penrose.Start, 1)).toThrow(/starts as one of/);
    expect(() => penrose.patch("sun", 8)).toThrow(/0 to 7 times/);
    expect(() => penrose.vertices("star", -1)).toThrow(/0 to 7 times/);
    expect(() => penrose.patch("sun", 1.5)).toThrow(/0 to 7 times/);
    expect(() => penrose.tileArea("rhomb" as penrose.Kind)).toThrow(/a kite or a dart/);
  });
});

describe("floating over graphite's port (graphite)", () => {
  const c = cases.graphite;
  const g = graphite;
  const num = (v: number | null) => v as number;

  it("keeps the engine's constants", () => {
    expectEngineConstants([g, shared], c.constants, ["START_RING_M"]);
  });

  it("answers the ring's field, the cube, the floor's push and the pulls as the engine does", () => {
    const field = c.field.map(([h]) => [h, g.fieldT(h), g.gradientTM(h), g.curvatureTM2(h)]);
    expect(differences(c.field, field)).toEqual([]);
    const cubes = c.cubes.map(([edge]) => [edge, g.momentAM2(edge), g.massKg(edge)]);
    expect(differences(c.cubes, cubes)).toEqual([]);
    const floor = c.floor.map(([m, a, chi]) => [m, a, chi, g.floorPushN(m, a, chi), g.floorStiffnessNM(m, a, chi)]);
    expect(differences(c.floor, floor)).toEqual([]);
    const pulls = c.pulls.map(([m, h]) => [m, h, g.pullN(m, h)]);
    expect(differences(c.pulls, pulls)).toEqual([]);
    const below = c.below.map(([m, p]) => [m, p, g.belowForPullM(num(m), num(p))]);
    expect(differences(c.below, below)).toEqual([]);
    const sideways = c.sideways.map(([m, h]) => [m, h, g.sidewaysNM(m, h)]);
    expect(differences(c.sideways, sideways)).toEqual([]);
    const bounces = c.bounces.map(([k, m]) => [k, m, g.bounceHz(k, m)]);
    expect(differences(c.bounces, bounces)).toEqual([]);
    const products = c.products.map(([rho, chi]) => [rho, chi, g.levitationProductT2M(rho, chi)]);
    expect(differences(c.products, products)).toEqual([]);
  });

  it("finds every rest, hump, turning point and window as the engine does", () => {
    const levitators = c.levitators.map((k) => {
      const lev = k.levitator as graphite.Levitator;
      return {
        levitator: k.levitator,
        window: g.window(lev),
        rings: k.rings.map(({ ring_m }) => ({
          ring_m,
          figures: g.figures(lev, ring_m),
          stuck: g.figures(lev, ring_m, true),
          turning_m: g.turningM(lev, ring_m),
          hump_m: g.humpM(lev, ring_m),
        })),
      };
    });
    expect(differences(c.levitators, levitators)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const lev: graphite.Levitator = { edge_m: 0.005, floor: "pyrolytic" };
    expect(() => g.figures({ ...lev, edge_m: 0.002 }, 0.16)).toThrow(/3 to 10 mm/);
    expect(() => g.window({ ...lev, floor: "wood" as graphite.Floor })).toThrow(/a floor of/);
    expect(() => g.turningM({ ...lev, edge_m: 0.011 }, 0.16)).toThrow(/3 to 10 mm/);
    expect(() => g.rest(lev, 0.08)).toThrow(/90 to 200 mm/);
    expect(() => g.humpM(lev, 0.21)).toThrow(/90 to 200 mm/);
    expect(() => g.fieldT(0)).toThrow(/below the ring's face/);
    expect(() => g.floorPushN(0.1, 0, 1e-4)).toThrow(/over the floor/);
    expect(() => g.floorStiffnessNM(0.1, 0.003, -1)).toThrow(/over the floor/);
    expect(() => g.momentAM2(0)).toThrow(/some size/);
    expect(() => g.massKg(0)).toThrow(/some size/);
    expect(() => g.belowForPullM(0.1, 0)).toThrow(/some size/);
    expect(() => g.sidewaysNM(0.1, 0.005)).toThrow(/turns/);
    expect(() => g.bounceHz(1, 0)).toThrow(/some mass/);
    expect(() => g.levitationProductT2M(1000, 0)).toThrow(/density/);
  });
});

describe("the rattleback's port (rattleback)", () => {
  const c = cases.rattleback;
  const TIMES = [0.0, 0.3, 2.0, 30.0];

  // Garcia & Hubbard's time for reversal (eqs. 56, 58) and the turns until
  // then (derived from eq. 53), which the page states only as formulas,
  // written out here as the engine has them, from the port's spin, energy and
  // coefficients; null without skew.
  const ghBack = (stone: rattleback.Stone, start: rattleback.State) => {
    const nI = rattleback.spinRadS(start);
    const e = rattleback.energy(stone, start) * shared.G * stone.height_m;
    const n0 = Math.sqrt((2 * e) / (stone.gamma * stone.height_m ** 2));
    const [kPitch, kRoll] = rattleback.coefficients(stone);
    const k = kPitch * nI > 0 ? Math.abs(kPitch) : Math.abs(kRoll);
    const ni = Math.abs(nI);
    if (k === 0 || n0 <= ni) return { reversal_s: null, turns: null };
    return {
      reversal_s: Math.log((n0 + ni) / (n0 - ni)) / (n0 * k),
      turns: Math.log((n0 * n0) / (n0 * n0 - nI * nI)) / (2 * Math.PI * k),
    };
  };

  it("runs on the engine's constants", () => {
    expectEngineConstants([rattleback], c.constants);
  });

  it("finds each stone's modes, contacts, starts and Garcia & Hubbard's spin as the engine does", () => {
    for (const k of c.stones) {
      const stone = rattleback.makeStone(k.stone);
      const spun = k.spins.map((n) => rattleback.spun(stone, n));
      const starts = [...spun, rattleback.tapped(stone, "end"), rattleback.tapped(stone, "side")];
      const port = {
        stone,
        time_unit_s: rattleback.timeUnitS(stone),
        modes: rattleback.modes(stone),
        coefficients: rattleback.coefficients(stone),
        contacts: c.ups.map((u) => rattleback.contactM(stone, u)),
        spins: k.spins,
        starts,
        energies: starts.map((s) => rattleback.energy(stone, s)),
        figures: starts.map((s) => rattleback.figures(stone, s)),
        gh: spun.map((s) => ({
          spin: TIMES.map((t) => rattleback.ghSpinRadS(stone, s, t)),
          ...ghBack(stone, s),
        })),
      };
      expect(differences(k, port)).toEqual([]);
    }
  });

  it.each(c.runs.map((r) => [r.name, r] as const))("runs the stone as the engine does: %s", (_name, r) => {
    const stone = rattleback.makeStone(r.stone);
    const ran = rattleback.run(stone, r.start as rattleback.State, r.duration_s, r.every_s);
    expect(differences(r.run, ran)).toEqual([]);
  });

  it("advances the twin frame by frame as the engine does, until it turns back", () => {
    const f = c.frames;
    const stone = rattleback.makeStone();
    let state = rattleback.spun(stone, 0.1 * Math.sqrt(shared.G / stone.height_m));
    const kept: rattleback.State[] = [];
    let k = 0;
    while (state.back_s === null) {
      state = rattleback.advance(stone, state, f.frames[k % f.frames.length]);
      k += 1;
      if (k % 5 === 0) kept.push(state);
    }
    expect(differences(f, { frames: f.frames, count: k, kept, last: state })).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => rattleback.makeStone({ height_m: 1 })).toThrow(/0.5 to 50 cm/);
    expect(() => rattleback.makeStone({ along: 0.7 })).toThrow(/φ < θ/);
    expect(() => rattleback.makeStone({ skew_deg: 50 })).toThrow(/−45°/);
    expect(() => rattleback.makeStone({ beta: 14 })).toThrow(/1 < β < α/);
    expect(() => rattleback.makeStone({ gamma: 20 })).toThrow(/triangle/);
    expect(() => rattleback.makeStone({ along: 0.6, across: 0.62 })).toThrow(/pitches faster/);
    const stone = rattleback.makeStone();
    const tap = rattleback.tapped(stone, "end");
    expect(() => rattleback.spun(stone, 0)).toThrow(/one way or the other/);
    expect(() => rattleback.spun(stone, 10)).toThrow(/at most/);
    expect(() => rattleback.tapped(stone, "top" as rattleback.Push)).toThrow(/an end or a side/);
    expect(() => rattleback.advance(stone, tap, -1)).toThrow(/forwards/);
    expect(() => rattleback.ghSpinRadS(stone, tap, 0)).toThrow(/starts from a spin/);
    expect(() => rattleback.ghSpinRadS(stone, rattleback.spun(stone, 1), -1)).toThrow(/from the push on/);
    expect(() => rattleback.run(stone, tap, 0, 0.01)).toThrow(/5000 time units/);
    expect(() => rattleback.run(stone, tap, 1, 2)).toThrow(/at least once/);
  });
});

describe("Coriolis at the billiard table's port (billiards)", () => {
  const c = cases.billiards;
  const places = (r: billiards.Run) =>
    [...[0.0, 0.25, 0.5, 1.0].map((share) => r.slide_s * share), r.slide_s + 0.5, r.slide_s + 3.0].map((t) =>
      billiards.position(r, t),
    );

  it("hits, slides, rolls and sums up every shot as the engine does", () => {
    expectEngineConstants([billiards, shared], c.constants);
    expect(differences(c.spins, [-0.5, -0.4, 0.0, 0.1, 0.4, 0.5].map(billiards.spinRatio))).toEqual([]);
    expect(
      differences(
        c.headings,
        [
          [0.0, 0.0],
          [1.0, 0.0],
          [0.3, -2.0],
          [-1.0, 1.0],
        ].map(([x, y]) => billiards.headingDeg(x, y)),
      ),
    ).toEqual([]);
    for (const k of c.shots) {
      const s = k.shot;
      const shot = billiards.makeShot(s.cut_deg, s.tip, s.speed_m_s, s.friction);
      const h = billiards.hit(shot);
      expect(
        differences(k, {
          shot,
          hit: h,
          cue_places: places(h.cue),
          target_places: places(h.target),
          figures: billiards.figures(shot),
        }),
      ).toEqual([]);
    }
  });

  it("refuses a shot the engine refuses and a time before the hit", () => {
    expect(() => billiards.makeShot(-1, 0.4, 2, 0.2)).toThrow(/cut angle/);
    expect(() => billiards.makeShot(89, 0.4, 2, 0.2)).toThrow(/cut angle/);
    expect(() => billiards.makeShot(30, 0.6, 2, 0.2)).toThrow(/half the radius/);
    expect(() => billiards.makeShot(30, 0.4, 0, 0.2)).toThrow(/m\/s/);
    expect(() => billiards.makeShot(30, 0.4, 2, 1)).toThrow(/friction/);
    expect(() => billiards.position(billiards.hit(billiards.makeShot(30, 0.4, 2, 0.2)).cue, -0.1)).toThrow(/hit/);
  });
});

describe("Galileo's bells' port (ramp)", () => {
  const c = cases.ramp;

  it("keeps the engine's bounds and the bells' fading", () => {
    expectEngineConstants([ramp], c.constants);
    const tones = c.bell_hz.map((_, k) => ramp.bellHz(k));
    expect(differences(c.bell_hz, tones)).toEqual([]);
    expect(differences(c.ring_level, c.since_s.map(ramp.ringLevel))).toEqual([]);
  });

  it("places the ball, let go and pushed, and rings every set of bells on every track as the engine does", () => {
    for (const k of c.tracks) {
      const r = ramp.checkRamp(k.ramp);
      const bells = [
        ...[1, 5, 6, 7].map((n) => ramp.evenBells(r, n)),
        ...[6, 7].map((n) => ramp.equalBells(r, n)),
        k.bells[6].bells,
      ];
      expect(
        differences(k, {
          ramp: r,
          times: k.times,
          places: [false, true].map((pushed) => k.times.map((t) => ramp.placeM(r, t, pushed))),
          speeds: [false, true].map((pushed) => k.times.map((t) => ramp.speedMS(r, t, pushed))),
          bells: bells.map((b) => ({
            bells: b,
            figures: ramp.figures(r, b),
            rings: [false, true].map((pushed) => ramp.rings(r, b, pushed)),
          })),
        }),
      ).toEqual([]);
      // The times are the engine's shares of the run, read back.
      const times = [0, 0.1, 0.5, 0.999, 1, 1.001, 1.5, 2, 2.5].map((s) => s * ramp.runS(r));
      expect(differences(k.times, times)).toEqual([]);
    }
  });

  it("refuses a track, a set of bells and a time the engine refuses", () => {
    const r = c.tracks[0].ramp;
    expect(() => ramp.checkRamp({ ...r, angle_deg: 0.4 })).toThrow(/slope/);
    expect(() => ramp.checkRamp({ ...r, length_m: 7 })).toThrow(/track runs/);
    expect(() => ramp.checkRamp({ ...r, ball_m: 0.2 })).toThrow(/across/);
    expect(() => ramp.checkRamp({ ...r, groove_m: 0.037 })).toThrow(/groove/);
    expect(() => ramp.checkRamp({ ...r, mass_kg: 0 })).toThrow(/weighs/);
    expect(() => ramp.placeM(r, -0.1)).toThrow(/counted/);
    expect(() => ramp.speedMS(r, Number.NaN, true)).toThrow(/counted/);
    expect(() => ramp.ringLevel(-1)).toThrow(/counted/);
    expect(() => ramp.rings(r, [0.5, 0.4])).toThrow(/in order/);
    expect(() => ramp.rings(r, [0.5, 0.505])).toThrow(/in order/);
    expect(() => ramp.rings(r, [0.5, 2.1])).toThrow(/in order/);
    expect(() => ramp.rings(r, [])).toThrow(/1 to 7 bells/);
    expect(() => ramp.evenBells(r, 8)).toThrow(/1 to 7 bells/);
    expect(() => ramp.equalBells(r, 2.5)).toThrow(/1 to 7 bells/);
    expect(() => ramp.bellHz(7)).toThrow(/numbered/);
  });
});

describe("the warm front's port (front)", () => {
  const c = cases.front;

  it("keeps the engine's constants, its depths and its bounds", () => {
    expectEngineConstants([front], c.constants);
  });

  it("answers the lapse rate and every cloud base as the engine does", () => {
    expect(
      differences(
        { dry_lapse_k_m: c.dry_lapse_k_m, cloud_base_m: c.cloud_base_m },
        {
          dry_lapse_k_m: front.dryLapse(),
          cloud_base_m: c.spreads.map(([warm, dew]) => front.cloudBaseM(warm, dew)),
        },
      ),
    ).toEqual([]);
  });

  it("runs every front to its wall and lifts its air as the engine does", () => {
    for (const k of c.fronts) {
      const f = k.front as front.Front;
      expect(
        differences(k, {
          front: f,
          figures: front.figures(f),
          mean_k: front.meanK(f),
          times_s: c.shares.map((share) => front.wallS(f) * share),
          front_m: k.times_s.map((t) => front.frontM(f, t)),
          parcel_c: c.heights_m.map((h) => front.parcelC(f, h)),
        }),
      ).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const f = c.fronts[0].front as front.Front;
    expect(() => front.frontM(f, -1)).toThrow(/from the gate/);
    expect(() => front.cloudBaseM(10, 11)).toThrow(/dew point/);
    expect(() => front.parcelC(f, -1)).toThrow(/height/);
  });
});

describe("the fire whirl's port (tornado)", () => {
  const c = cases.tornado;

  it("keeps the engine's constants, its exhibit and its bounds", () => {
    // The start comes with the defaults, the pools' growth is prose: neither is the page's.
    expectEngineConstants([tornado], c.constants, ["POOL_GROWTH", "ANGLE_DEG", "POWER_KW"]);
  });

  it("answers the circulation, the heights and the vortex as the engine does", () => {
    const gamma = tornado.circulationM2S(c.constants.ANGLE_DEG);
    // Rayleigh's discriminant is not ported (the page states it in words):
    // rebuilt here from the port's core, 4Ω² inside it and naught outside.
    const rayleigh = (r: number) => (r <= tornado.CORE_M ? (gamma / (Math.PI * tornado.CORE_M ** 2)) ** 2 : 0);
    expect(
      differences(
        {
          scale: c.scale,
          angles: c.angles,
          stars: c.stars,
          fires: c.fires,
          swirls: c.swirls,
          rayleigh: c.rayleigh,
          turns: c.turns,
          pulls: c.pulls,
        },
        {
          scale: tornado.circulationScaleM2S(),
          angles: c.angles.map(([a]) => {
            const g = tornado.circulationM2S(a as number);
            return [a, g, tornado.whirlLawM(g), tornado.inFit(g)];
          }),
          stars: c.stars.map(([s]) => [s, tornado.angleDeg(s)]),
          fires: c.fires.map(([q, d]) => [q, d, tornado.plainHeightM(q, d)]),
          swirls: c.radii.map((r) => tornado.swirlMS(gamma, r)),
          rayleigh: c.radii.slice(1).map(rayleigh),
          turns: c.turns.map(([a, r]) => [a, r, tornado.inflowTurnRad(a, r)]),
          pulls: c.angles.map(([a]) => tornado.corePullG(tornado.circulationM2S(a as number))),
        },
      ),
    ).toEqual([]);
  });

  it("states every whirl's figures as the engine does", () => {
    for (const k of c.whirls) {
      const w = k.whirl as tornado.Whirl;
      expect(differences(k, { whirl: w, flame_m: tornado.flameHeightM(w), figures: tornado.figures(w) })).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => tornado.circulationM2S(71)).toThrow(/0 to 70°/);
    expect(() => tornado.circulationScaleM2S(0)).toThrow(/wider than naught/);
    expect(() => tornado.angleDeg(-1)).toThrow(/naught or more/);
    expect(() => tornado.plainHeightM(0)).toThrow(/more than naught/);
    expect(() => tornado.plainHeightM(0.01, 1)).toThrow(/too wide/);
    expect(() => tornado.whirlLawM(-1)).toThrow(/naught or more/);
    expect(() => tornado.swirlMS(1, -1)).toThrow(/naught or more/);
    expect(() => tornado.inflowTurnRad(55, 0.2)).toThrow(/inside the ring/);
  });
});

describe("The ball launcher's port (launcher)", () => {
  const c = cases.launcher;

  it("keeps the engine's ball, air, bounds and step, and its lift's fit", () => {
    expectEngineConstants([launcher, shared], c.constants);
    expect(differences(c.lift_coefficients, c.spin_factors.map(launcher.liftCoefficient))).toEqual([]);
  });

  it("throws, spins and flies every throw, with spin and without, as the engine does", () => {
    for (const k of c.throws) {
      const l = launcher.makeLauncher(k.launcher as launcher.Launcher);
      const spun = launcher.fly(l);
      const plain = launcher.fly(l, false);
      expect(
        differences(k, {
          launcher: l,
          start: launcher.start(l),
          spin: launcher.spinVector(l),
          rates: launcher.rates(launcher.start(l), launcher.spinVector(l), 1.0),
          spun,
          plain,
          figures: launcher.figuresOf(l, spun, plain),
        }),
      ).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const l = c.throws[0].launcher as launcher.Launcher;
    expect(() => launcher.makeLauncher({ ...l, wheel1_m_s: 51 })).toThrow(/rim/);
    expect(() => launcher.makeLauncher({ ...l, wheel1_m_s: 1, wheel2_m_s: 0.5 })).toThrow(/1 m\/s/);
    expect(() => launcher.makeLauncher({ ...l, elevation_deg: 50 })).toThrow(/45°/);
    expect(() => launcher.makeLauncher({ ...l, height_m: 3 })).toThrow(/above the ground/);
    expect(() => launcher.makeLauncher({ ...l, distance_m: 0.5 })).toThrow(/bend/);
    expect(() => launcher.makeLauncher({ ...l, air_kg_m3: 2 })).toThrow(/density/);
    expect(() => launcher.liftCoefficient(-0.1)).toThrow(/spin factor/);
  });
});

describe("the compass needles' port (compass)", () => {
  const c = cases.compass;
  const square = compass.pairs({ lattice: "square", spacing_m: compass.SPACING_M });
  const stirred = compass.stir(square.count, 5);
  /** A state as the engine's writer keeps it: thinned, with the sums taken in order. */
  const kept = (n: compass.Needles) => {
    const sums = [0, 0, 0];
    n.east.forEach((e, i) => {
      sums[0] += e;
      sums[1] += n.north[i];
      sums[2] += n.spin[i];
    });
    return { east: n.east, north: n.north, spin: n.spin, sums };
  };
  // The engine's `advance`, `fields_t` and `run`, built here from the pieces
  // the page steps with (`stepNeedles`, `fillFields`): the port carries no
  // function only a test would call, and the replay is still the engine's,
  // frame by frame, at its own frame (`FRAME_S`, not ported).
  const FRAME = c.constants.FRAME_S;
  const advanced = (p: compass.Pairs, n: compass.Needles, dt: number, magnet: compass.Magnet | null) => {
    const [east, north, spin] = [[...n.east], [...n.north], [...n.spin]];
    compass.stepNeedles(p, east, north, spin, dt, magnet, compass.buffers(p.count));
    return { east, north, spin, t: dt === 0 ? n.t : n.t + dt };
  };
  const fields = (p: compass.Pairs, east: number[], north: number[], magnet: compass.Magnet | null) => {
    const bx = new Array<number>(p.count).fill(0);
    const by = new Array<number>(p.count).fill(0);
    compass.fillFields(p, east, north, magnet, bx, by);
    return [bx, by];
  };
  const replay = (r: (typeof c.runs)[number]) => {
    const spacing = r.spacing_m;
    const p = compass.pairs({ lattice: r.lattice as compass.Lattice, spacing_m: spacing });
    let n: compass.Needles = compass.stir(p.count, r.seed);
    const frames = roundHalfEven(r.duration_s / FRAME);
    const ran = { t: [] as number[], mutual_eps: [] as number[], earth_eps: [] as number[] };
    const seen = { north_share: [] as number[], fastest: [] as number[] };
    for (let frame = 0; frame <= frames; frame++) {
      ran.t.push(n.t);
      ran.mutual_eps.push(compass.mutualEps(p, n.east, n.north, spacing));
      ran.earth_eps.push(compass.earthEps(p, n.east, n.north, spacing));
      seen.north_share.push(compass.northShare(n.east, n.north));
      seen.fastest.push(compass.fastestSpin(n.spin));
      if (frame === frames) break;
      const hand = r.hand !== null && n.t < r.hand[2] ? { x_m: r.hand[0], y_m: r.hand[1] } : null;
      n = advanced(p, n, FRAME, hand);
    }
    return { ...r, ...ran, ...seen, end: kept(n) };
  };

  it("keeps the engine's needle, Earth, magnet, disc and step", () => {
    expectEngineConstants([compass], c.constants, ["MAX_DURATION_S", "FRAME_S"]);
  });

  it("lays out the discs, stirs, sets the arrangements and sums the endless lattices as the engine does", () => {
    for (const lattice of compass.LATTICES) {
      const s = compass.sites(lattice);
      expect(
        differences(c.sites[lattice], {
          count: s.length,
          x: s.map((p) => p[0]),
          y: s.map((p) => p[1]),
          small: compass.sites(lattice, 1.5),
        }),
      ).toEqual([]);
      for (const a of compass.ARRANGEMENTS) {
        const arranged = compass.arranged(lattice, s, a);
        expect(differences(c.arranged[lattice][a], kept(arranged)), `${lattice} ${a}`).toEqual([]);
      }
      const endless = c.endless[lattice];
      expect(
        differences(
          endless.rows,
          [2, 7.5].map((r) => compass.latticeEnergyEps(lattice, "rows", r)),
        ),
      ).toEqual([]);
      expect(
        differences(
          endless.parallel,
          [2, 7.5].map((r) => compass.latticeEnergyEps(lattice, "parallel", r)),
        ),
      ).toEqual([]);
      expect(differences(c.ground[lattice], compass.groundEps(lattice))).toEqual([]);
      expect(differences(c.takeovers[lattice].rows, compass.takeoverM(lattice, "rows"))).toEqual([]);
      expect(differences(c.takeovers[lattice].whirl, compass.takeoverM(lattice, "whirl"))).toEqual([]);
    }
    expect(differences(c.pairs, { count: square.k.length, k: [...square.k], ux: [...square.ux] })).toEqual([]);
    for (const seed of [0, 1, 2 ** 32 - 1])
      expect(differences(c.stir[String(seed) as keyof typeof c.stir], kept(compass.stir(6, seed)))).toEqual([]);
  });

  it("puts the fields of the magnet, two needles and a stirred disc where the engine does", () => {
    const magnet = { x_m: 0, y_m: 0 };
    expect(
      differences(
        c.magnet_fields,
        c.magnet_points.map(([x, y]) => compass.magnetFieldT(x, y, magnet)),
      ),
    ).toEqual([]);
    const two = compass.place(
      [
        [0, 0],
        [0.5, Math.sqrt(3) / 2],
      ],
      compass.SPACING_M,
    );
    expect(differences(c.two_fields, fields(two, [1, -0.6], [0, 0.8], null))).toEqual([]);
    const [bx, by] = fields(square, stirred.east, stirred.north, { x_m: 0.02, y_m: 0.01 });
    expect(differences(c.disc_fields, { bx, by })).toEqual([]);
    expect(
      differences(c.energies, {
        mutual: compass.mutualEps(square, stirred.east, stirred.north, compass.SPACING_M),
        earth: compass.earthEps(square, stirred.east, stirred.north, compass.SPACING_M),
        share: compass.northShare(stirred.east, stirred.north),
      }),
    ).toEqual([]);
    expect(differences(c.swing_s, compass.swingS())).toEqual([]);
    expect(differences(c.north_unit, compass.northUnit())).toEqual([]);
    expect(
      differences(
        c.units,
        [compass.SPACING_M, 0.05, compass.MAX_SPACING_M].map((a) => [compass.unitJ(a), compass.neighbourFieldT(a)]),
      ),
    ).toEqual([]);
    expect(
      differences(c.figures, [
        compass.figures({ lattice: "square", spacing_m: compass.SPACING_M }),
        compass.figures({ lattice: "triangular", spacing_m: compass.MAX_SPACING_M }),
      ]),
    ).toEqual([]);
  });

  // A swarm of needles is chaotic: a last bit rounded the other way would
  // part the two within seconds. The step takes no sine or cosine, so the
  // port lands on the engine's bits, frame by frame and run by run.
  it("steps a frame of any length and runs the discs, the magnet held and lifted, to the engine's last bit", () => {
    for (const f of c.frames) {
      const after = advanced(square, stirred, f.dt_s, { x_m: -0.03, y_m: 0.02 });
      expect(differences(f.after, kept(after))).toEqual([]);
      expect(worst(f.after, kept(after))).toBe(0);
    }
    for (const r of c.runs) {
      const shown = replay(r);
      expect(differences(r, shown)).toEqual([]);
      expect(worst(r, shown)).toBe(0);
    }
  });

  it("settles a stirred disc at 2.5 cm in rows on the square lattice and in patches pointing alike on the triangular", () => {
    // What the page's hint says the reader will see, after the page's first
    // two stirs: twelve seconds on, the needles at rest. On the square
    // lattice neighbours stand as in rows pointing by turns one way and the
    // other (in line the same way, −2ε a pair, side by side opposite, −ε:
    // −1.5ε on the average); on the triangular neighbours point alike, in
    // patches that turn across the disc, so the disc as a whole does not.
    const settle = (lattice: compass.Lattice, seed: number) => {
      const p = compass.pairs({ lattice, spacing_m: compass.SPACING_M });
      const n = compass.stir(p.count, seed);
      const work = compass.buffers(p.count);
      for (let frame = 0; frame < 720; frame++) compass.stepNeedles(p, n.east, n.north, n.spin, FRAME, null, work);
      const points = compass.sites(lattice);
      let pair = 0;
      let alike = 0;
      let count = 0;
      points.forEach(([xa, ya], a) =>
        points.forEach(([xb, yb], b) => {
          const [dx, dy] = [xb - xa, yb - ya];
          if (b <= a || Math.abs(Math.hypot(dx, dy) - 1) > 1e-9) return;
          const dot = n.east[a] * n.east[b] + n.north[a] * n.north[b];
          pair += dot - 3 * (n.east[a] * dx + n.north[a] * dy) * (n.east[b] * dx + n.north[b] * dy);
          alike += dot;
          count++;
        }),
      );
      const whole = Math.hypot(
        n.east.reduce((s, e) => s + e, 0),
        n.north.reduce((s, q) => s + q, 0),
      );
      return { fastest: compass.fastestSpin(n.spin), pair: pair / count, alike: alike / count, whole: whole / p.count };
    };
    for (const seed of [1, 2]) {
      const square = settle("square", seed);
      expect(square.fastest).toBeLessThan(0.1);
      expect(square.pair).toBeLessThan(-1.2);
      const triangular = settle("triangular", seed);
      expect(triangular.fastest).toBeLessThan(0.1);
      expect(triangular.alike).toBeGreaterThan(0.75);
      expect(triangular.whole).toBeLessThan(0.7);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => compass.sites("hexagonal" as compass.Lattice)).toThrow(/square or triangular/);
    expect(() => compass.checkDisc({ lattice: "square", spacing_m: 0.02 })).toThrow(/2.5 cm to 8 cm/);
    expect(() => compass.sites("square", 101)).toThrow(/100 spacings/);
    expect(() => compass.place([], 0.025)).toThrow(/one needle at least/);
    expect(() =>
      compass.place(
        [
          [0, 0],
          [0, 0],
        ],
        0.025,
      ),
    ).toThrow(/share a pivot/);
    expect(() => compass.stir(3, -1)).toThrow(/2³² − 1/);
    expect(() => compass.stir(0, 1)).toThrow(/one to 10 000/);
    expect(() => compass.arranged("square", [[0, 0]], "chaos" as compass.Arrangement)).toThrow(/in a whirl/);
    const one = compass.place([[0, 0]], 0.025);
    const lone = compass.stir(1, 1);
    expect(() => compass.stepNeedles(one, lone.east, lone.north, lone.spin, 1.5, null, compass.buffers(1))).toThrow(
      /0 to 1 s/,
    );
    expect(() => compass.latticeEnergyEps("square", "whirl" as compass.Endless)).toThrow(/rows or parallel/);
    expect(() => compass.latticeEnergyEps("square", "rows", 1)).toThrow(/two spacings/);
  });
});

describe("the slanting mortar lines' port (tiles)", () => {
  const c = cases.tiles;

  it("keeps the engine's constants: the tiles, the filter's two spreads, the grid, the charts, the close view", () => {
    // The offset's upper bound is the engine's refusal; the page's slider stops at a tile.
    expectEngineConstants([tiles], c.constants, ["OFFSET_MAX"]);
  });

  it("sums the engine's error function and blurs a stretch by it as the engine does", () => {
    expect(
      differences(
        { erf: c.erf, blur: c.blur, arcmin: c.arcmin },
        {
          erf: c.erf.map(([x]) => [x, tiles.erf(x)]),
          blur: c.blur.map(([a, b, x, s]) => [a, b, x, s, tiles.blur(a, b, x, s)]),
          arcmin: c.arcmin.map(([w]) => [w, tiles.arcmin(w)]),
        },
      ),
    ).toEqual([]);
  });

  it("filters every wall, reads its pieces' lean and gives its figures as the engine does", () => {
    expect(
      differences(
        c.walls,
        c.walls.map((k) => {
          const w = k.wall as tiles.Wall;
          const [xs, ys] = tiles.band(w);
          const shown = tiles.picture(w, xs, ys);
          const s = tiles.leanSums(xs, ys, shown, tiles.middle(w));
          return {
            wall: w,
            figures: tiles.figures(w),
            // The engine's `filtered` is its picture on a grid of one point.
            filtered: c.points.map(([x, y]) => tiles.picture(w, [x], [y])[0][0]),
            sums: [s.d_re, s.d_im, s.c_re, s.c_im],
            band: shown.flat().filter((_, i) => i % c.stride === 0),
          };
        }),
      ),
    ).toEqual([]);
  });

  it("draws the close view and the three charts as the engine does", () => {
    const zoomed = tiles.zoom({ offset: 0.5, grey: 0.5, mortar: 0.04 })[2];
    expect(
      differences(
        { zoom: c.zoom, greys: c.greys, offsets: c.offsets, widths: c.widths },
        {
          zoom: zoomed.flat().filter((_, i) => i % c.stride === 0),
          greys: c.greys.map((g) => ({
            offset: g.offset,
            mortar: g.mortar,
            tilts: tiles.tiltPathDeg(g.offset, g.mortar)[1],
          })),
          offsets: { ...c.offsets, tilts: tiles.offsetPathDeg(c.offsets.grey, c.offsets.mortar)[1] },
          widths: { ...c.widths, tilts: tiles.widthPathDeg(c.widths.offset, c.widths.grey)[1] },
        },
      ),
    ).toEqual([]);
  });
});

describe("the felt temperature's port (chill)", () => {
  const c = cases.chill;

  it("keeps the engine's constants", () => {
    expectEngineConstants([chill], c.constants);
  });

  it("answers the index, its edges, how it is reported and its bands as the engine does", () => {
    expect(
      differences(
        {
          index: c.index,
          edges: c.edges,
          reported: c.reported,
          risks: c.risks,
          freeze: c.freeze,
          beaufort: c.beaufort,
        },
        {
          index: c.airs.map((t) => c.winds.map((v) => chill.windChillC(t, v))),
          edges: c.edges.map(([t, v]) => [t, v, chill.inRange(t as number, v as number)]),
          reported: c.felts.map((f) => chill.reported(f)),
          risks: c.felts.map((f) => chill.risk(f)),
          freeze: c.bands.map((b) => chill.freezeMinutes(b as chill.Risk)),
          beaufort: c.speeds.map((v) => chill.beaufort(v)),
        },
      ),
    ).toEqual([]);
  });

  it("models the face, its limit and every weather's figures as the engine does", () => {
    expect(
      differences(
        { nusselt: c.nusselt, faces: c.faces, limits: c.limits, chills: c.chills },
        {
          nusselt: c.res.map((re) => chill.nusselt(re)),
          faces: c.airs.map((t) => c.face_winds.map((v) => chill.face(t, v))),
          limits: c.airs.map((t) => chill.limitFeltC(t)),
          chills: c.chills.map((k) => ({ chill: k.chill, figures: chill.figures(k.chill as chill.Chill) })),
        },
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => chill.windChillC(10.5, 30)).toThrow(/10 °C/);
    expect(() => chill.windChillC(-5, 4)).toThrow(/4.8 km\/h/);
    expect(() => chill.windChillC(Number.NaN, 30)).toThrow(/finite/);
    expect(() => chill.beaufort(-1)).toThrow(/naught/);
    expect(() => chill.faceWindMS(-1)).toThrow(/naught/);
    expect(() => chill.nusselt(0.1)).toThrow(/0.2/);
    expect(() => chill.face(-60, 30)).toThrow(/−50 to 10 °C/);
    expect(() => chill.limitFeltC(20)).toThrow(/−50 to 10 °C/);
  });
});

describe("the coloured shadows' port (shadows)", () => {
  const c = cases.shadows;

  it("keeps the engine's constants: the lamps' height and ranges, sRGB's curve and matrix, the outlines", () => {
    expectEngineConstants([shadows], c.constants);
  });

  it("casts every scene's shadows, half-shadows and light at every point as the engine does", () => {
    expect(
      differences(
        c.scenes,
        c.scenes.map((k) => {
          const s = shadows.makeScene(k.scene as shadows.Scene);
          const points = c.points as [number, number][];
          return {
            scene: s,
            figures: shadows.figures(s),
            spans: [0, 1, 2].map((i) => shadows.span(s, i)),
            blocked: points.map(([x, z]) => [0, 1, 2].map((i) => shadows.blocked(s, i, x, z))),
            light: points.map(([x, z]) => shadows.light(s, x, z)),
            mixtures: shadows.mixtures(s),
          };
        }),
      ),
    ).toEqual([]);
  });

  it("encodes, weighs and places every colour as the engine does, and measures every disc", () => {
    expect(
      differences(
        { encoded: c.encoded, screens: c.screens, tristimuli: c.tristimuli, chromaticities: c.chromaticities },
        {
          encoded: c.channels.map((v) => shadows.encode(v)),
          screens: c.rgbs.map((rgb) => shadows.onScreen(rgb)),
          tristimuli: c.rgbs.map((rgb) => shadows.tristimulus(rgb)),
          chromaticities: c.rgbs.map((rgb) => shadows.chromaticity(rgb)),
        },
      ),
    ).toEqual([]);
    expect(
      differences(
        c.discs,
        c.discs.map((d) => ({
          ...d,
          area: shadows.discInside(shadows.OUTLINES[d.shape as shadows.Shape], d.u, d.v, d.r),
        })),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const s = c.scenes[0].scene as shadows.Scene;
    expect(() => shadows.makeScene({ ...s, lamp_m: 0.21 })).toThrow(/0 to 20 cm/);
    expect(() => shadows.makeScene({ ...s, shape: "star" as shadows.Shape })).toThrow(/hand or a rod/);
    expect(() => shadows.makeScene({ ...s, object_x_m: 0.6 })).toThrow(/middle/);
    expect(() => shadows.makeScene({ ...s, object_distance_m: 1.9 })).toThrow(/before every lamp/);
    expect(() => shadows.makeScene({ ...s, red: { ...s.red, distance_m: 3.1 } })).toThrow(/before the wall/);
    expect(() => shadows.makeScene({ ...s, blue: { ...s.blue, brightness: 1.1 } })).toThrow(/brightness/);
    expect(() => shadows.encode(1.5)).toThrow(/0 to 1/);
  });
});

describe("the cloud chamber's port (cloud)", () => {
  const c = cases.cloud;
  const descents = c.descents.map((k) => k.descent as cloud.Descent);
  const handmade = c.handmade as cloud.Event[];
  /** The engine's runs: the page's start, Frisch and Smith's without dilation, another seed. */
  const runs: [cloud.Descent, number, boolean][] = [
    [descents[0], 1963, true],
    [descents[1], 1963, false],
    [descents[3], 7, true],
  ];

  it("keeps the engine's constants and Antoine's curve through the CRC's three points", () => {
    expectEngineConstants([cloud], c.constants, [
      "SIDE_M",
      "HEIGHT_M",
      "TOP_C",
      "PLATE_C",
      "THRESHOLD",
      "RADON_BQ_M3",
      "PRODUCTION_M",
      "GROUND_MEV",
      "LOSS_MEV",
      "SEED",
    ]);
    const vapour = c.vapour.map(([t]) => [t, cloud.vapourPa(t), cloud.latentHeatJMol(t)]);
    expect(differences(c.vapour, vapour)).toEqual([]);
  });

  it("answers every chamber's vapour, peak, layer, figures, muons, alphas and tracks as the engine does", () => {
    for (const k of c.chambers) {
      const ch = cloud.chamberOk(k.chamber as cloud.Chamber);
      const muonRuns = runs.map(([d, seed, dilated]) => cloud.muons(ch, d, seed, 10, dilated));
      const alphaRuns = [1963, 0xffffffff].map((seed) => cloud.alphas(ch, seed, 10));
      const port = {
        chamber: k.chamber,
        heights: k.heights,
        temperatures: k.heights.map((z) => cloud.temperatureC(ch, z)),
        pressures: k.heights.map((z) => cloud.pressurePa(ch, z)),
        saturations: k.heights.map((z) => cloud.saturation(ch, z)),
        peak: cloud.peak(ch),
        layer: cloud.layer(ch),
        figures: descents.map((d) => cloud.figures(ch, d)),
        muons: muonRuns,
        alphas: alphaRuns,
        tracks: [...muonRuns, ...alphaRuns, handmade].map((run) => run.map((e) => cloud.track(ch, e))),
      };
      expect(differences(k, port)).toEqual([]);
    }
  });

  it("flies every muon down, with and without a loss, as the engine does", () => {
    const flown = c.descents.map((k, i) => ({ descent: k.descent, flight: cloud.descend(descents[i]) }));
    expect(differences(c.descents, flown)).toEqual([]);
    const flights = c.flights.map((k) => {
      const [top, ground, path] = k as number[];
      return [top, ground, path, cloud.flight(top, ground, path)];
    });
    expect(differences(c.flights, flights)).toEqual([]);
    const energies = c.energies.map(([e]) => [e, cloud.betaGamma(e), cloud.decayLengthM(e)]);
    expect(differences(c.energies, energies)).toEqual([]);
    const alpha = [cloud.alphaEnergyMeV(), cloud.alphaEnergyMeV(4.871, 226)].concat(
      [
        [5.5, 15.0],
        [3.0, -60.0],
        [9.0, 40.0],
      ].map(([e, t]) => cloud.alphaRangeM(e, t)),
    );
    expect(differences(c.alpha, alpha)).toEqual([]);
  });

  it("refuses a chamber, a height, a muon, an alpha and a run the engine refuses", () => {
    const page = c.chambers[0].chamber as cloud.Chamber;
    expect(() => cloud.chamberOk({ ...page, side_m: 2 })).toThrow(/5 cm to 1 m/);
    expect(() => cloud.chamberOk({ ...page, plate_c: 18 })).toThrow(/at least 5 °C colder/);
    expect(() => cloud.chamberOk({ ...page, threshold: 1 })).toThrow(/above 1, at most 10/);
    expect(() => cloud.vapourPa(-70)).toThrow(/-60 to 40/);
    expect(() => cloud.saturation(page, 0.2)).toThrow(/between the plate and the lid/);
    expect(() => cloud.descentOk({ ...descents[0], ground_mev: 100 })).toThrow(/105\.66 MeV/);
    expect(() => cloud.descentOk({ ...descents[0], production_m: 50 })).toThrow(/100 m to 30 km/);
    expect(() => cloud.flight(1000, 2000, 1000)).toThrow(/loses energy/);
    expect(() => cloud.alphaRangeM(10, 15)).toThrow(/3 to 9 MeV/);
    expect(() => cloud.muons(page, descents[0], -1, 1)).toThrow(/2³² − 1/);
    expect(() => cloud.alphas(page, 1, 20_001)).toThrow(/0 to 20000/);
  });
});

describe("the pupil and the light's port (pupil)", () => {
  const c = cases.pupil;

  it("keeps the engine's constants: Stanley & Davies', the eyes, the age slope, the bounds and the fit", () => {
    expectEngineConstants([pupil], c.constants, ["START_CD_M2", "START_AGE", "START_FIELD_DEG", "START_EYES"]);
  });

  it("answers Stanley & Davies' width, the age's shift and the formula's limit as the engine does", () => {
    const fluxes = c.fluxes.map(([f]) => [f, pupil.stanleyDaviesMm(f), pupil.ageSlope(pupil.stanleyDaviesMm(f))]);
    expect(differences(c.fluxes, fluxes)).toEqual([]);
    const aged = c.aged.map(([d, y]) => [d, y, pupil.agedMm(d, y)]);
    expect(differences(c.aged, aged)).toEqual([]);
    const limits = c.limits.map(([y]) => [y, pupil.limitSpan(y)]);
    expect(differences(c.limits, limits)).toEqual([]);
    const areas = c.areas.map(([d]) => [d, pupil.areaMm2(d), pupil.trolands(1e-4, d), pupil.trolands(1e4, d)]);
    expect(differences(c.areas, areas)).toEqual([]);
  });

  it("answers every observer's figures, span and fit at every luminance as the engine does", () => {
    const observers = c.observers.map((k) => {
      const o = k.observer as pupil.Observer;
      return {
        observer: k.observer,
        span: pupil.span(o),
        fit: pupil.fit(o),
        looks: k.looks.map(([luminance]) => [luminance, pupil.figures(o, luminance as number)]),
      };
    });
    expect(differences(c.observers, observers)).toEqual([]);
  });

  it("refuses an age, a field, eyes, a luminance and a flux the engine refuses", () => {
    const page: pupil.Observer = { age_years: 30, field_deg: 60, eyes: 2 };
    expect(() => pupil.diameterMm({ ...page, age_years: 19 }, 1)).toThrow(/from 20 to 83 years/);
    expect(() => pupil.limitSpan(90)).toThrow(/from 20 to 83 years/);
    expect(() => pupil.diameterMm({ ...page, field_deg: 90 }, 1)).toThrow(/0.4° to 60°/);
    expect(() => pupil.diameterMm({ ...page, eyes: 3 as 2 }, 1)).toThrow(/one eye or in both/);
    expect(() => pupil.diameterMm(page, 0)).toThrow(/cd\/m²/);
    expect(() => pupil.trolands(1e9, 2)).toThrow(/cd\/m²/);
    expect(() => pupil.stanleyDaviesMm(-1)).toThrow(/naught or more/);
  });
});

describe("the mirror's hot spot's port (hotspot)", () => {
  const c = cases.hotspot;
  const litOf = (m: hotspot.Mirror, light: hotspot.Light, k: { hands: number[][] }) => ({
    light,
    image: hotspot.imageM(m.focal_m, light.distance_m),
    spot: hotspot.spotM(m, light),
    zone: hotspot.hotZoneM(m, light),
    ceiling: hotspot.ceilingWM2(m, light),
    hands: k.hands.map(([z]) => [z, hotspot.litRadiusM(m, light, z), hotspot.irradianceWM2(m, light, z)]),
  });

  it("keeps the engine's constants: σ, the lamp's shares, the sun, the skin's lines and the page's ranges", () => {
    // The visible share is a figure of the texts only.
    expectEngineConstants([hotspot], c.constants, ["START_SOURCE", "START_HAND_M", "VISIBLE_SHARE"]);
  });

  it("answers the sun's disc, every lamp's intensity and radiance, the vergences and the images as the engine does", () => {
    expect(differences(c.sun, { solid_angle: hotspot.sunSolidAngleSr(), light: hotspot.sunLight() })).toEqual([]);
    const lamps = c.lamps.map((k) => {
      const lamp = k.lamp as hotspot.Lamp;
      return { lamp: k.lamp, intensity: hotspot.lampIntensityWSr(lamp), radiance: hotspot.lampRadiance(lamp) };
    });
    expect(differences(c.lamps, lamps)).toEqual([]);
    const vergences = c.vergences.map(([f, g]) => [f, g, hotspot.vergence(f!, g!), hotspot.imageM(f!, g!)]);
    expect(differences(c.vergences, vergences)).toEqual([]);
  });

  it("answers every mirror's glow, light, zone and figures, lamps and the sun, at every hand as the engine does", () => {
    const lampsUsed = c.lamps.map((k) => k.lamp as hotspot.Lamp);
    const mirrors = c.mirrors.map((k) => {
      const m = k.mirror as hotspot.Mirror;
      return {
        mirror: k.mirror,
        lamps: lampsUsed.map((lamp, i) => litOf(m, hotspot.lampLight(lamp), k.lamps[i])),
        sun: litOf(m, hotspot.sunLight(), k.sun),
        figures: k.figures.map(([lamp, source, z]) => [
          lamp,
          source,
          z,
          hotspot.figures(m, lamp as hotspot.Lamp, source as hotspot.Source, z as number),
        ]),
      };
    });
    expect(differences(c.mirrors, mirrors)).toEqual([]);
  });

  it("answers the lamp's equivalent distance, the black card and the skin's lines as the engine does", () => {
    const lamp = c.lamps[0].lamp as hotspot.Lamp;
    const powers = c.powers.map(([e]) => [e, hotspot.equivalentM(lamp, e!), hotspot.cardK(e!), hotspot.skinLevel(e!)]);
    expect(differences(c.powers, powers)).toEqual([]);
  });

  it("refuses a mirror, a lamp, a hand, a light and an irradiance the engine refuses", () => {
    const mirror: hotspot.Mirror = { diameter_m: 1.2, focal_m: 1, reflectance: 0.9 };
    const lamp: hotspot.Lamp = { power_w: 250, face_m: 0.125, distance_m: 3 };
    expect(() => hotspot.checkMirror({ ...mirror, focal_m: 0.1 })).toThrow(/0.2 to 5 m/);
    expect(() => hotspot.checkMirror({ ...mirror, diameter_m: 2.5 })).toThrow(/twice its focal length/);
    expect(() => hotspot.checkMirror({ ...mirror, reflectance: 0 })).toThrow(/more than nothing/);
    expect(() => hotspot.checkLamp({ ...lamp, power_w: 5 })).toThrow(/10 to 2000 W/);
    expect(() => hotspot.checkLamp({ ...lamp, face_m: 0.6 })).toThrow(/1 to 50 cm/);
    expect(() => hotspot.checkLamp({ ...lamp, distance_m: 0.1 })).toThrow(/its face's width/);
    expect(() => hotspot.figures(mirror, lamp, "moon" as hotspot.Source, 1)).toThrow(/lamp's or the sun's/);
    expect(() => hotspot.figures(mirror, lamp, "lamp", 0)).toThrow(/in front of the mirror/);
    expect(() => hotspot.cardK(-1)).toThrow(/naught or more/);
  });
});

describe("conic sections of light's port (conics)", () => {
  const c = cases.conics;
  const setupOf = (k: (typeof c.setups)[number]) => k.setup as conics.Setup;

  it("keeps the engine's constants: the bounds, the screen and the curves' names, the start the defaults' own", () => {
    expectEngineConstants([conics], c.constants, ["HALF_ANGLE_DEG", "TILT_DEG", "DISTANCE_M"]);
  });

  it("answers every setup's figures, Dandelin's spheres and the spot at every turn as the engine does", () => {
    const setups = c.setups.map((k) => ({
      setup: k.setup,
      figures: conics.figures(setupOf(k)),
      spheres: conics.spheres(setupOf(k)),
      at: k.at.map(([phi]) => [phi, conics.atSpot(setupOf(k), phi as number)]),
    }));
    expect(differences(c.setups, setups)).toEqual([]);
  });

  it("puts the bare spot where the spot's figures do, and none where the beam points away", () => {
    for (const k of c.setups) {
      for (const [phi, at] of k.at) {
        const found = conics.spot(setupOf(k), phi as number);
        const engine = at as { u_m: number; v_m: number } | null;
        expect(differences(engine && [engine.u_m, engine.v_m], found)).toEqual([]);
      }
    }
  });

  it("refuses a cone, a screen, an axle and a turn the engine refuses", () => {
    const page: conics.Setup = { half_angle_deg: 30, tilt_deg: 60, distance_m: 1 };
    expect(() => conics.figures({ ...page, half_angle_deg: 5 })).toThrow(/10° to 60°/);
    expect(() => conics.kind({ ...page, tilt_deg: 95 })).toThrow(/10° to 90°/);
    expect(() => conics.spheres({ ...page, distance_m: 2 })).toThrow(/0.3 to 1.5 m/);
    expect(() => conics.eccentricity({ ...page, half_angle_deg: Number.NaN })).toThrow(/10° to 60°/);
    expect(() => conics.spot(page, Number.POSITIVE_INFINITY)).toThrow(/finite angle/);
  });
});

describe("one shadow for every triangle's port (triangles)", () => {
  const c = cases.triangles;
  type Vec3 = triangles.Vec3;
  /** Rounding's dust to naught: a flat pose's 10⁻¹⁴ degrees, a fit's 10⁻¹⁷ m², which
   *  the last bit of a sine moves by their own size between the engine and the port. */
  const flush = (x: unknown): unknown => {
    if (typeof x === "number") return Math.abs(x) < 1e-9 ? 0 : x;
    if (Array.isArray(x)) return x.map(flush);
    if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, flush(v)]));
    return x;
  };
  const same = (engine: unknown, port: unknown) => expect(differences(flush(engine), flush(port))).toEqual([]);

  it("keeps the engine's constants: the wall, the bounds, the four triangles, the steps", () => {
    expectEngineConstants([triangles], c.constants, ["LAMP_M", "START_TRIANGLE", "START_DISTANCE_M"]);
  });

  it("answers the wall, the light, its spread, every solution and every pose from five lamps as the engine does", () => {
    const lamps = c.lamps.map((k) => {
      const h = k.lamp_m;
      return {
        lamp_m: h,
        targets: triangles.targets(h),
        rays: triangles.rays(h),
        spread_deg: triangles.spreadDeg(h),
        solve: Object.fromEntries(triangles.NAMES.map((n) => [n, triangles.solve(h, triangles.TRIANGLES[n])])),
        poses: Object.fromEntries(
          triangles.NAMES.map((n) => [n, triangles.poses(h, n).map((p) => [p, triangles.steepnessDeg(p)])]),
        ),
      };
    });
    same(c.lamps, lamps);
  });

  it("lays every held triangle in, cuts, fits, throws its shadow and measures its miss as the engine does", () => {
    same(c.held, Object.fromEntries(triangles.NAMES.map((n) => [n, triangles.held(n)])));
    const setups = c.setups.map((k) => {
      const setup = k.setup as triangles.Setup;
      return { setup: k.setup, cut: triangles.cut(setup), figures: triangles.figures(setup) };
    });
    same(c.setups, setups);
    const fits = c.fits.map(([own, target]) => [
      own,
      target,
      triangles.fit(
        own as [triangles.Vec2, triangles.Vec2, triangles.Vec2],
        target as [triangles.Vec2, triangles.Vec2, triangles.Vec2],
      ),
    ]);
    same(c.fits, fits);
    same(
      c.shadows,
      c.shadows.map(([p, h]) => [p, h, triangles.shadow(p as Vec3, h as number)]),
    );
    same(
      c.cross_ratios,
      c.cross_ratios.map(([q]) => [q, triangles.crossRatio(...(q as [number, number, number, number]))]),
    );
  });

  it("draws the map of the shapes the light can cut from 0.5 m and 2 m as the engine does, every count alike", () => {
    const maps = c.maps.map(([h]) => [h, triangles.shapes(h as number).map((s) => [...s.angles, s.count])]);
    expect(maps).toEqual(c.maps);
  });

  it("refuses a lamp, a triangle, a plane and sides the engine refuses", () => {
    const page: triangles.Setup = { lamp_m: 2, triangle: "thin", tilt_deg: 0, turn_deg: 0, distance_m: 1 };
    expect(() => triangles.figures({ ...page, lamp_m: 0.4 })).toThrow(/0.5 to 4 m/);
    expect(() => triangles.figures({ ...page, triangle: "square" as triangles.Name })).toThrow(/page's four/);
    expect(() => triangles.figures({ ...page, tilt_deg: 90 })).toThrow(/tilted by at most 89°/);
    expect(() => triangles.figures({ ...page, turn_deg: Number.NaN })).toThrow(/turned by at most 89°/);
    expect(() => triangles.figures({ ...page, lamp_m: 1, distance_m: 1.5 })).toThrow(/between 2 cm/);
    expect(() => triangles.solve(2, [0.1, 0.2, 0.4])).toThrow(/make a triangle/);
    expect(() => triangles.solve(5, [0.3, 0.4, 0.5])).toThrow(/0.5 to 4 m/);
    expect(() => triangles.spreadDeg(0.1)).toThrow(/0.5 to 4 m/);
  });
});

describe("floating on air's port (hover)", () => {
  const c = cases.hover;

  it("keeps the engine's constants, its three discs and the holes' open share", () => {
    expectEngineConstants([hover], c.constants);
    expect(differences(c.presets, hover.PRESETS)).toEqual([]);
    expect(differences(c.open_share, hover.openShare())).toEqual([]);
    const feeds = c.feeds.map(([s, p]) => [s, p, hover.feedMS(s, p)]);
    expect(differences(c.feeds, feeds)).toEqual([]);
  });

  it("answers every disc on every table, its gap, pressures, drags, figures and motion, as the engine does", () => {
    const discs = c.discs.map((k) => {
      const d = hover.checkDisc(k.disc as hover.Disc);
      return {
        disc: k.disc,
        area_m2: hover.areaM2(d),
        rim_m: hover.rimM(d),
        front_m2: hover.frontM2(d),
        cushion_pa: hover.cushionPa(d),
        front_kg_m: hover.frontKgM(d),
        tables: k.tables.map((t) => {
          const s = t.supply_pa;
          return {
            supply_pa: s,
            lifts: hover.lifts(d, s),
            flow_m3_s: hover.flowM3S(d, s),
            gap_m: hover.gapM(d, s),
            rim_speed_m_s: hover.rimSpeedMS(d, s),
            exit_pa: hover.exitPa(d, s),
            film_pa: hover.filmPa(d, s),
            film_n_s_m: hover.filmNSM(d, s),
            momentum_kg_s: hover.momentumKgS(d, s),
            pressures: t.pressures.map(([share]) => [share, hover.pressurePa(d, s, share)]),
            drags: t.drags.map(([v]) => [v, hover.drags(d, s, v as number)]),
            figures: t.figures.map(([p]) => [p, hover.figures(d, s, p as number)]),
            motions: t.motions.map(([p, time]) => [p, time, hover.motion(d, s, p as number, time as number)]),
          };
        }),
      };
    });
    expect(differences(c.discs, discs)).toEqual([]);
  });

  it("slides on the bare table as the engine does", () => {
    const slides = c.slides.map(([p]) => [p, hover.slideM(p), hover.slideS(p)]);
    expect(differences(c.slides, slides)).toEqual([]);
    const slid = c.slid.map(([p, time]) => [p, time, hover.slideAt(p as number, time as number)]);
    expect(differences(c.slid, slid)).toEqual([]);
  });

  it("refuses a disc, a table, a push, a time, a place and a speed the engine refuses", () => {
    const puck = hover.PRESETS.puck;
    expect(() => hover.checkDisc({ ...puck, diameter_m: 0.6 })).toThrow(/1 cm to 50 cm/);
    expect(() => hover.checkDisc({ ...puck, mass_kg: 0 })).toThrow(/0.1 g to 2 kg/);
    expect(() => hover.checkDisc({ ...puck, thickness_m: Number.NaN })).toThrow(/0.05 mm to 5 cm/);
    expect(() => hover.figures({ ...puck, mass_kg: 3 }, 150, 1)).toThrow(/0.1 g to 2 kg/);
    expect(() => hover.lifts(puck, 0.5)).toThrow(/1 to 2000 Pa/);
    expect(() => hover.figures(puck, 150, 6)).toThrow(/naught to 5 m\/s/);
    expect(() => hover.glideM(puck, 150, 1, -1)).toThrow(/from naught on/);
    expect(() => hover.glideTotalM(hover.PRESETS.coin, 150, 1)).toThrow(/only a floating disc/);
    expect(() => hover.pressurePa(puck, 150, 1.5)).toThrow(/naught to its rim/);
    expect(() => hover.feedMS(150, -1)).toThrow(/naught or more/);
    expect(() => hover.drags(puck, 150, -1)).toThrow(/naught or more/);
  });
});

// An electron's path is chaotic: the port flies it on the engine's bits, step
// for step, and the cases hold every flight to naught, as the pit's are. Held
// as JSON's shortest round trip of each number, which is the number to the
// bit, but for naught's sign: the JSON import reads the engine's −0.0 as 0.
describe("the terrella's port (terrella)", () => {
  const c = cases.terrella;
  const bits = (x: unknown) => JSON.stringify(x);
  /** Electrons `first` to `first + count − 1`, sent as the page sends them: launched and flown. */
  const sent = (f: terrella.Frame, first: number, count: number, keep = 0) =>
    Array.from({ length: count }, (_, i) => terrella.fly(f, ...terrella.launch(f, terrella.SEED, first + i), keep));

  it("keeps the engine's constants", () => {
    // The page's start comes with the defaults, and it sends its stream one by one.
    expectEngineConstants([terrella], c.constants, ["FIELD_T", "ENERGY_EV", "TILT_DEG", "MOST_ELECTRONS"]);
  });

  it("sums the tilt's series, halves Störmer's boundary and draws the stream's numbers as the engine does", () => {
    expect(bits(c.series.map(([deg]) => [deg, ...terrella.cosSin((deg * Math.PI) / 180)]))).toBe(bits(c.series));
    expect(bits(c.cosines.map(([r]) => [r, terrella.stormerCosine(r)]))).toBe(bits(c.cosines));
    for (const [seed, draws] of Object.entries(c.uniforms)) {
      const draw = terrella.uniforms(Number(seed));
      expect(bits(draws.map(() => draw()))).toBe(bits(draws));
    }
  });

  it("answers every setting's figures, window and launches, and flies its first electrons, bit for bit", () => {
    const starts = [
      [1, 0],
      [1, 1],
      [1, 39],
      [0, 7],
      [2 ** 32 - 1, 2],
    ] as const;
    for (const k of c.settings) {
      const t = k.terrella as terrella.Terrella;
      const f = terrella.frame(t);
      // The figures go through `acos`, which V8 and glibc may round apart.
      expect(differences(k.figures, terrella.figures(t))).toEqual([]);
      expect(bits(f)).toBe(bits(k.frame));
      expect(bits(terrella.window(f))).toBe(bits(k.window));
      const launches = starts.map(([seed, n]) => terrella.launch(f, seed, n));
      expect(bits(launches)).toBe(bits(k.launches));
      // Every step of every flight takes the field: the flights hold it to the bit.
      expect(bits(sent(f, 0, k.flights.length))).toBe(bits(k.flights));
    }
  });

  it("flies the page's stream to the same strikes, the same lowest latitude and the same kept paths", () => {
    const f = terrella.frame(c.settings[0].terrella as terrella.Terrella);
    const flown = sent(f, 0, 3000);
    const struck = flown.flatMap((fl, n) => (fl.strike ? [[n, fl] as const] : []));
    expect(bits(struck)).toBe(bits(c.struck));
    const latitudes = struck.map(([, fl]) => terrella.latitudeDeg(f, fl.strike!));
    expect(differences(c.latitudes, latitudes)).toEqual([]);
    // The page's lowest strike, as it keeps it: the least of the strikes' latitudes, north or south.
    expect(Math.min(...latitudes.map(Math.abs))).toBeCloseTo(c.lowest!, 12);
    const kept = [c.struck[0][0] as number, 0].map((n) => sent(f, n, 1, 5)[0]);
    expect(bits(kept)).toBe(bits(c.kept));
  });

  it("refuses what the engine refuses", () => {
    const f = terrella.frame(c.settings[0].terrella as terrella.Terrella);
    expect(() => terrella.cosSin(2)).toThrow(/right angle/);
    expect(() => terrella.stormerCosine(0)).toThrow(/more than nothing/);
    expect(() => terrella.gyroradiusM(1000, 0)).toThrow(/needs a field/);
    expect(() => terrella.uniforms(-1)).toThrow(/2³² − 1/);
    expect(() => terrella.launch(f, 1, -1)).toThrow(/from naught/);
  });
});

describe("the standing sundial's port (sundial)", () => {
  const c = cases.sundial;
  const SUNDIAL_DAYS = [1, 42, 79, 121, 172, 266, 307, 355, 365];

  it("keeps the engine's constants: the years, the summer time's months, the clock's rounds", () => {
    expectEngineConstants([sundial], c.constants, [
      "WINTERTHUR_LATITUDE_DEG",
      "WINTERTHUR_LONGITUDE_DEG",
      "ZONE_MERIDIAN_DEG",
    ]);
  });

  it("counts the calendar, the summer time and the days since 2000 as the engine does", () => {
    expect(
      differences(
        c.calendar,
        c.calendar.map(({ year: y }) => ({
          year: y,
          leap: sundial.isLeap(y),
          days: sundial.daysInYear(y),
          to_year: sundial.daysToYear(y),
          months: Array.from({ length: 12 }, (_, m) => sundial.monthStart(y, m + 1)),
          sundays: Array.from({ length: 12 }, (_, m) => sundial.lastSunday(y, m + 1)),
          weekdays: [1, 59, 60, 200, 365].map((d) => sundial.weekday(y, d)),
          zones: SUNDIAL_DAYS.map((d) => sundial.zoneH(y, d)),
          j2000: [1, 200].flatMap((d) => [-2.0, 0.0, 11.5, 23.0].map((h) => sundial.daysSinceJ2000(y, d, h))),
        })),
      ),
    ).toEqual([]);
  });

  it("places the Sun, reads every dial at every moment and finds every true time's clock as the engine does", () => {
    const ds = [-1461.5, -0.5, 0.0, 100.25, 9497.5, 9576.0, 9668.35, 36524.5];
    expect(differences(c.suns, ds.map(sundial.sun))).toEqual([]);
    for (const k of c.dials) {
      const dial = sundial.makeDial(k.dial as sundial.Dial);
      const points = [-180, -150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180].map((h) =>
        sundial.hourPoint(dial, h),
      );
      const port = {
        dial: k.dial,
        readings: c.moments.map((m) => sundial.reading(dial, sundial.makeMoment(m))),
        points,
        read: points.map(([x, y]) => sundial.timeReadH(dial, x, y)),
        offsets: [-23.44, 0.0, 10.0, 23.44].map((dec) => sundial.dateOffsetM(dial, dec)),
        clocks: SUNDIAL_DAYS.map((day) => [6.0, 12.0, 15.0].map((t) => sundial.clockForH(dial, 2026, day, t))),
        sky: [-120.0, -45.0, 0.0, 60.0].flatMap((h) =>
          [-23.0, 0.0, 23.0].map((dec) => sundial.skyPosition(dial, h, dec)),
        ),
      };
      expect(differences(k, port)).toEqual([]);
    }
  });

  it("draws the year's true noons, equations of time and declinations as the engine does, leap years too", () => {
    const dial = c.dials[0].dial as sundial.Dial;
    const curve = sundial.yearCurve(dial, 2026);
    const leap = sundial.yearCurve(dial, 2028);
    expect([curve.length, leap.length]).toEqual([c.curve_length, c.leap_length]);
    expect(
      differences(
        c.curve,
        curve.filter((_, i) => i % 7 === 0),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.leap_curve,
        leap.filter((_, i) => i % 61 === 0),
      ),
    ).toEqual([]);
  });

  it("finds the Swiss date and clock of a moment of the browser's clock", () => {
    // 15 December 2026, 14:30 UTC: 15:30 CET; 21 June 2026, 22:30 UTC: 00:30 CEST the next day.
    expect(sundial.momentAt(Date.UTC(2026, 11, 15, 14, 30))).toEqual({ year: 2026, day: 349, clock_h: 15.5 });
    expect(sundial.momentAt(Date.UTC(2026, 5, 21, 22, 30))).toEqual({ year: 2026, day: 173, clock_h: 0.5 });
    expect(sundial.momentAt(Date.UTC(2026, 11, 31, 23, 30))).toEqual({ year: 2027, day: 1, clock_h: 0.5 });
  });

  it("refuses what the engine refuses", () => {
    const dial = c.dials[0].dial as sundial.Dial;
    expect(() => sundial.makeDial({ ...dial, half_width_m: 0.4 })).toThrow(/0.5 to 10 m/);
    expect(() => sundial.makeDial({ ...dial, hand_m: 6 })).toThrow(/hand/);
    expect(() => sundial.makeDial({ ...dial, latitude_deg: 20 })).toThrow(/25° and 80° north/);
    expect(() => sundial.makeDial({ ...dial, longitude_deg: 200 })).toThrow(/longitude/);
    expect(() => sundial.makeMoment({ year: 1995, day: 1, clock_h: 12 })).toThrow(/1996 to 2100/);
    expect(() => sundial.makeMoment({ year: 2026, day: 366, clock_h: 12 })).toThrow(/one of the year's/);
    expect(() => sundial.makeMoment({ year: 2026, day: 1, clock_h: 24.5 })).toThrow(/0 to 24 h/);
  });
});

describe("the sparkling grid's port (hermann)", () => {
  const c = cases.hermann;
  const gridOf = (k: (typeof c.grids)[number]) => k.grid as hermann.Grid;

  it("keeps the engine's constants: Spillmann's fields, the surround, the bounds, the raster, the picture", () => {
    expectEngineConstants([hermann], c.constants);
  });

  it("sums the engine's error function, sizes the field and wraps a Gaussian on the raster as the engine does", () => {
    expect(
      differences(
        { erf: c.erf, fields: c.fields, weights: c.weights },
        {
          erf: c.erf.map(([x]) => [x, hermann.erf(x)]),
          fields: c.fields.map(([e]) => [e, hermann.centreDeg(e), ...hermann.spreads(e)]),
          weights: c.weights.map(([p, x, s]) => [
            p,
            x,
            s,
            Array.from(hermann.weights(p as number, x as number, s as number)),
          ]),
        },
      ),
    ).toEqual([]);
  });

  it("filters every grid, straight in closed form and on the raster, and gives its figures as the engine does", () => {
    expect(
      differences(
        c.grids,
        c.grids.map((k, i) => {
          const g = gridOf(k);
          const [xs, values] = hermann.profile(g);
          const h = (s: number) => hermann.spreads(g.eccentricity_deg)[s];
          const port: Record<string, unknown> = {
            grid: g,
            figures: hermann.figures(g),
            xs,
            profile: values,
            picture: hermann
              .picture(g)
              .flat()
              .filter((_, n) => n % c.stride === 0),
            lines: [0.0, 0.33, -1.1].flatMap((x) => [hermann.onLines(g, x, h(0)), hermann.onLines(g, x, h(1))]),
            luminance: c.points.map(([x, y, step]) => hermann.luminance(g, x, y, step)),
          };
          if (!hermann.exact(g))
            port.cells = hermann
              .raster(g)
              .flatMap((row) => Array.from(row))
              .filter((_, n) => n % c.cell_stride === 0);
          if (c.paths.includes(i)) port.path = hermann.eccentricityPath(g)[1];
          return port;
        }),
      ),
    ).toEqual([]);
  });

  it("refuses a field beyond Spillmann's last figure", () => {
    expect(() => hermann.centreDeg(61)).toThrow(/beyond 60/);
  });
});

describe("the echo tube's port (echo)", () => {
  const c = cases.echo;
  const tubes = c.tubes.map((k) => k.tube as echo.Tube);
  const page = tubes[0];
  const first = (pair: unknown) => (pair as number[])[0];

  it("keeps the engine's constants: the air, the open end's fit, the bounds, the transform and the calls", () => {
    expectEngineConstants([echo], c.constants, [
      "LENGTH_M",
      "DIAMETER_M",
      "AIR_C",
      "CHOSEN_HZ",
      "START_CALL",
      "START_PLACE",
    ]);
  });

  it("sums the series, finds j′₁₁, turns the wave at the open end, fades and transforms as the engine does", () => {
    const bessel = [0, 1, 2].map((m) => c.xs.map((x) => echo.besselJ(m, x)));
    expect(differences(c.bessel, bessel)).toEqual([]);
    expect(differences(c.cross_zero, echo.crossZero())).toEqual([]);
    const turned = c.reflections.map((k) => [first(k), echo.reflection(first(k))]);
    expect(differences(c.reflections, turned)).toEqual([]);
    expect(
      differences(
        c.fades,
        c.fades.map(([t]) => [t, echo.fade(t)]),
      ),
    ).toEqual([]);
    for (const call of echo.CALLS) {
      expect(differences(c.lines[call], echo.lines(call))).toEqual([]);
      const sent = c.calls[call].map((k) => [first(k), echo.callSpectrum(call, first(k))]);
      expect(differences(c.calls[call], sent)).toEqual([]);
    }
    const values = c.transform.values.map(([re, im]): echo.Complex => [re, im]);
    expect(differences(c.transform.result, echo.inverseFft(values))).toEqual([]);
  });

  it("answers every tube's figures, damping, reflection, speed and round trips at every frequency as the engine does", () => {
    c.tubes.forEach((k, i) => {
      const t = tubes[i];
      const at = k.at.map(({ hz }) => ({
        hz,
        figures: echo.figures(t, hz),
        wall_np_m: echo.wallNpM(t, hz),
        reflection: echo.endReflection(t, hz),
        end_correction_m: echo.endCorrectionM(t, hz),
        group_speed_m_s: echo.groupSpeedMS(t, hz),
        plane: echo.planeEcho(t, hz),
        cross: echo.crossEcho(t, hz),
      }));
      const sweeps = Object.fromEntries(echo.CALLS.map((call) => [call, echo.sweep(t, call, "rim")]));
      const port = {
        tube: k.tube,
        delay_s: echo.delayS(t),
        cutoff_hz: echo.cutoffHz(t),
        at,
        sweeps,
        spectrum: echo.spectrum(t, "shout", "rim"),
      };
      expect(differences(k, port)).toEqual([]);
    });
  });

  it("draws the spectra and the traces and follows the clap's parts as the engine does", () => {
    for (const s of c.spectra) expect(differences(s.levels, echo.spectrum(page, s.call, s.place))).toEqual([]);
    expect(differences(c.middle_sweep, echo.sweep(page, "clap", "middle"))).toEqual([]);
    for (const k of c.traces) expect(differences(k.trace, echo.trace(tubes[k.tube], k.call, k.place))).toEqual([]);
  });

  it("refuses a tube, a frequency, a call, a place, an order and a length the engine refuses", () => {
    expect(() => echo.figures({ ...page, length_m: 5 }, 250)).toThrow(/10 to 100 m long/);
    expect(() => echo.figures({ ...page, diameter_m: 0.7 }, 250)).toThrow(/5 to 60 cm across/);
    expect(() => echo.trace({ ...page, air_c: 45 }, "clap", "rim")).toThrow(/-10 to 40 °C/);
    expect(() => echo.figures(page, 10)).toThrow(/20 to 4000 Hz/);
    expect(() => echo.lines("song")).toThrow(/a clap, a shout or a whistle/);
    expect(() => echo.spectrum(page, "clap", "side")).toThrow(/rim or in its middle/);
    expect(() =>
      echo.inverseFft([
        [1, 0],
        [2, 0],
        [3, 0],
      ]),
    ).toThrow(/power of two/);
    expect(() => echo.besselJ(3, 1)).toThrow(/orders here/);
    expect(() => echo.besselJ(0, 4)).toThrow(/from 0 to 3/);
    expect(() => echo.reflection(-1)).toThrow(/naught or more/);
    expect(() => echo.callSpectrum("clap", -1)).toThrow(/naught or more/);
    expect(() => echo.soundMS(-300)).toThrow(/absolute zero/);
  });
});

describe("the branching ink's port (ink)", () => {
  const c = cases.ink;

  it("keeps the engine's bounds and cell", () => {
    // The exhibit's run comes with the defaults the page fetches.
    expectEngineConstants([ink], c.constants, ["EXHIBIT_PARTICLES", "EXHIBIT_SEED"]);
    expect(ink.ladder(ink.MOST_PARTICLES)).toEqual(c.ladder);
  });

  it("draws the generator's numbers as the engine does, bit for bit", () => {
    for (const d of c.words) {
      const stream = new ink.Growth(1, d.seed);
      expect(d.words.map(() => stream.word())).toEqual(d.words);
    }
  });

  it("grows every cluster place for place as the engine does, with the same walkers and steps", () => {
    for (const r of c.runs) {
      const run = ink.grow(r.particles, r.sticking, r.seed);
      expect(run.xs.join(",")).toBe(r.xs);
      expect(run.ys.join(",")).toBe(r.ys);
      const counts = { walkers: run.walkers, killed: run.killed, contacts: run.contacts, steps: run.steps };
      expect(counts).toEqual(r.counts);
      const radii = ink.gyrationRadii(run.xs, run.ys);
      const at = [...new Set([1, ...ink.ladder(r.particles), r.particles])].sort((a, b) => a - b);
      const newest = ink.newestPlaces(run.xs, run.ys);
      const port = {
        radius: Math.sqrt(run.reach2),
        gyration: at.map((n) => radii[n - 1]),
        dimension: ink.fit(run.xs, run.ys)?.dimension ?? null,
        newest: [newest.inside, newest.outside, newest.allInside],
      };
      const engine = { radius: r.radius, gyration: r.gyration, dimension: r.dimension, newest: r.newest };
      expect(differences(engine, port)).toEqual([]);
    }
  });

  it("grows a cluster in parts as in one go", () => {
    const parts = new ink.Growth(0.5, 7);
    for (const n of [10, 11, 150, 400]) parts.grow(n);
    const whole = ink.grow(400, 0.5, 7);
    expect([parts.xs, parts.ys, parts.steps]).toEqual([whole.xs, whole.ys, whole.steps]);
  });

  it("finds the fastest-growing wavelength and Saffman and Taylor's finger as the engine does", () => {
    const engine = c.cells.map((cell) => cell.fastest_m);
    const port = c.cells.map((cell) => ink.fastestWavelengthM(cell.gap_m, cell.speed_m_s));
    expect(differences(engine, port)).toEqual([]);
    const finger = c.finger.map(([x]) => [x, ink.fingerHalfWidth(x)]);
    expect(differences(c.finger, finger)).toEqual([]);
  });

  it("scatters by 0.081 in the dimension over 64 clusters of 2000, about a mean of 1.707", () => {
    // The check's tolerance stands on this scatter: 64 runs of the engine take
    // minutes, the port grows the same clusters place for place in seconds.
    const dims = Array.from({ length: 64 }, (_, seed) => {
      const run = ink.grow(c.constants.EXHIBIT_PARTICLES, 1, seed);
      return ink.fit(run.xs, run.ys)!.dimension;
    });
    const mean = dims.reduce((a, b) => a + b, 0) / dims.length;
    const spread = Math.sqrt(dims.reduce((a, d) => a + (d - mean) ** 2, 0) / dims.length);
    expect(mean.toFixed(3)).toBe("1.707");
    expect(spread.toFixed(3)).toBe("0.081");
  }, 60_000);
});

describe("the drinking bird's port (bird)", () => {
  const c = cases.bird;

  it("keeps the engine's constants: the air, the vapour, the bird and the measured fits", () => {
    expectEngineConstants([bird], c.constants, ["AIR_C", "HUMIDITY_PCT"]);
  });

  it("finds the vapour pressures, the mixing ratios, the heads, the columns and the measured fits as the engine does", () => {
    const vapours = c.vapours.map(([t]) => [
      t,
      bird.saturationKpa(t),
      bird.mixingRatioGKg(bird.saturationKpa(t)),
      bird.vapourPa(t),
    ]);
    expect(differences(c.vapours, vapours)).toEqual([]);
    const heads = c.heads.map(([t, z]) => [t, z, bird.headC(t, z), bird.columnM(1000 * z)]);
    expect(differences(c.heads, heads)).toEqual([]);
    expect(
      differences(
        c.measured,
        c.measured.map(([h]) => [h, bird.measuredIntervalS(h as number)]),
      ),
    ).toEqual([]);
  });

  it("gives every room's wet bulb, evaporation, figures and moments round the interval as the engine does", () => {
    const airs = c.airs.map(({ air }) => {
      const f = bird.figures(air);
      return {
        air,
        wet_c: bird.wetBulbC(air),
        evaporation_kg_s: bird.evaporationKgS(air),
        cooling_s: bird.coolingS(air),
        figures: f,
        moments: c.times.map((t) => bird.momentOf(f, t)),
      };
    });
    expect(differences(c.airs, airs)).toEqual([]);
    expect(new Set(c.airs.map(({ figures }) => figures.works))).toEqual(new Set([true, false]));
    expect(c.airs.some(({ moments }) => moments.some((m) => m.dipping))).toBe(true);
  });

  it("refuses what the engine refuses", () => {
    expect(() => bird.vapourC(0)).toThrow(/above nothing/);
    expect(() => bird.momentOf(bird.figures({ air_c: 22.5, humidity_pct: 50 }), -1)).toThrow(/from the rise on/);
  });
});

describe("the floating superconductor's port (superconductor)", () => {
  const c = cases.superconductor;
  const s = superconductor;
  const moment = s.MOMENT_A_M2;

  it("keeps the engine's constants", () => {
    expectEngineConstants([s], c.constants);
  });

  it("answers the magnets, the images' forces, the stiffness and the strongest pull as the engine does", () => {
    const moments = c.moments.map(([b, d, h]) => [b, d, h, s.momentAM2(b, d, h)]);
    expect(differences(c.moments, moments)).toEqual([]);
    const forces = c.forces.map(({ distance_m: z, cooled_m: z0 }) => ({
      distance_m: z,
      cooled_m: z0,
      push: s.mirrorPushN(moment, z),
      pull: s.frozenPullN(moment, z, z0),
      force: s.forceN(moment, z, z0),
      stiffness: s.stiffnessNM(moment, z, z0),
    }));
    expect(differences(c.forces, forces)).toEqual([]);
    const strongest = c.strongest.map(([z0]) => [z0, s.strongestPullM(z0), s.strongestPullN(moment, z0)]);
    expect(differences(c.strongest, strongest)).toEqual([]);
    const heaviest = c.heaviest.map(([gap]) => [gap, s.heaviestKg(gap)]);
    expect(differences(c.heaviest, heaviest)).toEqual([]);
  });

  it("finds every balance and every setup's figures as the engine does, none where it finds none", () => {
    const balances = c.balances.map((b) => {
      const [mu, z0, weight, side] = b as [number, number, number, superconductor.Side];
      return [mu, z0, weight, side, s.balanceM(mu, z0, weight, side)];
    });
    expect(differences(c.balances, balances)).toEqual([]);
    const setups = c.setups.map(({ setup }) => ({ setup, figures: s.figures(setup as superconductor.Setup) }));
    expect(differences(c.setups, setups)).toEqual([]);
  });

  it("bounces after a push and falls once warm as the engine does", () => {
    const bounces = c.bounces.map(([hz, t]) => [hz, t, s.bounceM(hz, t)]);
    expect(differences(c.bounces, bounces)).toEqual([]);
    const falls = c.falls.map((f) => {
      const [gap, side, t] = f as [number, superconductor.Side, number];
      return [gap, side, t, s.fallenGapM(gap, side, t)];
    });
    expect(differences(c.falls, falls)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => s.momentAM2(1.3, 0, 0.01)).toThrow(/remanence and size/);
    expect(() => s.mirrorPushN(0, 0.01)).toThrow(/some moment/);
    expect(() => s.frozenPullN(moment, 0.01, 0)).toThrow(/then and now/);
    expect(() => s.balanceM(moment, 0.015, 0.1, "beside" as superconductor.Side)).toThrow(/above or hangs below/);
    expect(() => s.balanceM(moment, 0.015, 0, "above")).toThrow(/some weight/);
    expect(() => s.bounceHz(0, 0.02)).toThrow(/some stiffness/);
    expect(() => s.bounceM(10, -1)).toThrow(/from naught on/);
    expect(() => s.fallenGapM(0.01, "beside" as superconductor.Side, 0.1)).toThrow(/above or hangs below/);
    expect(() => s.fallenGapM(-0.01, "above", 0.1)).toThrow(/from naught on/);
  });
});

describe("the coin sorter's port (coins)", () => {
  const c = cases.coins;
  const k = coins;

  it("keeps the engine's constants and metals", () => {
    expectEngineConstants([k], c.constants, ["SWEEP_M_S"]);
  });

  it("answers the forces, the slow limit and G as the engine does", () => {
    const forces = c.forces.map((f) => {
      const [name, v] = f as [string, number];
      return [name, v, k.liftN(k.metal(name), v), k.dragN(k.metal(name), v)];
    });
    expect(differences(c.forces, forces)).toEqual([]);
    const slow = c.slow.map((f) => {
      const m = k.metal(f[0] as string);
      return [m.name, k.slowMS(m), k.perDensity(m), k.ownSpeedMS(m)];
    });
    expect(differences(c.slow, slow)).toEqual([]);
    expect(
      differences(
        c.areas,
        c.areas.map(([x]) => [x, k.sweepArea(x)]),
      ),
    ).toEqual([]);
  });

  it("throws every coin, places its flight and gives every sweep's figures as the engine does", () => {
    const throws = c.throws.map((t) => ({ coin: t.coin, v: t.v, throw: k.throwCoin(k.metal(t.coin), t.v) }));
    expect(differences(c.throws, throws)).toEqual([]);
    const places = c.places.map((p) => ({
      coin: p.coin,
      throw: k.throwCoin(k.metal(p.coin), 10.0),
      at: p.at.map(([s]) => [s, ...k.placeM(p.throw, s)]),
    }));
    expect(differences(c.places, places)).toEqual([]);
    expect(
      differences(
        c.landings,
        c.landings.map(([u, up]) => [u, up, k.landingM(u, up)]),
      ),
    ).toEqual([]);
    const sorters = c.sorters.map(({ sorter }) => ({ sorter, figures: k.figures(k.makeSorter(sorter)) }));
    expect(differences(c.sorters, sorters)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    for (const [name, v] of c.caught)
      expect(() => k.throwCoin(k.metal(name as string), v as number)).toThrow(/keeps up/);
    expect(() => k.makeSorter({ sweep_m_s: 4.9 })).toThrow(/5 to 40/);
    expect(() => k.makeSorter({ sweep_m_s: Number.NaN })).toThrow(/5 to 40/);
    expect(() => k.throwCoin(k.metal("steel"), 10)).toThrow(/magnetic/);
    expect(() => k.liftN(k.metal("copper"), 0)).toThrow(/above naught/);
    expect(() => k.metal("gold")).toThrow(/no coin/);
    expect(() => k.placeM(k.throwCoin(k.metal("copper"), 10), -0.1)).toThrow(/starts as the coin leaves/);
  });
});

describe("the depth amplifier's port (depth)", () => {
  const c = cases.depth;
  const scene = c.scene as depth.Thing[];
  const edges = c.edges as depth.Thing[];

  it("reads every device's scene, reach, steps and curves as the engine does", () => {
    // The stereoacuity and the thing looked at come with the defaults; the
    // page checks no thing's height.
    expectEngineConstants([depth], c.constants, ["ACUITY_ARCSEC", "TALLEST_M", "START_KIND"]);
    for (const k of c.devices) {
      const d = k.device as depth.Device;
      expect(
        differences(k, {
          device: k.device,
          figures: depth.figures(d, scene),
          edges: depth.figures(d, edges),
          steps: c.distances.map((x) => depth.stepM(d.base_m, d.acuity_arcsec, x)),
          curve: depth.disparityCurve(d.base_m),
          reach: depth.reachCurve(d.acuity_arcsec),
        }),
      ).toEqual([]);
    }
  });

  it("gives the angles, the seen places, the reach and the disparities as the engine does", () => {
    const angles = c.angles.map(([b, x]) => [
      b,
      x,
      depth.vergenceRad(b, x),
      depth.seenDistanceM(b, x),
      depth.farthestM(b, 30),
      depth.baseForM(x, 30),
    ]);
    expect(differences(c.angles, angles)).toEqual([]);
    // The engine's disparity, the difference of two angles, from the port's angles.
    const gap = (b: number, near: number, far: number) => depth.vergenceRad(b, near) - depth.vergenceRad(b, far);
    const disparities = c.disparities.map(([b]) => [b, gap(b, 200, 800), gap(b, 800, 15)]);
    expect(differences(c.disparities, disparities)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => depth.vergenceRad(0, 10)).toThrow(/more than nothing/);
    expect(() => depth.vergenceRad(3, -1)).toThrow(/more than nothing/);
    expect(() => depth.stepM(3, 300, 1e-9)).toThrow(/near enough/);
  });
});

describe("the glass that vanishes in oil's port (cloak)", () => {
  const c = cases.cloak;
  const lines = [380, 486.13, 589.3, 780];

  it("keeps the engine's lines, glasses and liquids, and their indices as the engine does", () => {
    expectEngineConstants([cloak], c.constants);
    expect(differences(c.glasses, cloak.GLASSES)).toEqual([]);
    const media = c.media.map(([m]) => {
      const medium = m as cloak.Medium;
      return [medium, ...cloak.cauchy(medium), lines.map((nm) => cloak.indexAt(medium, nm))];
    });
    expect(differences(c.media, media)).toEqual([]);
    const glass = (name: unknown) => cloak.GLASSES[name as cloak.Glass];
    const matched = c.matched.map(([g, nm]) => [g, nm, cloak.matchedIndex(glass(g), nm as number)]);
    expect(differences(c.matched, matched)).toEqual([]);
    const crossings = c.crossings.map(([g, n]) => [g, n, cloak.crossingNm(glass(g), cloak.liquid(n as number))]);
    expect(differences(c.crossings, crossings)).toEqual([]);
  });

  it("throws light back at a face as the engine does", () => {
    const normal = c.normal.map(([n1, n2]) => [n1, n2, cloak.normalReflectance(n1, n2)]);
    expect(differences(c.normal, normal)).toEqual([]);
    const angled = c.angled.map(([n1, n2, a]) => [n1, n2, a, ...cloak.reflectance(n1, n2, a)]);
    expect(differences(c.angled, angled)).toEqual([]);
  });

  it("sends rays through a rod, finds what the eye sees and the lens as the engine does", () => {
    const rays = c.rays.map(([m, h]) => [m, h, cloak.trace(m as number, 5 * (h as number), 5, 50)]);
    expect(differences(c.rays, rays)).toEqual([]);
    const shares = c.shares.map(([m, r, d, least]) => [m, r, d, least, cloak.visibleShare(m, r, d, least)]);
    expect(differences(c.shares, shares)).toEqual([]);
    const lenses = c.lenses.map(([m]) => [m, cloak.focalMm(m as number, 5), cloak.magnification(m as number, 5, 50)]);
    expect(differences(c.lenses, lenses)).toEqual([]);
  });

  it.each(c.sets.map((k, i) => [i, k] as const))("works out tank %i as the engine does", (_i, k) => {
    const tank = k.tank as cloak.Tank;
    expect(differences(k, { tank, least_mm: cloak.leastShiftMm(tank), figures: cloak.figures(tank) })).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: cloak.Tank = {
      liquid_n: 1.333,
      wavelength_nm: 589.3,
      radius_mm: 5,
      wall_mm: 50,
      eye_m: 0.5,
      acuity_arcmin: 1,
    };
    expect(() => cloak.figures({ ...page, liquid_n: 0.9 })).toThrow(/a liquid's index is 1 to 1.8/);
    expect(() => cloak.figures({ ...page, wavelength_nm: 300 })).toThrow(/380 to 780 nm/);
    expect(() => cloak.figures({ ...page, radius_mm: 0 })).toThrow(/radius/);
    expect(() => cloak.figures({ ...page, wall_mm: 9 })).toThrow(/two radii/);
    expect(() => cloak.figures({ ...page, eye_m: Number.NaN })).toThrow(/eye is/);
    expect(() => cloak.figures({ ...page, acuity_arcmin: 20 })).toThrow(/minutes of arc/);
    expect(() => cloak.normalReflectance(0, 1)).toThrow(/more than naught/);
    expect(() => cloak.reflectance(1, 1.5, 2)).toThrow(/90°/);
    expect(() => cloak.visibleShare(1.1, 5, 50, 0)).toThrow(/least shift/);
    expect(() => cloak.trace(1.1, 5, 5, 50)).toThrow(/within the rod's radius/);
  });
});

describe("the rubber band's port (rubber)", () => {
  const c = cases.rubber;

  it("keeps the engine's constants, Joule's table and his thong's pull", () => {
    expectEngineConstants([rubber], c.constants);
    expect(differences(c.fit_n, rubber.fitPullN())).toEqual([]);
    const temps = c.temps.map(([k]) => [
      k,
      rubber.restM(k),
      rubber.growthPerK(k),
      rubber.modulusPa(k),
      rubber.inversionStretch(k),
    ]);
    expect(differences(c.temps, temps)).toEqual([]);
  });

  it("warms a quick stretch and cools a quick release, the chains alone too, as the engine does", () => {
    const quick = c.quick.map(([k, a, b]) => [k, a, b, rubber.quickK(k, a, b)]);
    expect(differences(c.quick, quick)).toEqual([]);
    const chains = c.chains.map(([k, x]) => [k, x, rubber.chainsK(k, x)]);
    expect(differences(c.chains, chains)).toEqual([]);
  });

  it("pulls, cools, hangs and lengthens as the engine does", () => {
    const pulls = c.pulls.map(([l, k]) => [l, k, rubber.pullN(l, k)]);
    expect(differences(c.pulls, pulls)).toEqual([]);
    const taus = c.taus.map(([x]) => [x, rubber.tauS(x)]);
    expect(differences(c.taus, taus)).toEqual([]);
    const cooled = c.cooled.map(([s, r, x, t]) => [s, r, x, t, rubber.cooledK(s, r, x, t)]);
    expect(differences(c.cooled, cooled)).toEqual([]);
    const hangs = c.hangs.map(([w, k]) => [w, k, rubber.hangStretch(w, k), rubber.hangM(w, k)]);
    expect(differences(c.hangs, hangs)).toEqual([]);
    const steel = c.steel.map(([a, b]) => [a, b, rubber.steelM(a, b)]);
    expect(differences(c.steel, steel)).toEqual([]);
  });

  it("gives the page's figures for every band", () => {
    const sets = c.sets.map((k) => ({ band: k.band, figures: rubber.figures(k.band) }));
    expect(differences(c.sets, sets)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: rubber.Band = { stretch: 3, room_c: 20, weight_kg: 0.6, lamp_c: 60 };
    expect(() => rubber.figures({ ...page, stretch: 0.9 })).toThrow(/1 to 7 times/);
    expect(() => rubber.figures({ ...page, room_c: 120 })).toThrow(/the room is 0 to 100/);
    expect(() => rubber.figures({ ...page, lamp_c: -5 })).toThrow(/the lamp warms/);
    expect(() => rubber.figures({ ...page, weight_kg: 3 })).toThrow(/0.01 to 2 kg/);
    expect(() => rubber.quickK(500, 1, 2)).toThrow(/−20 to 120 °C/);
    expect(() => rubber.pullN(0, 293.15)).toThrow(/more than naught/);
    expect(() => rubber.cooledK(300, 293, 1, -1)).toThrow(/naught or more/);
    expect(() => rubber.hangStretch(0, 293.15)).toThrow(/0.01 to 2 kg/);
  });
});

describe("the lynx and the hare's port (predator)", () => {
  const c = cases.predator;
  const page = c.sets[0].woods as predator.Woods;

  it("keeps the engine's constants and the pelts", () => {
    expectEngineConstants([predator], c.constants);
  });

  it("gives every woods' figures, run and moments as the engine does", () => {
    for (const k of c.sets) {
      const w = k.woods as predator.Woods;
      const r = predator.run(w);
      const port = {
        woods: k.woods,
        figures: predator.figures(w),
        still: predator.still(w),
        balance: predator.balance(w),
        run: r,
        moments: k.moments.map(([t]) => [t, predator.moment(r, t as number)]),
      };
      expect(differences(k, port), JSON.stringify(k.woods)).toEqual([]);
    }
  });

  it("grows, steps, runs and keeps V as the engine does", () => {
    const states = c.states.map(([w, x, y]) => {
      const [wood, hx, hy] = [w as predator.Woods, x as number, y as number];
      return [w, x, y, predator.growth(wood, hx, hy), predator.rates(wood, hx, hy), predator.conserved(wood, hx, hy)];
    });
    expect(differences(c.states, states)).toEqual([]);
    const steps = c.steps.map(([x, y, h]) => [x, y, h, predator.step(page, x as number, y as number, h as number)]);
    expect(differences(c.steps, steps)).toEqual([]);
    const runs = c.runs.map(([years]) => [years, predator.run(page, years as number)]);
    expect(differences(c.runs, runs)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => predator.figures({ ...page, alpha: 0.1 })).toThrow(/0\.2 to 1\.5 a year/);
    expect(() => predator.figures({ ...page, beta: Number.NaN })).toThrow(/of the hares a year/);
    expect(() => predator.run({ ...page, gamma: 2 })).toThrow(/die at 0\.2 to 1\.5/);
    expect(() => predator.cycle({ ...page, delta: 0.1 })).toThrow(/per thousand hares/);
    expect(() => predator.settle({ ...page, hares: 0.5 })).toThrow(/hares start at 1 to 100/);
    expect(() => predator.figures({ ...page, lynxes: 101 })).toThrow(/lynxes start at 1 to 100/);
    expect(() => predator.figures({ ...page, limited: 1 as unknown as boolean })).toThrow(/limits the hares or not/);
    expect(() => predator.figures({ ...page, capacity: 10 })).toThrow(/20 to 500 thousand/);
    expect(() => predator.step(page, 30, 4, 0.01)).toThrow(/at most a 200th/);
    expect(() => predator.step(page, 0, 4, 0.005)).toThrow(/more than naught/);
    expect(() => predator.conserved(page, 30, -1)).toThrow(/more than naught/);
    expect(() => predator.run(page, 301)).toThrow(/at most 300 years/);
    expect(() => predator.moment(predator.run(page, 1), -1)).toThrow(/naught or more years/);
  });
});

describe("the flu in the boarding school's port (epidemic)", () => {
  const c = cases.epidemic;
  const page = c.sets[0].outbreak as epidemic.Outbreak;

  it("keeps the engine's constants and the school's counts", () => {
    expectEngineConstants([epidemic], c.constants);
  });

  it("gives every outbreak's start, figures, run, miss and moments as the engine does", () => {
    for (const k of c.sets) {
      const o = k.outbreak as epidemic.Outbreak;
      const r = epidemic.run(o);
      const port = {
        outbreak: k.outbreak,
        start: epidemic.start(o),
        figures: epidemic.figures(o),
        run: r,
        rmse: epidemic.bedRmse(r),
        moments: k.moments.map(([d]) => [d, epidemic.moment(r, d as number)]),
      };
      expect(differences(k, port), JSON.stringify(k.outbreak)).toEqual([]);
    }
  });

  it("slopes, steps and halves the final size as the engine does", () => {
    const slopes = c.slopes.map(([s, i]) => [s, i, epidemic.slopes(page, s as number, i as number)]);
    expect(differences(c.slopes, slopes)).toEqual([]);
    const steps = c.steps.map(([s, i, h]) => [s, i, h, epidemic.advance(page, s as number, i as number, h as number)]);
    expect(differences(c.steps, steps)).toEqual([]);
    const shares = c.shares.map(([r0, s, i]) => [r0, s, i, epidemic.finalShare(r0, s, i)]);
    expect(differences(c.shares, shares)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => epidemic.run({ ...page, r0: 0 })).toThrow(/R₀ is 0\.1 to 20/);
    expect(() => epidemic.figures({ ...page, r0: Number.NaN })).toThrow(/R₀ is 0\.1 to 20/);
    expect(() => epidemic.start({ ...page, days_ill: 31 })).toThrow(/0\.5 to 30 days/);
    expect(() => epidemic.run({ ...page, vaccinated: 1.1 })).toThrow(/naught to one/);
    expect(() => epidemic.advance(page, 762, 1, 0.2)).toThrow(/a tenth of a day/);
    expect(() => epidemic.moment(epidemic.run(page), Number.POSITIVE_INFINITY)).toThrow(/finite day/);
    expect(() => epidemic.finalShare(0, 1, 0)).toThrow(/more than naught/);
    expect(() => epidemic.finalShare(2, 0.8, 0.3)).toThrow(/naught to one in all/);
  });
});

describe("the pulse in the artery's port (heart)", () => {
  const c = cases.heart;
  const page = c.sets[0].heart as heart.Heart;

  it("keeps the engine's constants, but the textbook's 120/80 that only the prose quotes", () => {
    expectEngineConstants([heart], c.constants, ["TEXTBOOK_SYSTOLIC", "TEXTBOOK_DIASTOLIC"]);
  });

  it("gives every heart's figures, extremes, mean, beats and moments as the engine does", () => {
    for (const k of c.sets) {
      const h = k.heart as heart.Heart;
      const p0 = heart.steadyStart(h);
      const port = {
        heart: k.heart,
        figures: heart.figures(h),
        extremes: heart.extremes(h),
        mean: heart.meanPressure(h, 0),
        filling: heart.starts(h, 0, 12),
        skipped: heart.starts(h, p0, 3, [1]),
        moments: k.moments.map(([t]) => [
          t,
          heart.pressure(h, p0, t),
          heart.windkessel(h, p0, t),
          heart.inflow(h, t),
          heart.outflow(h, p0, t),
          heart.drainedMl(h, p0, t),
          heart.pressure(h, p0, t, true),
          heart.drainedMl(h, p0, t, true),
        ]),
      };
      expect(differences(k, port), JSON.stringify(k.heart)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => heart.figures({ ...page, rate: 30 })).toThrow(/40 to 150 times/);
    expect(() => heart.figures({ ...page, stroke: Number.NaN })).toThrow(/10 to 150 mL/);
    expect(() => heart.figures({ ...page, compliance: 0 })).toThrow(/0\.1 to 5 mL\/mmHg/);
    expect(() => heart.figures({ ...page, resistance: 4 })).toThrow(/0\.3 to 3 mmHg/);
    expect(() => heart.figures({ ...page, three: 1 as unknown as boolean })).toThrow(/three elements or two/);
    expect(() => heart.pressure(page, 80, 0.9)).toThrow(/within its beat/);
    expect(() => heart.windkessel(page, -1, 0.1)).toThrow(/naught to 10000 mmHg/);
    expect(() => heart.starts(page, 0, 1001)).toThrow(/naught to 1000 beats/);
  });
});

describe("the spark in the nerve's port (nerve)", () => {
  const c = cases.nerve;
  const nums = (v: unknown) => v as number[];

  it("keeps the engine's constants, but Hodgkin and Huxley's own numbers, which only the checks use", () => {
    expectEngineConstants([nerve], c.constants, ["HH_K_PER_MS", "HH_COMPUTED_M_S", "HH_SPIKE_MV", "HH_RISE_V_S"]);
  });

  it("gives the rates, the rest, the coupling and the space unit as the engine does", () => {
    const port = {
      rates: c.rates.map(([u]) => [u, nerve.rates(u as number)]),
      resting: nerve.resting(),
      coupling: [nerve.couplingPerMs(false), nerve.couplingPerMs(true)],
      space: c.space.map(([d]) => [d, nerve.spaceUnitMm(d)]),
    };
    const engine = { rates: c.rates, resting: c.resting, coupling: c.coupling, space: c.space };
    expect(differences(engine, port)).toEqual([]);
  });

  it("steps small chains, tries stimuli and halves to the thresholds as the engine does", () => {
    const steps = c.steps.map(([u, m, h, n, kappa]) => [
      u,
      m,
      h,
      n,
      kappa,
      nerve.advance(nums(u), nums(m), nums(h), nums(n), kappa as number),
    ]);
    expect(differences(c.steps, steps)).toEqual([]);
    const trials = c.trials.map(([myelin, s]) => [myelin, s, nerve.fires(myelin as boolean, s as number)]);
    expect(differences(c.trials, trials)).toEqual([]);
    expect(differences(c.thresholds, [nerve.thresholdMv(false), nerve.thresholdMv(true)])).toEqual([]);
    expect(differences(c.paces, [nerve.pacePerMs(false), nerve.pacePerMs(true)])).toEqual([]);
  });

  it("gives every fibre's figures and every run, its profiles and its moments as the engine does", () => {
    const figures = c.figures.map(([d, myelin]) => [
      d,
      myelin,
      nerve.figures({ diameter_um: d as number, myelin: myelin as boolean }),
    ]);
    expect(differences(c.figures, figures)).toEqual([]);
    for (const k of c.sets) {
      const r = nerve.run(k.myelin, k.stimulus as nerve.Stimulus);
      const { profiles, ...shown } = r;
      const port = {
        myelin: k.myelin,
        stimulus: r.stimulus,
        run: shown,
        profiles: c.picked.map((i) => profiles.at(i)),
        count: profiles.length,
        moments: k.moments.map(([t]) => [t, nerve.profileAt(r, t as number)]),
      };
      expect(differences(k, port), JSON.stringify(k.stimulus)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => nerve.figures({ diameter_um: 0.05, myelin: false })).toThrow(/0\.1 to 1000 µm/);
    expect(() => nerve.figures({ diameter_um: 31, myelin: true })).toThrow(/0\.1 to 30 µm/);
    expect(() => nerve.run(true, { strength_mv: -1, second_ms: null })).toThrow(/0 to 100 mV/);
    expect(() => nerve.run(false, { strength_mv: 40, second_ms: 0.1 })).toThrow(/0\.2 to 20 ms/);
    expect(() => nerve.profileAt(nerve.reference(true), Number.POSITIVE_INFINITY)).toThrow(/finite time/);
  });
});

describe("ebb and flow's port (tides)", () => {
  const c = cases.tides;

  it("keeps the engine's constants, its days, pulls and the tide's names", () => {
    expectEngineConstants([tides], c.constants);
    expect(differences(c.days, [tides.synodicMonthD(), tides.lunarDayH(), tides.solarDayH()])).toEqual([]);
    const pulls = c.pulls.map(([gm, km, x]) => {
      const [g, d, a] = [gm as number, km as number, x as number];
      return [g, d, a, tides.tidalPull(g, d, a), tides.axialMS2(g, d), tides.bulgeM(g, d)];
    });
    expect(differences(c.pulls, pulls)).toEqual([]);
    const names = c.names.map(([x]) => [x, tides.tideName(x as number)]);
    expect(differences(c.names, names)).toEqual([]);
  });

  it("answers every sky as the engine does: its figures, high waters, water, place and ranges", () => {
    for (const k of c.sets) {
      const sky = k.sky as tides.Sky;
      tides.checkSky(sky);
      const port = {
        sky,
        bulges: tides.bulges(sky),
        figures: k.figures.map(([h]) => [h, tides.figures(sky, h as number)]),
        highs: k.highs.map(([a, b]) => [a, b, tides.highs(sky, a as number, b as number)]),
        water: k.water.map(([h, x]) => [h, x, tides.waterM(sky, h, x)]),
        place: k.place.map(([h]) => {
          const at = h as number;
          return [at, tides.phaseAt(sky, at), tides.hourAngles(sky, at), tides.partsM(sky, at), tides.rateMH(sky, at)];
        }),
        ranges: k.ranges.map(([x]) => [x, tides.rangeM(sky, x)]),
      };
      expect(differences(k, port)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: tides.Sky = { phase_deg: 60, moon_km: tides.MOON_KM, sun_km: tides.SUN_KM, bodies: "both" };
    expect(() => tides.checkSky({ ...page, phase_deg: 361 })).toThrow(/0 to 360 degrees/);
    expect(() => tides.checkSky({ ...page, moon_km: 300_000 })).toThrow(/the moon is/);
    expect(() => tides.checkSky({ ...page, sun_km: Number.NaN })).toThrow(/the sun is/);
    expect(() => tides.checkSky({ ...page, bodies: "venus" as tides.Bodies })).toThrow(/the moon's or the sun's/);
    expect(() => tides.phaseAt(page, -1)).toThrow(/clock runs/);
    expect(() => tides.highs(page, 10, 5)).toThrow(/up to 1000 hours/);
    expect(() => tides.highs(page, 0, 1001)).toThrow(/up to 1000 hours/);
    expect(() => tides.figures(page, tides.MOST_H)).toThrow(/figures are reckoned/);
  });
});

describe("the phases of the moon's port (phases)", () => {
  const c = cases.phases;

  it("keeps the engine's constants, periods, angles, limits, shares and names", () => {
    expectEngineConstants([phases], c.constants, ["START_AGE_D", "START_NODE_DEG"]);
    const periods = [phases.synodicMonthD(), phases.eclipseYearD(), phases.nodePeriodD(), phases.lunarDayH()];
    expect(differences(c.periods, periods)).toEqual([]);
    const angles = [phases.anglesDeg(), phases.shadowDeg(), phases.latitudeLimits()];
    expect(differences(c.angles, angles)).toEqual([]);
    const limits = phases.latitudeLimits();
    const nodes = c.node_limits.map(([i, k]) => [i, k, phases.nodeLimitDeg(limits[k as phases.Kind], i as number)]);
    expect(differences(c.node_limits, nodes)).toEqual([]);
    const shares = c.shares.map(([x]) => [x, phases.litShare(x)]);
    expect(differences(c.shares, shares)).toEqual([]);
    const angled = c.elongations.map(([x, b]) => [x, b, phases.elongationDeg(x, b)]);
    expect(differences(c.elongations, angled)).toEqual([]);
    const names = c.names.map(([x]) => [x, phases.phaseName(x as number)]);
    expect(differences(c.names, names)).toEqual([]);
  });

  it("answers every orbit as the engine does: its figures, angles, new and full moons and next eclipses", () => {
    for (const k of c.sets) {
      const orbit = k.orbit as phases.Orbit;
      phases.checkOrbit(orbit);
      const port = {
        orbit,
        figures: k.figures.map(([t]) => [t, phases.figures(orbit, t as number)]),
        states: k.states.map(([t]) => {
          const at = t as number;
          const lon = phases.elongationLonDeg(orbit, at);
          return [at, lon, phases.sunNodeDeg(orbit, at), phases.latitudeDeg(orbit, at), phases.eclipseNow(orbit, at)];
        }),
        syzygies: k.syzygies.map(([a, b]) => [a, b, phases.syzygies(orbit, a as number, b as number)]),
        next: k.next.map(([t]) => [t, phases.nextEclipse(orbit, t as number)]),
      };
      expect(differences(k, port)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: phases.Orbit = { tilt_deg: phases.TILT_DEG, age_d: 3, node_deg: 140 };
    expect(() => phases.figures({ ...page, tilt_deg: 16 }, 0)).toThrow(/tilted 0 to 15/);
    expect(() => phases.figures({ ...page, age_d: 30 }, 0)).toThrow(/past new moon/);
    expect(() => phases.figures({ ...page, node_deg: Number.NaN }, 0)).toThrow(/past the node/);
    expect(() => phases.latitudeDeg(page, -1)).toThrow(/clock runs/);
    expect(() => phases.syzygies(page, 0, phases.MOST_D + 1)).toThrow(/clock runs/);
    expect(() => phases.figures(page, phases.MOST_D)).toThrow(/figures are reckoned/);
  });
});

describe("why the earth does not freeze's port (greenhouse)", () => {
  const c = cases.greenhouse;
  const page = c.sets[0].planet as greenhouse.Planet;

  it("has the engine's constants", () => {
    expectEngineConstants([greenhouse], c.constants);
  });

  it("finds every earth's figures, span, arrows, courses and rest as the engine does", () => {
    for (const k of c.sets) {
      const p = k.planet as greenhouse.Planet;
      const port = {
        planet: p,
        figures: greenhouse.figures(p),
        span_y: greenhouse.spanY(p),
        flows: k.flows.map(([t]) => [t, greenhouse.flows(p, t as number)]),
        courses: k.courses.map(([s]) => [s, greenhouse.course(p, s as number)]),
        settled: k.settled.map(([s]) => [s, greenhouse.settled(p, s as number)]),
      };
      expect(differences(k, port), JSON.stringify(p)).toEqual([]);
    }
  });

  it("steps and slopes as the engine does", () => {
    const steps = c.steps.map(([t, h]) => [t, h, greenhouse.advance(page, t, h)]);
    expect(differences(c.steps, steps)).toEqual([]);
    const slopes = c.slopes.map(([t]) => [
      t,
      greenhouse.slopeKY(page, t),
      greenhouse.planckWM2K(page, t),
      greenhouse.airK(t),
    ]);
    expect(differences(c.slopes, slopes)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => greenhouse.figures({ ...page, solar_w_m2: 400 })).toThrow(/500 to 3000 W\/m²/);
    expect(() => greenhouse.figures({ ...page, albedo: 0.95 })).toThrow(/naught to 0\.9/);
    expect(() => greenhouse.course({ ...page, absorbed: Number.NaN }, 288)).toThrow(/from naught to one/);
    expect(() => greenhouse.figures({ ...page, co2_ppm: 2500 })).toThrow(/100 to 2000 ppm/);
    expect(() => greenhouse.figures({ ...page, vapour: 1 as unknown as boolean })).toThrow(/doubles the CO₂'s step/);
    expect(() => greenhouse.course(page, 50)).toThrow(/starts at 100 to 450 K/);
    expect(() => greenhouse.flows(page, 500)).toThrow(/is 100 to 450 K/);
    expect(() => greenhouse.advance(page, 288, 0.1)).toThrow(/at most 0\.05 years/);
  });
});

describe("where did the earth shake?'s port (quake)", () => {
  const c = cases.quake;
  /** A hair from naught is naught: a quake at the map's middle is found 1e-14 km
   *  either side of it, by a last bit of a cosine or a hypot that rounds the
   *  other way in the engine and here. */
  const tidy = (value: unknown): unknown =>
    typeof value === "number"
      ? Math.abs(value) < 1e-9
        ? 0
        : value
      : Array.isArray(value)
        ? value.map(tidy)
        : value !== null && typeof value === "object"
          ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tidy(v)]))
          : value;

  it("keeps the engine's constants and its stations", () => {
    expectEngineConstants([quake], c.constants, ["WOOD_ANDERSON"]);
    const stations = quake.STATIONS.map((s) => [s, quake.stationKm(s)]);
    expect(differences(c.stations, stations)).toEqual([]);
  });

  it("answers every quake as the engine does: its figures, its fronts and its circles' crossings", () => {
    for (const k of c.sets) {
      const q = k.quake as quake.Quake;
      const f = quake.figures(q);
      const at = f.readings.map((r): [quake.Point, number] => [[r.east_km, r.north_km], r.distance_km]);
      const port = {
        quake: q,
        figures: f,
        fronts: k.fronts.map(([t]) => {
          const time = t as number;
          return [time, quake.frontKm(time, q.vp_km_s, q.depth_km), quake.frontKm(time, q.vs_km_s, q.depth_km)];
        }),
        crossings: k.crossings.map(([i, j]) => {
          const [a, b] = [at[i as number], at[j as number]];
          return [i, j, quake.crossings(a[0], a[1], b[0], b[1])];
        }),
      };
      expect(differences(tidy(k), tidy(port))).toEqual([]);
    }
  });

  it("reads, weighs, spreads and crosses as the engine does, at their edges", () => {
    const readings = c.readings.map(([lag, step]) => [lag, step, quake.readLagS(lag, step)]);
    expect(differences(c.readings, readings)).toEqual([]);
    const swings = c.swings.map(([m, r]) => {
      const a = quake.amplitudeNm(m, r);
      return [m, r, a, quake.magnitudeOf(a, r)];
    });
    expect(differences(c.swings, swings)).toEqual([]);
    const fronts = c.fronts.map(([t, v, h]) => [t, v, h, quake.frontKm(t as number, v as number, h as number)]);
    expect(differences(c.fronts, fronts)).toEqual([]);
    const crossings = c.crossings.map(([a, ra, b, rb]) => {
      const [p, q] = [a as quake.Point, b as quake.Point];
      return [p, ra, q, rb, quake.crossings(p, ra as number, q, rb as number)];
    });
    expect(differences(c.crossings, crossings)).toEqual([]);
    const factors = c.factors.map(([vp, vs]) => [vp, vs, quake.lagFactorKmS(vp, vs)]);
    expect(differences(c.factors, factors)).toEqual([]);
    const line: quake.Point[] = [
      [0, 0],
      [10, 0],
      [25, 0],
    ];
    expect(quake.locate(line, [5, 7, 9])).toBe(c.line);
  });

  it("refuses what the engine refuses", () => {
    const page: quake.Quake = { ...(c.sets[0].quake as quake.Quake) };
    expect(() => quake.checkQuake({ ...page, east_km: 176 })).toThrow(/east or west/);
    expect(() => quake.checkQuake({ ...page, north_km: Number.NaN })).toThrow(/north or south/);
    expect(() => quake.checkQuake({ ...page, depth_km: 51 })).toThrow(/km deep/);
    expect(() => quake.checkQuake({ ...page, magnitude: 7.5 })).toThrow(/magnitude is/);
    expect(() => quake.checkQuake({ ...page, vp_km_s: 9 })).toThrow(/P wave runs/);
    expect(() => quake.checkQuake({ ...page, vs_km_s: 1 })).toThrow(/S wave runs/);
    expect(() => quake.checkQuake({ ...page, vp_km_s: 4, vs_km_s: 3.5 })).toThrow(/at most 0\.8 times/);
    expect(() => quake.checkQuake({ ...page, reading_s: 3 })).toThrow(/read to naught/);
    expect(() => quake.lagFactorKmS(3, 3)).toThrow(/slower than the P wave/);
    expect(() => quake.readLagS(-1, 0)).toThrow(/naught or more/);
    expect(() => quake.amplitudeNm(3, -1)).toThrow(/distance of naught/);
    expect(() => quake.magnitudeOf(0, 10)).toThrow(/swing above naught/);
    expect(() => quake.frontKm(-1, 5.8, 8)).toThrow(/time of naught/);
    expect(() => quake.locate([[0, 0]], [1])).toThrow(/three stations/);
  });
});

describe("why it is colder on the mountain's port (mountain)", () => {
  const c = cases.mountain;
  const page = c.climbs[0].climb as mountain.Climb;

  it("has the engine's constants", () => {
    expectEngineConstants([mountain], c.constants);
  });

  it("finds every climb's figures, profile and parcel as the engine does", () => {
    for (const k of c.climbs) {
      const climb = k.climb as mountain.Climb;
      const port = {
        climb,
        figures: mountain.figures(climb),
        profile: mountain.profile(climb),
        ways: k.ways.map(([w]) => [w, mountain.parcelAt(climb, w as number)]),
        start_ratio: mountain.startRatio(climb),
        lee_ratio: mountain.leeRatio(climb),
      };
      expect(differences(k, port), JSON.stringify(climb)).toEqual([]);
    }
  });

  it("finds the rates, the pressures and the vapour as the engine does", () => {
    const moist = c.moist.map(([t, p]) => [t, p, mountain.moistLapseKM(t, p)]);
    expect(differences(c.moist, moist)).toEqual([]);
    const pressures = c.pressures.map(([z]) => [z, mountain.pressurePa(z)]);
    expect(differences(c.pressures, pressures)).toEqual([]);
    const vapour = c.vapour.map(([t]) => [t, mountain.saturationPa(t), mountain.dewPointC(mountain.saturationPa(t))]);
    expect(differences(c.vapour, vapour)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => mountain.figures({ ...page, valley_m: -1 })).toThrow(/from the sea to 2000 m/);
    expect(() => mountain.figures({ ...page, crest_m: 5001 })).toThrow(/100 to 5000 m up/);
    expect(() => mountain.profile({ ...page, valley_m: 1000, crest_m: 1050 })).toThrow(/at least 100 m above/);
    expect(() => mountain.figures({ ...page, temp_c: Number.NaN })).toThrow(/−20 to 40 °C/);
    expect(() => mountain.parcelAt({ ...page, humidity_pct: 101 }, 0)).toThrow(/5 to 100 %/);
    expect(() => mountain.pressurePa(12_000)).toThrow(/from the sea to 11000 m/);
    expect(() => mountain.parcelAt(page, 2.5)).toThrow(/naught in the valley to two in the lee/);
  });
});

describe("how much is in a message's port (entropy)", () => {
  const c = cases.entropy;

  it("has the engine's bounds, tables and Shannon's figures, and takes the page's start", () => {
    expectEngineConstants([entropy], c.constants);
    expect(() => entropy.checkChoice(c.start as entropy.Choice)).not.toThrow();
  });

  it("gives every table the engine's code, and joins weights that tie as it does", () => {
    const codes = Object.entries(entropy.TABLES).map(([name, table]) => [name, entropy.codeOf(table)]);
    expect(differences(c.codes, Object.fromEntries(codes))).toEqual([]);
    const merges = c.merges.map(([w]) => [w, entropy.mergesOf(w as number[])]);
    expect(differences(c.merges, merges)).toEqual([]);
  });

  it("counts, codes and measures every text as the engine does, and reads its bits back", () => {
    for (const k of c.texts) {
      expect(entropy.cleanText(k.text)).toBe(k.clean);
      const table = entropy.tally(k.text);
      expect(differences(k.tally, table)).toEqual([]);
      if (!k.code) continue;
      const code = entropy.codeOf(table);
      expect(differences(k.code, code), k.text).toEqual([]);
      expect(differences(k.figures, entropy.textFigures(k.text, code)), k.text).toEqual([]);
      expect(entropy.encode(k.text, code)).toBe(k.bits);
      expect(entropy.decode(k.bits, code.total, code)).toBe(k.clean);
    }
    // Half a surrogate pair cannot stand in the cases' file: the engine's own test asserts the same.
    expect(entropy.cleanText("a\ud800b")).toBe("a�b");
  });

  it("puts the bent coin's tosses into blocks as the engine does", () => {
    const blocks = c.blocks.map(([p, n]) => [p, n, entropy.blocks(p as number, n as number)]);
    expect(differences(c.blocks, blocks)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const start = c.start as entropy.Choice;
    expect(() => entropy.checkChoice({ ...start, source: "morse" as entropy.Source })).toThrow(/takes one of text/);
    expect(() => entropy.checkChoice({ ...start, share: 1 })).toThrow(/from 0.5 to 0.99/);
    expect(() => entropy.checkChoice({ ...start, block: 9 })).toThrow(/1 to 8 tosses/);
    expect(() => entropy.mergesOf([])).toThrow(/at least one character/);
    expect(() => entropy.mergesOf([1, 0])).toThrow(/above naught/);
    const code = entropy.codeOf(entropy.TABLES.shannon);
    expect(() => entropy.encode("E", code)).toThrow(/no word for a character/);
    expect(() => entropy.decode("11", 1, code)).toThrow(/end within a word/);
  });
});

describe("an error that gives itself away's port (hamming)", () => {
  const c = cases.hamming;
  const bits = (word: readonly number[]) => word.join("");
  const word = (text: string) => [...text].map(Number);

  it("keeps the engine's constants and its start", () => {
    expectEngineConstants([hamming], c.constants);
    expect(() => hamming.checkLine(c.start)).not.toThrow();
  });

  it("sends every message as the engine does, and receives every word of seven and eight bits", () => {
    const words = c.words.map(([m]) => [m, bits(hamming.encode(m as number)), bits(hamming.encode(m as number, true))]);
    expect(differences(c.words, words)).toEqual([]);
    const received = c.received.map(([w]) => {
      const r = hamming.receive(word(w as string));
      return [w, bits(r.circles), r.syndrome, r.overall, r.verdict, r.mend, bits(r.corrected), r.message];
    });
    expect(differences(c.received, received)).toEqual([]);
  });

  it("plays the page's word with every flip the page reaches, and counts every pattern", () => {
    const plays = c.plays.map(([m, e, f]) => {
      const p = hamming.play({ ...c.start, message: m as number, extra: e as boolean }, f as number[]);
      return [m, e, f, bits(p.sent), bits(p.received), p.heard.syndrome, p.wrong_bits, p.outcome];
    });
    expect(differences(c.plays, plays)).toEqual([]);
    expect(differences(c.tallies, [hamming.tally(false), hamming.tally(true)])).toEqual([]);
    const chances = c.chances.map(([p, e]) => [p, e, hamming.chances(p as number, e as boolean)]);
    expect(differences(c.chances, chances)).toEqual([]);
    const figures = c.figures.map(([line, f]) => [line, f, hamming.figures(line as hamming.Line, f as number[])]);
    expect(differences(c.figures, figures)).toEqual([]);
  });

  it("sends every text over every line as the engine does, character by character", () => {
    const texts = c.texts.map(([t, p, s]) => [t, p, s, hamming.send(t as string, p as number, s as number)]);
    expect(differences(c.texts, texts)).toEqual([]);
    expect(
      differences(
        c.cleaned,
        c.cleaned.map(([t]) => [t, hamming.cleanText(t)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.draws,
        c.draws.map(([s, i]) => [s, i, hamming.draw(s, i)]),
      ),
    ).toEqual([]);
  });

  it("works the cousins' check digits and the fewest checks as the engine does", () => {
    expect(differences(c.cousins, hamming.cousins())).toEqual([]);
    expect(
      differences(
        c.isbns,
        c.isbns.map(([d]) => [d, hamming.isbnCheck(d as string)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.ibans,
        c.ibans.map(([i]) => [i, hamming.ibanRemainder(i as string)]),
      ),
    ).toEqual([]);
    const least = c.least_checks.map(([m]) => [m, hamming.leastChecks(m)]);
    expect(differences(c.least_checks, least)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const start = c.start as hamming.Line;
    expect(() => hamming.checkLine({ ...start, message: 16 })).toThrow(/a message is a whole number from 0 to 15/);
    expect(() => hamming.checkLine({ ...start, noise: 0.6 })).toThrow(/from naught to 0.5/);
    expect(() => hamming.checkLine({ ...start, seed: -1 })).toThrow(/a seed is a whole number/);
    expect(() => hamming.circles([0, 1])).toThrow(/seven or eight bits/);
    expect(() => hamming.flipped(hamming.encode(0), [8])).toThrow(/a position of the word, each once/);
    expect(() => hamming.play(start, [3, 3])).toThrow(/a position of the word, each once/);
    expect(() => hamming.isbnCheck("97803064061")).toThrow(/twelve digits/);
    expect(() => hamming.ibanRemainder("GB82 WEST")).toThrow(/5 to 34 letters and digits/);
    expect(() => hamming.leastChecks(0)).toThrow(/the message's bits/);
    expect(() => hamming.send("a", 0.7, 1)).toThrow(/from naught to 0.5/);
  });
});

describe("the tower of Hanoi's port (hanoi)", () => {
  const c = cases.hanoi;
  const exact = (v: bigint) => v.toString();
  const each = <T>(f: (peg: number) => T) => [0, 1, 2].map(f);

  it("keeps the engine's constants and start", () => {
    expectEngineConstants([hanoi], c.constants);
    expect(() => hanoi.checkTower(c.start)).not.toThrow();
  });

  it("counts every tower from one disc to sixty-four as the engine does, its moves exact", () => {
    const counts = c.counts.map((k) => {
      const p = hanoi.count(k.discs);
      return { ...p, moves: exact(p.moves), smallest: exact(p.smallest), positions: exact(p.positions) };
    });
    expect(differences(c.counts, counts)).toEqual([]);
  });

  it("plays the shortest way of one to five discs, steps of eight and ten and the Gray code as the engine does", () => {
    const ways = c.ways.map(({ discs }) => ({
      discs,
      moves: Array.from({ length: 2 ** discs - 1 }, (_, i) => hanoi.moveOf(discs, i + 1)),
      pegs: Array.from({ length: 2 ** discs }, (_, m) => hanoi.pegsAfter(discs, m)),
      smallest: Array.from({ length: discs }, (_, i) => exact(hanoi.movesOfDisc(discs, i + 1))),
    }));
    expect(differences(c.ways, ways)).toEqual([]);
    const steps = c.steps.map(([n, m]) => {
      const [discs, step] = [n as number, m as number];
      return [discs, step, hanoi.pegsAfter(discs, step), step === 0 ? null : hanoi.moveOf(discs, step)];
    });
    expect(differences(c.steps, steps)).toEqual([]);
    const gray = c.gray.map(([m]) => [m, hanoi.gray(m as number), m === 0 ? null : hanoi.discOfMove(m as number)]);
    expect(differences(c.gray, gray)).toEqual([]);
  });

  it("answers every position as the engine does: the moves left, the best moves, the tops and the figures", () => {
    const places = c.places.map(([pegs]) => {
      const p = pegs as number[];
      const best = each((g) => hanoi.bestMove(p, g));
      return [p, each((g) => hanoi.movesLeft(p, g)), best, each((g) => hanoi.topOf(p, g)), hanoi.figures(p)];
    });
    expect(differences(c.places, places)).toEqual([]);
    const moving = c.moving.map(([pegs, s, g]) => {
      const [p, from, to] = [pegs as number[], s as number, g as number];
      const why = hanoi.refusal(p, from, to);
      return [p, from, to, why, why ? null : hanoi.moved(p, from, to)];
    });
    expect(differences(c.moving, moving)).toEqual([]);
  });

  it("says a time and marks the spans as the engine does", () => {
    const spans = c.spans.map(([s]) => [s, hanoi.span(s as number)]);
    expect(differences(c.spans, spans)).toEqual([]);
    expect(differences(c.marks, hanoi.marks())).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => hanoi.leastMoves(0)).toThrow(/1 to 64 whole discs/);
    expect(() => hanoi.count(65)).toThrow(/1 to 64 whole discs/);
    expect(() => hanoi.checkTower({ discs: 11, count: 5 })).toThrow(/1 to 10 whole discs/);
    expect(() => hanoi.checkTower({ discs: 5, count: 0 })).toThrow(/1 to 64 whole discs/);
    expect(() => hanoi.pegsAfter(3, 8)).toThrow(/naught to 2ⁿ − 1/);
    expect(() => hanoi.moveOf(3, 0)).toThrow(/counted from 1/);
    expect(() => hanoi.movesOfDisc(5, 6)).toThrow(/a disc is 1 to n/);
    expect(() => hanoi.discOfMove(1024)).toThrow(/a move played is 1 to 1023/);
    expect(() => hanoi.gray(-1)).toThrow(/a step played is naught to 1023/);
    expect(() => hanoi.movesLeft([0, 3], 2)).toThrow(/a peg is 0, 1 or 2/);
    expect(() => hanoi.figures([])).toThrow(/1 to 10 whole discs/);
    expect(() => hanoi.span(Infinity)).toThrow(/a time is naught/);
    expect(() => hanoi.firstLonger(-1)).toThrow(/a time is naught/);
    expect(() => hanoi.moved([1, 0], 1, 1)).toThrow(/no such move: same/);
  });
});

describe("all the lights on's port (lights)", () => {
  const c = cases.lights;

  it("keeps the engine's constants", () => {
    const fromDefaults = ["EXHIBIT_SHAPE", "EXHIBIT_SIZE", "EXHIBIT_GOAL", "EXHIBIT_SEED"];
    expectEngineConstants([lights], c.constants, fromDefaults);
  });

  it("builds every board as the engine does: its keys, its elimination, every key pressed once", () => {
    for (const k of c.boards) {
      const board = k.board as lights.Board;
      const n = lights.lamps(board);
      const red = lights.reduce(board);
      const reduction = n <= 25 ? red : { rank: red.rank, pivots: red.pivots, quiet: red.quiet };
      const port = {
        board,
        lamps: n,
        reach: Array.from({ length: n }, (_, key) => lights.reach(board, key)),
        reduction,
        everything: lights.switched(board, new Array<number>(n).fill(1)),
        seeds: k.seeds.map(([seed]) => [seed, lights.deal(board, seed as number)]),
        alone: [0, lights.alone(board, 0, red)],
      };
      const engine = Object.fromEntries(Object.entries(k).filter(([name]) => name !== "starts"));
      expect(differences(engine, port)).toEqual([]);
    }
  });

  it("answers every start as the engine does: its figures, its fewest keys and the lamps after each", () => {
    for (const k of c.boards) {
      const board = k.board as lights.Board;
      const red = lights.reduce(board);
      for (const s of k.starts) {
        const goals = lights.GOALS;
        const solved = Object.fromEntries(goals.map((g) => [g, lights.solve(board, s.lamps, g, red)]));
        const walk = (keys: number[] | null) => {
          let lamps = s.lamps;
          return (keys ?? []).flatMap((v, key) => (v ? [(lamps = lights.press(board, lamps, key))] : []));
        };
        const port = {
          lamps: s.lamps,
          figures: Object.fromEntries(goals.map((g) => [g, lights.figures(board, s.lamps, g, red)])),
          solve: solved,
          walk: Object.fromEntries(goals.map((g) => [g, walk(solved[g])])),
        };
        expect(differences(s, port)).toEqual([]);
      }
    }
  });

  it("switches each lamp of the seven alone by five keys, three times against twice", () => {
    const seven: lights.Board = { shape: "ring", size: 7 };
    const port = c.seven_alone.map(([lamp]) => [lamp, lights.alone(seven, lamp as number) ?? []]);
    expect(differences(c.seven_alone, port)).toEqual([]);
    const counts = c.seven_alone.map(([lamp]) => lights.switched(seven, lights.alone(seven, lamp as number) ?? []));
    expect(differences(c.seven_switched, counts)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const ring: lights.Board = { shape: "ring", size: 7 };
    expect(() => lights.lamps({ shape: "torus" as lights.Shape, size: 7 })).toThrow(/a board is one of/);
    expect(() => lights.lamps({ shape: "ring", size: 31 })).toThrow(/a ring's lamps/);
    expect(() => lights.lamps({ shape: "grid", size: 10 })).toThrow(/a grid's side/);
    expect(() => lights.figures(ring, [0, 1, 2, 0, 0, 0, 0], "on")).toThrow(/a pattern is 7 values/);
    expect(() => lights.press(ring, [0, 0, 0, 0, 0, 0], 0)).toThrow(/a pattern is 7 values/);
    expect(() => lights.press(ring, [0, 0, 0, 0, 0, 0, 0], 7)).toThrow(/a key is/);
    expect(() => lights.solve(ring, [0, 0, 0, 0, 0, 0, 0], "half" as lights.Goal)).toThrow(/a goal is one of/);
    expect(() => lights.deal(ring, -1)).toThrow(/a seed/);
    expect(() => lights.alone(ring, 7)).toThrow(/a lamp is/);
  });
});

describe("who sorts faster?'s port (sorting)", () => {
  const c = cases.sorting;
  /** The engine's way of writing a method's steps: "c0-1 s0-1 m5-2 …". */
  const line = (steps: readonly sorting.Event[]) => steps.map(([kind, i, j]) => `${kind[0]}${i}-${j}`).join(" ");

  it("keeps the engine's constants", () => {
    const fromDefaults = ["EXHIBIT_CARDS", "EXHIBIT_ORDER", "EXHIBIT_SEED", "START_MANY", "START_SPEED"];
    expectEngineConstants([sorting], c.constants, fromDefaults);
  });

  it("deals every deck as the engine does, its figures and, up to twenty cards, every step", () => {
    for (const k of c.decks) {
      const deck = k.deck as sorting.Deck;
      const cards = sorting.deal(deck);
      const shown = sorting.figures(deck);
      const steps = Object.fromEntries(sorting.METHODS.map((m) => [m, line(sorting.events(m, cards))]));
      expect(differences(k, { deck, cards, figures: shown, steps: k.steps === null ? null : steps })).toEqual([]);
      sorting.METHODS.forEach((m, i) => {
        const taken = sorting.events(m, cards);
        expect(sorting.apply(cards, taken)).toEqual(Array.from({ length: deck.cards }, (_, n) => n + 1));
        expect(sorting.questions(taken)).toBe(shown.counts[i]);
      });
    }
  });

  it("answers many cards as the engine does, from one to a billion, with each question's bits", () => {
    const port = c.many.map((m) => sorting.many(m.cards, m.speed));
    expect(differences(c.many, port)).toEqual([]);
    const bits = c.many.map((m) => sorting.METHODS.map((method) => sorting.bitsPerQuestion(method, m.cards)));
    const engine = c.many.map((m) => m.bits_per_question);
    expect(differences(engine, bits)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => sorting.deal({ cards: 201, order: "shuffled", seed: 1 })).toThrow(/from 1 to 200/);
    expect(() => sorting.deal({ cards: 20, order: "halved" as sorting.Order, seed: 1 })).toThrow(/a deck is one of/);
    expect(() => sorting.deal({ cards: 20, order: "shuffled", seed: -1 })).toThrow(/a seed/);
    expect(() => sorting.events("bubble", [1, 1, 2])).toThrow(/the cards 1 to n/);
    expect(() => sorting.events("bogo" as sorting.Method, [1, 2])).toThrow(/a method is one of/);
    expect(() => sorting.many(0, 1)).toThrow(/from 1 to 1000000000/);
    expect(() => sorting.many(20, 1e11)).toThrow(/a speed is/);
  });
});

describe("the Game of Life's port (conway)", () => {
  const c = cases.conway;
  /** The engine's way of writing cells: "x,y x,y …", by x, then y. */
  const line = (cells: readonly conway.Cell[]) => cells.map(([x, y]) => `${x},${y}`).join(" ");
  const cellsOf = (text: string): conway.Cell[] =>
    text === "" ? [] : text.split(" ").map((xy) => xy.split(",").map(Number) as unknown as conway.Cell);
  /** The engine's `fate`, as the page follows a history: the first verdict by `horizon`, or none. */
  const fate = (cells: readonly conway.Cell[], torus: boolean, horizon = conway.MOST_GENERATIONS) => {
    const life = new conway.Life(cells, torus);
    let seen = life.verdict();
    while (seen === null && life.counts.length <= horizon) {
      life.advance();
      seen = life.verdict();
    }
    return seen;
  };
  /** The engine's `figures`, as the page shows them after `g` generations. */
  const figures = (setup: conway.Setup, g: number) => {
    const life = new conway.Life(conway.start(setup), setup.torus);
    for (let i = 0; i < g; i++) life.advance();
    return conway.shown(life, setup.torus);
  };

  it("keeps the engine's constants and its patterns", () => {
    expectEngineConstants([conway], c.constants, ["START_PATTERN", "SOUP_SEED", "SOUP_DENSITY"]);
    const shapes = Object.fromEntries(Object.keys(conway.SHAPES).map((n) => [n, line(conway.shape(n as "glider"))]));
    expect(differences(c.shapes, shapes)).toEqual([]);
  });

  it("starts, judges and runs every setup as the engine does, and shows the same figures", () => {
    for (const k of c.setups) {
      const setup = k.setup as conway.Setup;
      const first = conway.start(setup);
      expect(line(first), setup.pattern).toBe(k.start);
      // A soup on the open plane is judged only as far as the engine was asked.
      const reach = first.length > 1000 && !setup.torus ? 200 : conway.MOST_GENERATIONS;
      expect(differences(k.verdict, fate(first, setup.torus, reach)), setup.pattern).toEqual([]);
      const run = conway.run(first, setup.torus, k.horizon);
      expect(differences(k.counts, run.counts), setup.pattern).toEqual([]);
      expect(line(run.cells)).toBe(k.last);
      const shown = k.figures.map((f) => figures(setup, f.generation));
      expect(differences(k.figures, shown), setup.pattern).toEqual([]);
    }
  });

  it("judges Gardner's rows as the engine does, and the verdicts that come and go", () => {
    for (const k of c.rows) {
      const first = cellsOf(k.start);
      expect(differences(k.verdict, fate(first, false))).toEqual([]);
      const run = conway.run(first, false, k.horizon);
      expect(differences(k.counts, run.counts)).toEqual([]);
      expect(line(run.cells)).toBe(k.last);
    }
    for (const [setup, later] of c.late as [conway.Setup, { generation: number }[]][]) {
      const shown = later.map((f) => figures(setup, f.generation));
      expect(differences(later, shown)).toEqual([]);
    }
  });

  it("draws the trick's two curves as the engine counts them", () => {
    expect(differences(c.trick, conway.trick())).toEqual([]);
  });

  it("stops where the engine's bounds stop it", () => {
    const gun: conway.Setup = { pattern: "gun", torus: false, seed: 0, density: 0 };
    const life = new conway.Life(conway.start(gun), false);
    for (let g = 0; g < 130; g++) life.advance();
    expect(life.open).toBe(true);
    // A row of 4000 grows to 11,994 in a generation: the plane steps no further.
    const row = new conway.Life(
      Array.from({ length: 4000 }, (_, x) => [x, 0] as const),
      false,
    );
    row.advance();
    expect(row.open).toBe(false);
    expect(() => row.advance()).toThrow(/at most 5000 live cells/);
  });

  it("refuses what the engine refuses", () => {
    const plane = { pattern: "rpentomino", torus: false, seed: 1970, density: 0.3 } as conway.Setup;
    expect(() => conway.start({ ...plane, pattern: "acorn" as conway.Pattern })).toThrow(/a pattern is one of/);
    expect(() => conway.start({ ...plane, seed: -1 })).toThrow(/a seed/);
    expect(() => conway.start({ ...plane, density: 1.5 })).toThrow(/from naught to one/);
    expect(() => conway.soup(1, 0.3, 4, 56)).toThrow(/width is a whole number from 8 to 256/);
    expect(() => conway.run([[112, 0]], true, 1)).toThrow(/within its width and height/);
    expect(() => conway.run([[0.5, 0]], false, 1)).toThrow(/pair of whole numbers/);
    expect(() => conway.run([[5000, 0]], false, 1)).toThrow(/within 4096 cells/);
    const row = Array.from({ length: 4000 }, (_, x) => [x, 0] as const);
    expect(conway.run(row, false, 1).counts).toEqual([4000, 11_994]);
    expect(() => conway.run(row, false, 2)).toThrow(/at most 5000 live cells/);
    expect(() => conway.run([], false, 10_001)).toThrow(/the generations is a whole number from 0 to 10000/);
  });
});

describe("why winter is cold's port (seasons)", () => {
  const c = cases.seasons;
  const num = (row: unknown[]) => row as number[];

  it("has the engine's constants, its sun, its sky, its rises, its light and its spreads", () => {
    expectEngineConstants([seasons], c.constants);
    const suns = c.suns.map(([n]) => [n, seasons.sun(n as number)]);
    expect(differences(c.suns, suns)).toEqual([]);
    const sky = c.sky.map((row) => {
      const [lat, dec, h] = num(row);
      return [lat, dec, h, seasons.skyPoint(lat, dec, h)];
    });
    expect(differences(c.sky, sky)).toEqual([]);
    const rises = c.rises.map((row) => {
      const [lat, dec, h0] = num(row);
      return [lat, dec, h0, seasons.riseHourAngleDeg(lat, dec, h0), seasons.dayHours(lat, dec, h0)];
    });
    expect(differences(c.rises, rises)).toEqual([]);
    const light = c.light.map((row) => {
      const [lat, dec, r] = num(row);
      return [lat, dec, r, seasons.dailyInsolationWM2(lat, dec, r), seasons.noonWM2(lat, dec, r)];
    });
    expect(differences(c.light, light)).toEqual([]);
    const spreads = c.spreads.map(([a]) => [a, seasons.spreadM2(a as number)]);
    expect(differences(c.spreads, spreads)).toEqual([]);
  });

  it("finds the year's equinoxes, solstices and apsides where the engine does", () => {
    expect(differences(c.calendar, seasons.calendar())).toEqual([]);
    const crossings = c.crossings.map((row) => [row[0], row[1], seasons.crossingN(row[0], row[1])]);
    expect(differences(c.crossings, crossings)).toEqual([]);
    const apsides = c.apsides.map((row) => [row[0], row[1], seasons.apsisN(row[0], row[1])]);
    expect(differences(c.apsides, apsides)).toEqual([]);
  });

  it("gives sixteen places' figures and four years as the engine does", () => {
    const places = c.places.map((k) => ({ place: k.place, figures: seasons.figures(k.place as seasons.Place) }));
    expect(differences(c.places, places)).toEqual([]);
    const years = c.years.map((row) => {
      const [lat, tilt] = row as [number, number];
      const days = seasons.year(lat, tilt);
      const column = (key: keyof seasons.YearDay) => days.map((d) => d[key]);
      const curves = {
        declination_deg: column("declination_deg"),
        noon_altitude_deg: column("noon_altitude_deg"),
        day_h: column("day_h"),
        insolation_w_m2: column("insolation_w_m2"),
      };
      return [lat, tilt, curves, seasons.yearFigures(lat, tilt)];
    });
    expect(differences(c.years, years)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: seasons.Place = { latitude_deg: seasons.WINTERTHUR_DEG, day: 3, tilt_deg: seasons.TILT_DEG };
    expect(() => seasons.figures({ ...page, latitude_deg: 91 })).toThrow(/−90° to 90°/);
    expect(() => seasons.figures({ ...page, day: 0.5 })).toThrow(/a day of 2026 is 1 to 365/);
    expect(() => seasons.figures({ ...page, day: Number.NaN })).toThrow(/a day of 2026/);
    expect(() => seasons.figures({ ...page, tilt_deg: 46 })).toThrow(/tilted 0° to 45°/);
    expect(() => seasons.year(10, -1)).toThrow(/tilted/);
    expect(() => seasons.sun(Number.POSITIVE_INFINITY)).toThrow(/finite number of days/);
    expect(() => seasons.skyPoint(47, 10, Number.NaN)).toThrow(/hour angle/);
    expect(() => seasons.crossingN(Number.NaN, 0)).toThrow(/finite/);
    expect(() => seasons.apsisN(0, Number.POSITIVE_INFINITY)).toThrow(/finite/);
  });
});

describe("how the zebra gets its stripes' port (zebra)", () => {
  const c = cases.zebra;
  /** A field's plain sum and a weighted one, cell by cell in order, as the writer adds them. */
  const digest = (values: ArrayLike<number>) => {
    let plain = 0;
    let weighted = 0;
    for (let k = 0; k < values.length; k++) {
      plain += values[k];
      weighted += values[k] * ((k % 7) + 1);
    }
    return [plain, weighted];
  };
  /** A field drawn by the writer's rule: dark a fifth above `level`, light a fifth below. */
  const ruled = (rule: string, level: number) => {
    const sk = zebra.skin();
    const dark = (x: number, y: number) => {
      if (rule === "stripes" || (rule === "mixed" && x < 12)) return Math.floor(x / 3) % 2 === 0;
      const spot = x % 6 < 2 && y % 6 < 2;
      return rule === "holes" ? !spot : spot;
    };
    return sk.xs.map((x, k) => level * (dark(x, sk.ys[k]) ? 1.2 : 0.8));
  };

  it("keeps the engine's constants, but the page's seed, which comes with the defaults", () => {
    expectEngineConstants([zebra], c.constants, ["START_SEED"]);
  });

  it("gives every coat's figures, band, fastest wave and growth, the even states and the waves as the engine does", () => {
    const coats = c.coats.map((k) => ({
      coat: k.coat,
      figures: zebra.figures(k.coat),
      band: zebra.band(k.coat),
      fastest: zebra.fastest(k.coat),
      growth: k.growth.map(([q]) => [q, zebra.growth(k.coat, q as number)]),
      step: zebra.stepOf(k.coat),
    }));
    expect(differences(c.coats, coats)).toEqual([]);
    const jacobians = c.jacobians.map(([b]) => [
      b,
      zebra.steady(b as number),
      zebra.jacobian(b as number),
      zebra.criticalRatio(b as number),
    ]);
    expect(differences(c.jacobians, jacobians)).toEqual([]);
    const waves = c.waves.map(([q]) => [q, zebra.wavelength(q)]);
    expect(differences(c.waves, waves)).toEqual([]);
  });

  it("lays out the skin's cells, their neighbours and the tail's columns as the engine does", () => {
    const sk = zebra.skin();
    const skin = {
      count: sk.xs.length,
      xs: sk.xs,
      ys: sk.ys,
      body: sk.body,
      neighbours: c.skin.neighbours.map(([k]) => [k, sk.neighbours[k as number]]),
      columns: sk.columns.map((column) => [column.length, column[0]]),
    };
    expect(differences(c.skin, skin)).toEqual([]);
  });

  it("steps five coats thirty steps, the cheetah's 1,000 and the zebra's 3,750, and sees what the engine sees", () => {
    for (const k of c.runs) {
      const f = zebra.start(k.coat);
      const start = { u: Array.from(f.u), v: Array.from(f.v), digest: [...digest(f.u), ...digest(f.v)] };
      for (let left = k.steps; left > 0; left -= Math.min(left, 1000)) zebra.advance(k.coat, f, Math.min(left, 1000));
      const end = { u: Array.from(f.u), v: Array.from(f.v), digest: [...digest(f.u), ...digest(f.v)] };
      const port = { coat: k.coat, steps: k.steps, start, end, pattern: zebra.pattern(k.coat, f.u) };
      expect(differences(k, port), JSON.stringify(k.coat)).toEqual([]);
    }
    const level = zebra.steady(zebra.ZEBRA_B)[0];
    const page = c.coats[0].coat;
    const read = c.ruled.map(([rule]) => [rule, zebra.pattern(page, ruled(rule as string, level))]);
    expect(differences(c.ruled, read)).toEqual([]);
  });

  it("runs Turing's ring and counts its peaks as the engine does", () => {
    for (const k of c.rings) {
      const f = zebra.ringStart(k.coat);
      const start = Array.from(f.u);
      zebra.ringAdvance(k.coat, f, 100);
      const after = [Array.from(f.u), Array.from(f.v)];
      const run = zebra.ringStart(k.coat);
      zebra.ringAdvance(k.coat, run, Math.round(200 / zebra.stepOf(k.coat)));
      const port = { coat: k.coat, start, after, peaks: zebra.peaks(k.coat, run.u) };
      expect(differences(k, port), JSON.stringify(k.coat)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: zebra.Coat = { d_u: 0.25, d_v: 5, supply_b: 1.55, seed: 1952, ring_cells: 20 };
    expect(() => zebra.figures({ ...page, d_u: 1.5 })).toThrow(/d_u is 0\.05 to 1/);
    expect(() => zebra.start({ ...page, d_v: Number.NaN })).toThrow(/d_v is 0\.05 to 10/);
    expect(() => zebra.ringStart({ ...page, supply_b: 0.5 })).toThrow(/B is 0\.9 to 2/);
    expect(() => zebra.figures({ ...page, seed: -1 })).toThrow(/seed/);
    expect(() => zebra.figures({ ...page, ring_cells: 7 })).toThrow(/8 to 120 cells/);
    expect(() => zebra.wavelength(0)).toThrow(/more than naught/);
    expect(() => zebra.advance(page, zebra.start(page), 1243)).toThrow(/2,000,000 cell updates/);
  });
});

describe("the ants on two bridges' port (ants)", () => {
  const c = cases.ants;
  const page = c.sets[0].bridge as ants.Bridge;
  const digest = (log: ants.Choice[]) =>
    log.reduce((sum, [t, fork, branch], i) => sum + (t * 4 + fork * 2 + branch) * ((i % 7) + 1), 0);

  it("keeps the engine's constants and Goss et al.'s runs", () => {
    // The page's long branch and ants a minute come with the defaults.
    expectEngineConstants([ants], c.constants, ["EXHIBIT_LONG_CM", "EXHIBIT_RATE"]);
  });

  it("walks every bridge's ants as the engine does: the figures, the minutes, the log and the marks", () => {
    for (const k of c.sets) {
      const b = k.bridge as ants.Bridge;
      const r = ants.run(b);
      const port = {
        bridge: k.bridge,
        figures: ants.figures(b, r),
        minutes: r.minutes,
        short: r.short,
        total: r.total,
        log_length: r.log.length,
        log_digest: digest(r.log),
        log_head: r.log.slice(0, 12),
        log_tail: r.log.slice(-6),
        marks: r.marks,
        late_chance: r.late_chance,
        moments: k.moments.map(([t]) => [t, ants.marksAt(r, t as number)]),
        share: ants.share(r),
        decided: ants.decidedMin(r),
      };
      expect(differences(k, port), JSON.stringify(k.bridge)).toEqual([]);
    }
  });

  it("chooses, sets off, crosses, bins and runs a hundred times as the engine does", () => {
    const choices = c.choices.map(([s, l, n]) => [s, l, n, ants.choice(s, l, n)]);
    expect(differences(c.choices, choices)).toEqual([]);
    const departures = c.departures.map(([i, f]) => [i, f, ants.departureTick(i, f)]);
    expect(differences(c.departures, departures)).toEqual([]);
    const crossings = c.crossings.map(([cm]) => [cm, ants.crossingTicks(cm)]);
    expect(differences(c.crossings, crossings)).toEqual([]);
    const bins = c.bins.map(([s]) => [s, ants.binOf(s)]);
    expect(differences(c.bins, bins)).toEqual([]);
    const many = c.many.map(([b]) => [b, ants.many(b as ants.Bridge)]);
    expect(differences(c.many, many)).toEqual([]);
  });

  it("puts on the bridge the ants the log has between their forks", () => {
    const r = ants.run(page);
    expect(ants.walkers(r, 0)).toEqual([{ branch: ants.SHORT, out: true, along: 0 }]);
    for (const tick of [24.5, 65, 240, 7199]) {
      const longest = ants.crossingTicks(page.long_cm);
      const expected = r.log.filter(([t, , b]) => t <= tick && tick - t < (b === ants.SHORT ? 25 : longest)).length;
      const shown = ants.walkers(r, tick);
      expect(shown).toHaveLength(expected);
      expect(shown.every((w) => w.along >= 0 && w.along < 1)).toBe(true);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => ants.run({ ...page, long_cm: 12 })).toThrow(/12\.5 to 50 cm in half centimetres/);
    expect(() => ants.figures({ ...page, long_cm: 20.3 })).toThrow(/in half centimetres/);
    expect(() => ants.run({ ...page, ants_per_min: 0.5 })).toThrow(/1 to 600 ants/);
    expect(() => ants.run({ ...page, exponent: 5 })).toThrow(/exponent n is a whole number from 1 to 4/);
    expect(() => ants.run({ ...page, late: 1 as unknown as boolean })).toThrow(/from the start or comes late/);
    expect(() => ants.many({ ...page, seed: -1 })).toThrow(/a seed is a whole number/);
    expect(() => ants.choice(-1, 0)).toThrow(/naught or more/);
    expect(() => ants.choice(1, 1, 0)).toThrow(/exponent n/);
    expect(() => ants.marksAt(ants.run(page), -1)).toThrow(/whole tick/);
    expect(() => ants.many(page, 0)).toThrow(/1 to 1000 runs/);
  });
});

describe("why the elephant has thick legs' port (scaling)", () => {
  const c = cases.scaling;

  it("keeps the engine's constants, Kleiber's table and his line", () => {
    expectEngineConstants([scaling], c.constants, ["SAFETY"]);
    expect(differences(c.fit, scaling.fit())).toEqual([]);
  });

  it("scales the mouse in every build and breaks its bones where the engine does", () => {
    const sets = c.sets.map((k) => ({ animal: k.animal, figures: scaling.figures(k.animal as scaling.Animal) }));
    expect(differences(c.sets, sets)).toEqual([]);
    const factors = c.factors.map(([m, b]) => {
      const [kg, build] = [m as number, b as scaling.Build];
      return [
        kg,
        build,
        scaling.ratio(kg),
        scaling.lengthFactor(kg),
        scaling.boneFactor(kg, build),
        scaling.postureFactor(kg, build),
        scaling.stressFactor(kg, build),
      ];
    });
    expect(differences(c.factors, factors)).toEqual([]);
    const breaking = c.breaking.map(([b, s]) => [b, s, scaling.breakingKg(b as scaling.Build, s as number)]);
    expect(differences(c.breaking, breaking)).toEqual([]);
  });

  it("answers the fire, its lines and the pulse as the engine does", () => {
    const fires = c.fires.map(([m]) => {
      const kg = m as number;
      const lines = [2 / 3, 0.75, 1].map((p) => scaling.lineW(kg, p));
      return [kg, scaling.powerW(kg), scaling.foodKcalDay(kg), scaling.pulsePerMin(kg), lines];
    });
    expect(differences(c.fires, fires)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: scaling.Animal = { mass_kg: 3672, build: "mouse", safety: 3 };
    expect(() => scaling.figures({ ...page, mass_kg: 0.02 })).toThrow(/from the mouse's 0\.021 kg to 10000 kg/);
    expect(() => scaling.figures({ ...page, mass_kg: Number.NaN })).toThrow(/from the mouse's/);
    expect(() => scaling.figures({ ...page, build: "horse" as scaling.Build })).toThrow(/a build is one of/);
    expect(() => scaling.figures({ ...page, safety: 0.5 })).toThrow(/safety factor is 1 to 10/);
    expect(() => scaling.breakingKg("mouse", Number.NaN)).toThrow(/safety factor is 1 to 10/);
    expect(() => scaling.powerW(0)).toThrow(/finite and more than naught/);
    expect(() => scaling.lineW(1, 1.5)).toThrow(/at most 1/);
    expect(() => scaling.pulsePerMin(-1)).toThrow(/finite and more than naught/);
    expect(() => scaling.stressFactor(20_000, "needed")).toThrow(/from the mouse's/);
  });
});

describe("the compost heap's port (compost)", () => {
  const c = cases.compost;
  const page = c.sets[0].heap as compost.Heap;
  const state = (s: number[]): compost.State => ({ temp_c: s[0], core_kg: s[1], rim_kg: s[2] });

  it("keeps the engine's constants", () => {
    expectEngineConstants([compost], c.constants);
  });

  it("builds, runs and turns every heap as the engine does", () => {
    for (const k of c.sets) {
      const heap = k.heap as compost.Heap;
      const port = {
        heap: k.heap,
        turns: k.turns,
        food_kg_m3: compost.foodKgM3(heap),
        heat_capacity_j_k: compost.heatCapacityJK(heap),
        built: compost.built(heap),
        run: compost.run(heap, k.turns),
      };
      expect(differences(k, port), JSON.stringify([k.heap, k.turns])).toEqual([]);
    }
  });

  it("weighs the temperatures, steps and turns as the engine does", () => {
    const factors = c.factors.map(([t]) => [
      t,
      compost.rateFactor(t),
      compost.productionW(t, 50),
      compost.lossW(page, t),
    ]);
    expect(differences(c.factors, factors)).toEqual([]);
    const steps = c.steps.map(([s, h]) => [s, h, compost.advance(page, state(s as number[]), h as number)]);
    expect(differences(c.steps, steps)).toEqual([]);
    const turned = c.turned.map(([s]) => [s, compost.turned(page, state(s as number[]))]);
    expect(differences(c.turned, turned)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => compost.run({ ...page, volume_m3: 0.05 })).toThrow(/0\.1 to 8 cubic metres/);
    expect(() => compost.built({ ...page, air_c: Number.NaN })).toThrow(/−10 to 35 °C/);
    expect(() => compost.steadyC({ ...page, food: 0.9 })).toThrow(/four fifths/);
    expect(() => compost.run(page, [1, 1, 1, 1, 1, 1, 1])).toThrow(/at most 6 times/);
    expect(() => compost.run(page, [85])).toThrow(/from naught to 84/);
    expect(() => compost.advance(page, compost.built(page), 7200)).toThrow(/at most an hour/);
    expect(() => compost.rateFactor(Number.POSITIVE_INFINITY)).toThrow(/a number/);
  });
});

describe("the ring the water holds' port (tension)", () => {
  const c = cases.tension;
  type Case = (typeof c.rings)[number];

  /** The port's answer to one of the engine's rings, in the engine's shape. */
  const answer = (k: Case) => {
    const sol = tension.solve(k.ring as tension.Ring);
    const table = (s: tension.Side) => ({
      psi: s.psi,
      height: s.height,
      volume: s.volume,
      shot: s.shot.slice(1),
      reach: s.reach,
    });
    const surfaces = (p: tension.Profile) => ({
      outer_x: p.outer.map(([x]) => x),
      outer_z: p.outer.map(([, z]) => z),
      inner_x: p.inner.map(([x]) => x),
      inner_z: p.inner.map(([, z]) => z),
      outer_theta: p.outer_theta,
      inner_theta: p.inner_theta,
    });
    return {
      ring: k.ring,
      solution: {
        capillary_m: sol.capillary_m,
        big_r: sol.big_r,
        small_r: sol.small_r,
        outer: table(sol.outer),
        inner: table(sol.inner),
        tear: sol.tear,
        top: sol.top,
        top_volume: sol.top_volume,
      },
      figures: tension.figures(sol),
      curve: tension.curve(sol, 12),
      pulls: k.pulls.map(([h]) => [h, tension.pullN(sol, h)]),
      profiles: k.profiles.map(([h]) => [h, surfaces(tension.profile(sol, h as number))]),
    };
  };

  it("has the engine's constants and liquids", () => {
    // The NBS ring is the page's start, which comes with the defaults.
    const start = ["NBS_CIRCUMFERENCE_M", "NBS_RATIO", "NBS_RADIUS_M", "NBS_WIRE_M"];
    expectEngineConstants([tension], c.constants, start);
    expect(differences(c.liquids, tension.LIQUIDS)).toEqual([]);
  });

  it("solves every ring as the engine does: the tables, the tear, the greatest pull, the surfaces", () => {
    for (const k of c.rings) {
      const port = answer(k);
      expect(compared(k, port).shape).toEqual([]);
      // Within 1e-7, not 1e-9: the greatest pull's height is a golden search on a flat top and
      // the tear a fold, where a last bit of a sine rounded the other way moves the found height
      // by some 1e-8 (the pulls there hardly move: the greatest to 1e-15).
      expect(worst(k, port)).toBeLessThan(1e-7);
      expect(differences(k.figures.factor, port.figures.factor)).toEqual([]);
    }
  });

  it("gives water's tension, a straight edge's pull and Zuidema and Waters' factor as the engine does", () => {
    const waters = c.waters.map(([k]) => [k, tension.waterTensionNM(k)]);
    expect(differences(c.waters, waters)).toEqual([]);
    const edges = c.edges.map(([h]) => [h, tension.edgeShare(h)]);
    expect(differences(c.edges, edges)).toEqual([]);
    const fit = c.zw.map(([r, p]) => [r, p, tension.zuidemaWaters(r as tension.Ring, p as number)]);
    expect(differences(c.zw, fit)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.rings[0].ring as tension.Ring;
    expect(() => tension.solve({ ...page, radius_m: 0.06 })).toThrow(/4 to 50 mm/);
    expect(() => tension.solve({ ...page, wire_m: Number.NaN })).toThrow(/0\.05 to 0\.5 mm/);
    expect(() => tension.solve({ ...page, liquid: "mercury" as tension.LiquidName })).toThrow(/water, soap/);
    expect(() => tension.waterTensionNM(240)).toThrow(/−25 °C/);
    expect(() => tension.edgeShare(2.1)).toThrow(/two capillary lengths/);
    const sol = tension.solve(page);
    expect(() => tension.pullN(sol, -2 * page.wire_m)).toThrow(/under the level/);
    expect(() => tension.curve(sol, 0)).toThrow(/1 to 1000 steps/);
  });
});

describe("a secret agreed in public's port (keys)", () => {
  const c = cases.keys;

  it("has the engine's bounds, and offers its primes", () => {
    expectEngineConstants([keys], c.constants);
    expect(keys.primes()).toEqual(c.primes);
  });

  it("exchanges, listens and forges as the engine does", () => {
    for (const k of c.exchanges)
      expect(differences(k.figures, keys.figures(k.exchange)), JSON.stringify(k.exchange)).toEqual([]);
    for (const [p, g, powers] of c.cycles) expect(keys.cycle(p as number, g as number)).toEqual(powers);
  });

  it("draws the contest's secrets and runs it, up to 26 binary digits, and estimates as the engine does", () => {
    const duels = c.duels.map(([bits, seed]) => [bits, seed, keys.duel(bits as number, seed as number)]);
    expect(differences(c.duels, duels)).toEqual([]);
    const works = c.works.map(([bits]) => [bits, keys.work(bits as number)]);
    expect(differences(c.works, works)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const start = c.exchanges[0].exchange;
    expect(() => keys.figures({ ...start, p: 21 })).toThrow(/21 is no prime/);
    expect(() => keys.figures({ ...start, p: 103 })).toThrow(/from 5 to 101/);
    expect(() => keys.figures({ ...start, g: 1 })).toThrow(/the base: a whole number from 2 to 22/);
    expect(() => keys.figures({ ...start, a: 23 })).toThrow(/a secret/);
    expect(() => keys.secrets(23, -1)).toThrow(/a seed/);
    expect(() => keys.duel(27, 0)).toThrow(/from 5 to 26/);
    expect(() => keys.work(257)).toThrow(/from 5 to 256/);
  });
});

describe("how big is the earth's port (eratosthenes)", () => {
  const c = cases.eratosthenes;
  const page = c.trials[0].trial as eratosthenes.Trial;

  it("has the engine's bounds", () => {
    expectEngineConstants([eratosthenes], c.constants);
  });

  it("finds every trial's shadows, ground, girth and disc as the engine does", () => {
    for (const k of c.trials) {
      const trial = k.trial as eratosthenes.Trial;
      expect(differences(k.figures, eratosthenes.figures(trial)), JSON.stringify(trial)).toEqual([]);
      const disc = k.disc.map(([lat]) => [lat, eratosthenes.discShadowM(trial, lat)]);
      expect(differences(k.disc, disc), JSON.stringify(trial)).toEqual([]);
    }
    const arcs = c.arcs.map(([a, b]) => [a, b, eratosthenes.meridianM(a, b)]);
    expect(differences(c.arcs, arcs)).toEqual([]);
    const shadows = c.shadows.map(([z]) => [z, eratosthenes.shadowM(z)]);
    expect(differences(c.shadows, shadows)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<eratosthenes.Trial>) => () => eratosthenes.figures({ ...page, ...change });
    expect(refused({ third_deg: 66 })).toThrow(/up to 65° from the equator/);
    expect(refused({ north_deg: 24.5 })).toThrow(/at least a degree north/);
    expect(refused({ east_deg: Number.NaN })).toThrow(/60° of longitude apart/);
    expect(refused({ sun_deg: -25 })).toThrow(/overhead up to 24°/);
    expect(refused({ error_mm: -1 })).toThrow(/within naught to 50 mm/);
    expect(refused({ measure: "miles" as eratosthenes.Measure })).toThrow(/one of north, direct, stadia/);
    expect(refused({ stadion_m: 149 })).toThrow(/150 to 210 m/);
  });
});

describe("the growth that levels off's port (yeast)", () => {
  const c = cases.yeast;
  const page = c.sets[0].flask as yeast.Flask;

  it("has the engine's measurements and bounds", () => {
    // PEARL_START is the server's default, which the page asks for.
    expectEngineConstants([yeast], c.constants, ["PEARL_START"]);
  });

  it("finds every flask's figures and its yeast hour by hour as the engine does", () => {
    for (const k of c.sets) {
      const flask = k.flask as yeast.Flask;
      expect(differences(k.figures, yeast.figures(flask)), JSON.stringify(flask)).toEqual([]);
      const hours = k.hours.map(([h]) => {
        const n = yeast.amount(flask, h);
        return [h, n, yeast.growth(flask, n)];
      });
      expect(differences(k.hours, hours), JSON.stringify(flask)).toEqual([]);
    }
    const free = c.free.map(([h]) => [h, yeast.free(page, h)]);
    expect(differences(c.free, free)).toEqual([]);
    expect(differences(c.per_unit, yeast.perUnit())).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<yeast.Flask>) => () => yeast.figures({ ...page, ...change });
    expect(refused({ r_per_h: 0 })).toThrow(/0\.01 to 3 of itself/);
    expect(refused({ capacity: 5 })).toThrow(/holds 10 to 10000/);
    expect(refused({ start: Number.NaN })).toThrow(/units are sown/);
    expect(refused({ harvest_per_h: -1 })).toThrow(/naught to 10000 units an hour/);
    expect(refused({ harvest_from_h: 1001 })).toThrow(/begins at hour 0 to 1000/);
    expect(() => yeast.amount(page, -1)).toThrow(/followed from hour 0/);
  });
});

describe("why one gets tired's port (sleep)", () => {
  const c = cases.sleep;
  const page = c.weeks[0].sleeper as sleep.Sleeper;

  it("has the engine's numbers and measurements", () => {
    expectEngineConstants([sleep], c.constants, ["SHARES", "PHASE_H", "SETTLING_DAYS"]);
  });

  it("finds every week's stretches, its figures and its hours as the engine does", () => {
    for (const k of c.weeks) {
      const sleeper = k.sleeper as sleep.Sleeper;
      const stretches = sleep.week(sleeper);
      expect(differences(k.stretches, stretches), JSON.stringify(sleeper)).toEqual([]);
      expect(differences(k.figures, sleep.figures(sleeper, stretches)), JSON.stringify(sleeper)).toEqual([]);
      const hours = k.hours.map(([t]) => [
        t,
        sleep.pressure(sleeper, stretches, t),
        sleep.upper(sleeper, t),
        sleep.lower(sleeper, t),
        sleep.lag(sleeper, t),
        sleep.sleepiness(sleeper, stretches, t),
      ]);
      expect(differences(k.hours, hours), JSON.stringify(sleeper)).toEqual([]);
    }
  });

  it("finds how long one sleeps after so many hours awake as the engine does", () => {
    for (const [sleeper, lengths] of c.displaced as [sleep.Sleeper, [number, number][]][]) {
      const hours = lengths.map(([h]) => h);
      const mine = sleep.displaced(sleeper, hours).map((d, i) => [hours[i], d]);
      expect(differences(lengths, mine), JSON.stringify(sleeper)).toEqual([]);
    }
    expect(sleep.misses(page)).toBeCloseTo(c.misses, 9);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<sleep.Sleeper>) => () => sleep.week({ ...page, ...change });
    expect(refused({ rise_h: 9 })).toThrow(/climbs with a time constant/);
    expect(refused({ fall_h: Number.NaN })).toThrow(/falls with a time constant/);
    expect(refused({ swing: 0.3 })).toThrow(/by 0 to 0\.25/);
    expect(refused({ what: "party" as sleep.Disturbance })).toThrow(/one of usual, awake/);
    expect(refused({ awake_h: 91 })).toThrow(/kept awake for 0 to 90/);
    expect(refused({ nap_at: 7 })).toThrow(/a nap begins/);
    expect(refused({ nap_h: 4 })).toThrow(/a nap begins/);
    expect(refused({ nights: 2.5 })).toThrow(/one to five night shifts/);
    expect(refused({ zones: 13 })).toThrow(/at most twelve/);
    expect(() => sleep.displaced(page, [91])).toThrow(/kept awake for 0 to 90/);
    expect(() => sleep.pressure(page, sleep.week(page), 169)).toThrow(/followed from hour 0 to 168/);
  });
});

describe("how long the coffee lasts's port (dose)", () => {
  const c = cases.dose;
  const page = c.days[0].day as dose.Day;

  it("has the engine's constants and bounds", () => {
    // The body's water a kilogram, the half-life and the uptake are the server's
    // defaults, which the page asks for; the port carries the day's fields instead.
    expectEngineConstants([dose], c.constants, ["VOLUME_L_PER_KG", "HALF_LIFE_H", "ABSORB_PER_H"]);
  });

  it("finds every day's figures and its hours as the engine does", () => {
    for (const k of c.days) {
      const day = k.day as dose.Day;
      expect(differences(k.figures, dose.figures(day)), JSON.stringify(day)).toEqual([]);
      expect(differences(k.cups, dose.cupHours(day)), JSON.stringify(day)).toEqual([]);
      expect(differences(k.water_l, dose.waterL(day)), JSON.stringify(day)).toEqual([]);
      expect(differences(k.break_down_per_h, dose.breakDownPerH(day)), JSON.stringify(day)).toEqual([]);
      const hours = k.hours.map(([h]) => [
        h,
        dose.bloodMgPerL(day, h as number),
        dose.bodyMg(day, h as number),
        dose.settledMgPerL(day, h as number),
      ]);
      expect(differences(k.hours, hours), JSON.stringify(day)).toEqual([]);
    }
    expect(differences(c.days[0].figures.peak_h, dose.peakAfterCup(page))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<dose.Day>) => () => dose.figures({ ...page, ...change });
    expect(refused({ mass_kg: 0 })).toThrow(/30 to 200 kg/);
    expect(refused({ half_life_h: 20 })).toThrow(/1\.5 to 16 h/);
    expect(refused({ volume_l_per_kg: 0 })).toThrow(/0\.3 to 1\.2 L/);
    expect(refused({ absorb_per_h: 0 })).toThrow(/0\.5 to 30/);
    expect(refused({ cups: 1.5 })).toThrow(/naught to 8 cups/);
    expect(refused({ first_h: 25 })).toThrow(/hour 0 to 24/);
    expect(refused({ every_h: 0 })).toThrow(/0\.5 to 12 h apart/);
    expect(refused({ mg: 401 })).toThrow(/naught to 400 mg/);
    expect(refused({ bed_h: Number.NaN })).toThrow(/hour 12 to 30/);
    expect(() => dose.bloodMgPerL(page, -1)).toThrow(/followed from hour 0/);
    expect(() => dose.bodyMg(page, 73)).toThrow(/followed from hour 0/);
  });
});

describe("how far is a star's port (parallax)", () => {
  const c = cases.parallax;
  const page = c.stars.cygni as parallax.Trial;

  it("has the engine's instruments, bounds and stars", () => {
    expectEngineConstants([parallax], c.constants);
    expect(Object.keys(c.stars)).toEqual(parallax.STAR_NAMES);
    for (const name of parallax.STAR_NAMES) {
      expect(differences(c.stars[name], parallax.star(name, 1)), name).toEqual([]);
    }
  });

  it("finds every star's places over the year, its photographs and its distance as the engine does", () => {
    for (const k of c.trials) {
      const trial = k.trial as parallax.Trial;
      expect(differences(k.figures, parallax.figures(trial)), JSON.stringify(trial)).toEqual([]);
      const places = k.places.map(([y]) => [
        y,
        parallax.wobbleMas(trial, Number(y)),
        parallax.seenMas(trial, Number(y)),
      ]);
      expect(differences(k.places, places), JSON.stringify(trial)).toEqual([]);
    }
    const far = parallax.star("barnard", 20);
    const moved = c.distances.map(([ly]) => [ly, parallax.atDistance(far, Number(ly))]);
    expect(differences(c.distances, moved)).toEqual([]);
    expect(
      differences(
        c.reaches,
        c.reaches.map(([e]) => [e, parallax.reachLy(e)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.suns,
        c.suns.map(([day]) => [day, parallax.sunDeg(day)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<parallax.Trial>) => () => parallax.figures({ ...page, ...change });
    expect(refused({ parallax_mas: 0 })).toThrow(/a parallax is 0.01 to 5000/);
    expect(refused({ lon_deg: 361 })).toThrow(/longitude is 0 to 360/);
    expect(refused({ lat_deg: Number.NaN })).toThrow(/latitude is −90 to 90/);
    expect(refused({ east_mas: 20_001 })).toThrow(/moves up to 20000/);
    expect(refused({ first_day: 367 })).toThrow(/a day of the year/);
    expect(refused({ error_mas: 0 })).toThrow(/an error is 0.005 to 60000/);
  });
});

describe("the surfer who throws dice's port (surfer)", () => {
  const c = cases.surfer;
  const page = surfer.NETWORKS.eleven;

  it("has the engine's webs and bounds", () => {
    expectEngineConstants([surfer], c.constants);
  });

  it("finds every web's shares and its rounds as the engine does", () => {
    for (const k of c.webs) {
      const links = surfer.web(k.links, k.farm);
      expect(links, "the farm").toEqual(k.whole);
      expect(differences(k.figures, surfer.figures(links, k.d)), `d = ${k.d}, ${k.farm} pages`).toEqual([]);
      expect(differences(k.rounds, surfer.rounds(links, k.d, k.rounds.length - 1))).toEqual([]);
    }
  });

  it("throws the engine's dice, click for click, whether in one go or in pieces", () => {
    for (const k of c.runs) {
      const links = surfer.web(k.links, k.farm);
      let walk = surfer.begin(links, k.seed);
      for (const [clicks, after] of k.stops) {
        walk = surfer.surf(links, k.d, walk, (clicks as number) - walk.clicks);
        expect(differences(after, walk), `${k.seed}: ${clicks} clicks`).toEqual([]);
      }
    }
  });

  it("puts links in and takes them out as the engine does", () => {
    for (const [from, to, after] of c.toggled) expect(surfer.toggle(page, Number(from), Number(to))).toEqual(after);
  });

  it("refuses what the engine refuses", () => {
    expect(() => surfer.toggle(page, 1, 1)).toThrow(/does not link to itself/);
    expect(() => surfer.toggle(page, 1, 11)).toThrow(/leads to a page of the web/);
    expect(() => surfer.toggle(page, 11, 1)).toThrow(/starts from a page of the web/);
    expect(() => surfer.shares([[]], 0.5)).toThrow(/2 to 32 pages/);
    expect(() => surfer.shares([[1, 1], []], 0.5)).toThrow(/to another once/);
    expect(() => surfer.shares(page, 1.1)).toThrow(/a probability, 0 to 1/);
    expect(() => surfer.web(page, 13)).toThrow(/0 to 12 pages/);
    expect(() => surfer.rounds(page, 0.5, 201)).toThrow(/0 to 200 rounds/);
    expect(() => surfer.begin(page, -1)).toThrow(/a seed/);
    expect(() => surfer.surf(page, 0.5, surfer.begin(surfer.NETWORKS.ring, 1), 1)).toThrow(/on the web it began on/);
  });
});

describe("chance in heredity's port (drift)", () => {
  const c = cases.drift;

  it("has Buri's counts and the engine's bounds", () => {
    // The page's seed comes with the defaults; Buri's last generation is the end of his counts.
    expectEngineConstants([drift], c.constants, ["EXHIBIT_SEED", "BURI_GENERATIONS"]);
    expect(drift.BURI_LOST).toHaveLength(c.constants.BURI_GENERATIONS + 1);
  });

  it("expects of every bottle what the engine expects", () => {
    for (const k of c.sets) {
      const p = k.population;
      expect(drift.startOf(p)).toBe(k.start);
      expect(differences(k.figures, drift.figures(p)), JSON.stringify(p)).toEqual([]);
      expect(differences(k.outlook, drift.outlook(p, 40)), JSON.stringify(p)).toEqual([]);
    }
  });

  it("draws the engine's copies, fly for fly, up to where all is decided", () => {
    for (const k of c.runs) {
      const p = k.population;
      let run = drift.begin(p, k.seed);
      for (const stop of k.stops) {
        run = drift.breed(p, run, stop.asked - (run.history.length - 1));
        const counts = run.history[run.history.length - 1];
        expect(run.history.length - 1, `${k.seed}`).toBe(stop.generation);
        expect(counts).toEqual(stop.counts);
        expect(differences(stop.tally, drift.tally(p, counts))).toEqual([]);
        expect([0, 106].map((bottle) => drift.flies(p, run, bottle))).toEqual(stop.flies);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page = { animals: 16, share: 0.5 };
    expect(() => drift.figures({ ...page, animals: 1 })).toThrow(/2 to 100 animals/);
    expect(() => drift.begin({ ...page, share: 1 }, 1)).toThrow(/between 0 and 1/);
    expect(() => drift.begin(page, -1)).toThrow(/a seed/);
    expect(() => drift.breed(page, drift.begin(page, 1), -1)).toThrow(/go forward/);
    expect(() => drift.flies(page, drift.begin(page, 1), 107)).toThrow(/one of the 107/);
    expect(() => drift.outlook(page, 2001)).toThrow(/0 to 2000/);
  });
});

describe("the shortest round trip's port (salesman)", () => {
  const c = cases.salesman;
  const boardOf = (k: { board: string; n: number; seed: number }) =>
    salesman.board(k.board as salesman.BoardName, k.n, k.seed);

  it("has the engine's towns, boards and bounds", () => {
    expectEngineConstants([salesman], c.constants);
  });

  it("sets every board's pins and lengths as the engine does", () => {
    for (const k of c.boards) expect(differences(k.is, boardOf(k)), k.board).toEqual([]);
  });

  it("goes on to the nearest pin, swaps legs and crosses itself as the engine does", () => {
    for (const k of c.rules) {
      const { km, points } = boardOf(k);
      const tour = salesman.nearest(km, k.start);
      expect(tour, k.board).toEqual(k.nearest);
      expect(salesman.untangle(km, tour)).toEqual(k.once);
      const after = salesman.untangled(km, tour);
      expect(after).toEqual(k.untangled);
      expect(differences(k.lengths, [salesman.length(km, tour), salesman.length(km, after)])).toEqual([]);
      expect(differences(k.crossings, salesman.crossings(points, tour))).toEqual([]);
      expect(differences(k.mean, salesman.meanLength(km))).toEqual([]);
      expect(differences(k.bound, salesman.lowerBound(km, salesman.length(km, after)))).toEqual([]);
    }
  });

  it("finds the engine's shortest trip, with as many additions", () => {
    for (const k of c.shortest) expect(differences(k.is, salesman.shortest(boardOf(k).km)), k.board).toEqual([]);
  });

  it("tries the trips in the engine's order, in one go or in pieces", () => {
    for (const k of c.searches) {
      const { km } = boardOf(k);
      let search = salesman.begin(km);
      for (const [tried, after] of k.stops) {
        search = salesman.goOn(km, search, (tried as number) - search.tried);
        expect(differences(after, search), `${k.board}: ${String(tried)} trips`).toEqual([]);
      }
    }
  });

  it("counts trips and additions as the engine does", () => {
    for (const [n, tours, steps] of c.counts) {
      expect(salesman.tours(n) / tours).toBeCloseTo(1, 12);
      expect(salesman.steps(n)).toBe(steps);
    }
  });

  it("refuses what the engine refuses", () => {
    const { km } = salesman.board("swiss", 10, 1);
    expect(() => salesman.board("moon" as salesman.BoardName, 10, 1)).toThrow(/no such board/);
    expect(() => salesman.board("swiss", 13, 1)).toThrow(/4 to 12 pins/);
    expect(() => salesman.board("random", 10, -1)).toThrow(/a seed/);
    expect(() => salesman.length(km, [0, 1, 1])).toThrow(/every pin once/);
    expect(() => salesman.nearest(km, 10)).toThrow(/starts at a pin/);
    expect(() => salesman.shortest(salesman.board("hundred", 10, 1).km)).toThrow(/at most 14 pins/);
    expect(() => salesman.goOn(km, salesman.begin(salesman.board("ring", 4, 1).km), 1)).toThrow(/on the board/);
  });
});

describe("seeing sharply's port (eye)", () => {
  const c = cases.eye;
  const page = c.eyes[0].eye as eye.Eye;

  it("has the engine's constants and the four eyes set side by side", () => {
    expectEngineConstants([eye], c.constants);
  });

  it("finds every eye's figures, its window and its lens as the engine does", () => {
    for (const k of c.eyes) {
      const one = k.eye as eye.Eye;
      const mine = eye.figures(one);
      expect(differences(k.figures, mine), JSON.stringify(one)).toEqual([]);
      expect(differences(k.window, eye.windowD(one)), JSON.stringify(one)).toEqual([]);
      expect(differences(k.lens, eye.lensShape(mine.used_d)), JSON.stringify(one)).toEqual([]);
      const half = eye.look(one, mine.used_d / 2);
      expect(differences(k.half, [half.book, half.mountain]), JSON.stringify(one)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<eye.Eye>) => () => eye.figures({ ...page, ...change });
    expect(refused({ extra_mm: 4.1 })).toThrow(/2 mm shorter to 4 mm longer/);
    expect(refused({ age: 81 })).toThrow(/10 to 80 years/);
    expect(refused({ glass_d: Number.NaN })).toThrow(/-12 to 12 dioptres/);
    expect(refused({ book_m: 0.05 })).toThrow(/0.07 to 2 m/);
    expect(refused({ pupil_mm: 9 })).toThrow(/1 to 8 mm wide/);
    expect(refused({ looks_at: "moon" as eye.Eye["looks_at"] })).toThrow(/at the book or at the mountain/);
    expect(() => eye.look(page, -1)).toThrow(/only adds dioptres/);
  });
});

describe("the sunflower's spirals' port (sunflower)", () => {
  const c = cases.sunflower;

  it("has the engine's angles, bounds and counts", () => {
    expectEngineConstants([sunflower], c.constants);
  });

  it("finds every head's spirals and its narrowest place as the engine does", () => {
    for (const k of c.heads) {
      const head = k.head as sunflower.Head;
      expect(differences(k.figures, sunflower.figures(head)), JSON.stringify(head)).toEqual([]);
      const apart = k.apart.map(([n, m]) => [n, m, sunflower.apart(n, m, head.angle_deg)]);
      expect(differences(k.apart, apart)).toEqual([]);
    }
  });

  it("lets a hundred elements find the angle as the engine's do", () => {
    // The engine closes in on a place to 10⁻⁷ rad.
    const turns = sunflower.settle(c.settled.length + 1);
    turns.forEach((turn, k) => expect(Math.abs(turn - c.settled[k])).toBeLessThan(1e-4));
  });

  it("refuses what the engine refuses", () => {
    const head = { angle_deg: 137.5, florets: 500 };
    expect(() => sunflower.figures({ ...head, angle_deg: 89 })).toThrow(/90 to 180 degrees/);
    expect(() => sunflower.figures({ ...head, florets: 9 })).toThrow(/10 to 1500 florets/);
    expect(() => sunflower.nearest({ ...head, florets: 20.5 })).toThrow(/10 to 1500 florets/);
    expect(() => sunflower.apart(5, 5, 137.5)).toThrow(/stands further in/);
    expect(() => sunflower.settle(1)).toThrow(/2 to 200 elements/);
  });
});

describe("the wave nobody notices at sea's port (tsunami)", () => {
  const c = cases.tsunami;

  it("has the engine's way and lines", () => {
    expectEngineConstants([tsunami], c.constants);
    const speeds = c.speeds.map(([h]) => [h, tsunami.speed(h), tsunami.green(4000, h)]);
    expect(differences(c.speeds, speeds)).toEqual([]);
    const shoalings = c.shoalings.map(([period, h]) => [period, h, tsunami.shoaling(period, 4000, h)]);
    expect(differences(c.shoalings, shoalings)).toEqual([]);
  });

  it("runs every wave over the sea floor as the engine does", () => {
    for (const k of c.runs) {
      const wave = k.wave as tsunami.Tsunami;
      const run = tsunami.crossing(wave);
      const every = (row: readonly number[]) => row.filter((_, i) => i % 25 === 0);
      // Behind the wave the water is still but for the rounding, some 1e-17 m on either side.
      const still = (row: readonly number[]) => row.map((level) => (Math.abs(level) < 1e-12 ? 0 : level));
      const levels = k.levels.map(([n, row]) => [n, still(row as number[])]);
      const seen = {
        wave,
        cells: run.x_km.length,
        steps: run.levels.length,
        step_s: run.step_s,
        ship: run.ship,
        brink: run.brink,
        x_km: every(run.x_km),
        levels: k.levels.map(([n]) => [n, still(every(run.levels[n as number]))]),
        figures: tsunami.figures(wave, run),
        depths: k.depths.map(([x]) => [x, tsunami.depthAt(wave, x)]),
      };
      expect(differences({ ...k, levels }, seen), JSON.stringify(wave)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<tsunami.Tsunami>) => () =>
      tsunami.crossing({ ...(c.runs[0].wave as tsunami.Tsunami), ...change });
    expect(refused({ sea_m: 900 })).toThrow(/1000 to 8000 m deep/);
    expect(refused({ coast_m: 4 })).toThrow(/5 to 1000 m deep/);
    expect(refused({ rise_km: -1 })).toThrow(/naught to 600 km/);
    expect(refused({ height_m: 0 })).toThrow(/0.01 to 5 m high/);
    expect(refused({ period_min: Number.NaN })).toThrow(/5 to 60 minutes/);
    expect(() => tsunami.speed(0)).toThrow(/above naught/);
  });
});

describe("the machine that learns from its mistakes' port (perceptron)", () => {
  const c = cases.perceptron;
  const boardOf = (k: { board: string; n: number; gap: number; seed: number }) =>
    perceptron.board(k.board as perceptron.BoardName, k.n, k.gap, k.seed);

  it("has the engine's boards, bounds and weights set by hand", () => {
    expectEngineConstants([perceptron], c.constants);
  });

  it("sets every board's dots and finds its margin and its limit as the engine does", () => {
    for (const k of c.boards) {
      const at = boardOf(k);
      expect(differences(k.is, at), k.board).toEqual([]);
      expect(
        differences([k.margin, k.reach, k.most], [perceptron.margin(at), perceptron.reach(at), perceptron.most(at)]),
      ).toEqual([]);
    }
  });

  it("makes the engine's mistakes, one by one, in any order", () => {
    for (const k of c.lessons) {
      const at = boardOf(k);
      const row = perceptron.order(at.dots.length, k.order);
      expect(row).toEqual(k.row);
      let lesson = perceptron.BEGIN;
      for (const stop of k.stops) {
        lesson = perceptron.goOn(at, row, lesson, stop.looks, stop.to_mistake);
        expect(lesson, `${k.board}, ${stop.looks} more`).toEqual(stop.is);
        expect(perceptron.done(at, lesson)).toBe(stop.done);
        expect(perceptron.rightOn(at, lesson.weights, at.dots)).toBe(stop.right);
      }
      expect(differences(k.shown, perceptron.shown(at, lesson.weights, 0.2))).toEqual([]);
      expect(differences(k.lengths, perceptron.lengths(at, row, 30))).toEqual([]);
    }
  });

  it("learns the colourings of its own dots that the engine learns", () => {
    for (const [kinds, margin, mistakes] of c.colourings as [number[], number, number][]) {
      const at = perceptron.own(perceptron.OWN.map(([x, y], k): perceptron.Dot => [x, y, kinds[k]]));
      expect(differences(margin, perceptron.margin(at))).toEqual([]);
      if (margin) expect(perceptron.goOn(at, [0, 1, 2, 3, 4, 5], perceptron.BEGIN, 10_000).mistakes).toBe(mistakes);
    }
  });

  it("throws the engine's untaught dots, and does as well on them", () => {
    const unseen = perceptron.fresh(0.1, 5);
    expect(unseen).toHaveLength(perceptron.FRESH);
    expect(unseen.slice(0, 5)).toEqual(c.fresh);
    expect(differences(c.curve, perceptron.curve(0.1))).toEqual([]);
  });

  it("keeps what was learnt when a dot joins, and has two layers by hand", () => {
    const after = perceptron.joined(c.lessons[0].stops[0].is as unknown as perceptron.Lesson);
    expect(after).toEqual(c.joined);
    for (const [x, y, says] of c.layered as [number, number, number[]][])
      expect(perceptron.layered(x, y)).toEqual(says);
  });

  it("teaches nothing on an empty board", () => {
    const empty = perceptron.own([]);
    expect(perceptron.goOn(empty, [], perceptron.BEGIN, 5)).toEqual(perceptron.BEGIN);
    expect(perceptron.done(empty, perceptron.BEGIN)).toBe(false);
    expect(perceptron.most(empty)).toBeNull();
  });

  it("refuses what the engine refuses", () => {
    const at = perceptron.board("corners", 20, 0.1, 5);
    expect(() => perceptron.board("moon" as perceptron.BoardName, 20, 0.1, 5)).toThrow(/no such board/);
    expect(() => perceptron.board("rule", 101, 0.1, 5)).toThrow(/2 to 100 dots/);
    expect(() => perceptron.board("rule", 20, 0.5, 5)).toThrow(/0.05 to 0.4/);
    expect(() => perceptron.board("rule", 20, 0.1, -1)).toThrow(/a seed/);
    expect(() => perceptron.own([[31, 0, 1]])).toThrow(/lies on the board/);
    expect(() => perceptron.own(Array.from({ length: 41 }, (): perceptron.Dot => [0, 0, 1]))).toThrow(/at most 40/);
    expect(() => perceptron.goOn(at, [0, 1, 1, 2], perceptron.BEGIN, 1)).toThrow(/every dot/);
    expect(() => perceptron.shown(at, [0, 0, 0], 0)).toThrow(/a step/);
  });
});

describe("the flowing glacier's port (glacier)", () => {
  const c = cases.glacier;

  it("has the engine's constants, its ice and its curves", () => {
    expectEngineConstants([glacier], c.constants);
    expect(
      differences(
        c.soft,
        c.soft.map(([t]) => [t, glacier.rateFactor(t)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.shapes,
        c.shapes.map(([n, x]) => [n, x, glacier.shape(n, x)]),
      ),
    ).toEqual([]);
  });

  it("moves every glacier as the engine does", () => {
    for (const k of c.sets) {
      const g = k.glacier;
      const seen = {
        glacier: g,
        figures: glacier.figures(g),
        speeds: k.speeds.map(([x]) => [x, glacier.speedMA(g, x * g.thickness_m)]),
        film: glacier.filmYears(g, 50),
      };
      expect(differences(k, seen), JSON.stringify(g)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.sets[0].glacier;
    const refused = (change: Partial<glacier.Glacier>) => () => glacier.figures({ ...start, ...change });
    expect(refused({ thickness_m: 19 })).toThrow(/20 to 1000 m thick/);
    expect(refused({ slope_deg: 0 })).toThrow(/0.5 to 15 degrees/);
    expect(refused({ temperature_c: 1 })).toThrow(/-30 to 0/);
    expect(refused({ slide_share: 1 })).toThrow(/nine tenths/);
    expect(() => glacier.speedMA(start, 801)).toThrow(/in the ice/);
    expect(() => glacier.filmYears(start, 0)).toThrow(/some years/);
    expect(() => glacier.rateFactor(Number.NaN)).toThrow(/-30 to 0/);
    expect(() => glacier.shape(3, 2)).toThrow(/0 to 1/);
  });
});

describe("the carbon clock's port (carbon)", () => {
  const c = cases.carbon;

  it("has the engine's constants, its two ways to count and its piece of the curve", () => {
    expectEngineConstants([carbon, carbonCurve], c.constants);
    expect(differences(c.methods, carbon.METHODS)).toEqual([]);
    expect(differences(c.atoms, carbon.atomsIn(0.002, carbon.shareAt(4550)))).toEqual([]);
    expect(carbon.yearBc(5310)).toBe(c.year_bc);
  });

  it.each([...c.runs, c.last_seed].map((k) => [`${k.sample.age} ${k.method} ${k.seed}`, k] as const))(
    "counts as the engine does: %s",
    (_name, k) => {
      const method = carbon.METHODS[k.method as carbon.MethodName];
      const run = carbon.run(k.sample, method, k.seed);
      const steps = k.dated.map(([step]) => step as number);
      const twentieth = (all: number[]) => all.filter((_, i) => i % 20 === 0);
      const seen = {
        ...k,
        share: carbon.shareIn(k.sample),
        oldest: steps.map((step) => carbon.oldest(k.sample, method, step)),
        counts: twentieth(run.counts),
        blanks: twentieth(run.blanks),
        dated: steps.map((s) => [s, carbon.measure(k.sample, method, run.counts[s], run.blanks[s], s)]),
      };
      expect(differences(k, seen)).toEqual([]);
    },
  );

  it("finds the calendar years the engine finds", () => {
    const seen = c.calendars.map(({ age, error }) => ({ age, error, found: carbon.calibrate(age, error) }));
    expect(differences(c.calendars, seen)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const { sample } = c.runs[0];
    const { decays } = carbon.METHODS;
    expect(() => carbon.shareIn({ ...sample, age: 60_001 })).toThrow(/60000 years/);
    expect(() => carbon.shareIn({ ...sample, grams: 0 })).toThrow(/10 g/);
    expect(() => carbon.shareIn({ ...sample, fresh_percent: 51 })).toThrow(/50 %/);
    expect(() => carbon.run(sample, decays, -1)).toThrow(/seed/);
    expect(() => carbon.oldest(sample, decays, 241)).toThrow(/240 whole steps/);
    expect(() => carbon.ageOf(0)).toThrow(/above 0/);
    expect(() => carbon.shareAt(-1)).toThrow(/0 or more/);
    expect(() => carbon.calibrate(4550, -1)).toThrow(/0 or more/);
  });
});

describe("the floating mountain's port (iceberg)", () => {
  const c = cases.iceberg;

  it("has the engine's constants, the Alps' time and the way to rest", () => {
    expectEngineConstants([iceberg], c.constants);
    const alps = iceberg.relaxYears(iceberg.ALPS_VISCOSITY, iceberg.ALPS_WIDTH_KM, 3300);
    expect(differences(c.alps_years, alps)).toEqual([]);
    const ways = c.ways.map(([a, b, x]) => [a, b, x, iceberg.onTheWay(a, b, x)]);
    expect(differences(c.ways, ways)).toEqual([]);
  });

  it("floats every block and lifts every land as the engine does", () => {
    for (const k of c.blocks) {
      const seen = {
        block: k.block,
        figures: iceberg.blockFigures(k.block),
        slices: k.slices.map(([e]) => [e, iceberg.liftM(k.block, e), iceberg.topLowerM(k.block, e)]),
      };
      expect(differences(k, seen), JSON.stringify(k.block)).toEqual([]);
    }
    for (const k of c.sheets) {
      const years = k.years.map(([y]) => [y, iceberg.sheetFigures(k.sheet, y as number)]);
      expect(differences(k.years, years), JSON.stringify(k.sheet)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const { block } = c.blocks[0];
    const { sheet } = c.sheets[0];
    expect(() => iceberg.rootM({ ...block, height_m: -1 })).toThrow(/0 to 10000 m high/);
    expect(() => iceberg.rootM({ ...block, density: 1000 })).toThrow(/50 more/);
    expect(() => iceberg.liftM(block, Number.NaN)).toThrow(/at most 100000/);
    expect(() => iceberg.sheetFigures({ ...sheet, ice_m: 5001 }, 0)).toThrow(/0 to 5000 m thick/);
    expect(() => iceberg.sheetFigures({ ...sheet, viscosity: 1e18 }, 0)).toThrow(/1e19 to 1e22/);
    expect(() => iceberg.sheetFigures({ ...sheet, width_km: 99 }, 0)).toThrow(/100 to 5000 km wide/);
    expect(() => iceberg.sheetFigures(sheet, -1)).toThrow(/0 or more/);
  });
});

describe("how blood loads and unloads oxygen's port (oxygen)", () => {
  const c = cases.oxygen;

  it("has the engine's constants", () => {
    expectEngineConstants([oxygen], c.constants);
  });

  it("finds every blood's figures and curve, and the standard curve, as the engine does", () => {
    for (const k of c.bloods) {
      const blood = k.blood as oxygen.Blood;
      expect(differences(k.figures, oxygen.figures(blood)), JSON.stringify(blood)).toEqual([]);
      const p50 = oxygen.shiftedP50(blood);
      expect(differences(k.p50, p50), JSON.stringify(blood)).toEqual([]);
      const curve = k.curve.map(([p]) => [p, oxygen.saturation(p, p50, blood.hill)]);
      expect(differences(k.curve, curve), JSON.stringify(blood)).toEqual([]);
    }
    const standard = c.standard.map(([p]) => [p, oxygen.severinghaus(p)]);
    expect(differences(c.standard, standard)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.bloods[0].blood as oxygen.Blood;
    const refused = (change: Partial<oxygen.Blood>) => () => oxygen.figures({ ...page, ...change });
    expect(refused({ height_m: 9001 })).toThrow(/the height is 0 to 9000/);
    expect(refused({ breathing: 0.5 })).toThrow(/breathes 1 to 8 times/);
    expect(refused({ tissue_mmhg: 0 })).toThrow(/pressure is 0\.5 to 150/);
    expect(refused({ tissue_ph: 7.5 })).toThrow(/pH is 6\.8 to 7\.4/);
    expect(refused({ p50_mmhg: Number.NaN })).toThrow(/half full at 1 to 100/);
    expect(refused({ hill: 0.9 })).toThrow(/Hill's coefficient is 1 to 4/);
    expect(refused({ bohr: -1 })).toThrow(/shift by acid is 0 to 3/);
    expect(() => oxygen.saturation(-1, 26.6, 2.7)).toThrow(/0 to 1000 mmHg/);
  });
});

describe("reckoning with switches' port (adder)", () => {
  const c = cases.adder;
  const builds = ["five", "nand"] as const;

  it("has the engine's constants and gates", () => {
    expectEngineConstants([adder], c.constants);
    expect(differences(c.builds, adder.BUILDS)).toEqual([]);
  });

  it("reads all 512 settings of the switches as the engine does", () => {
    for (const [a, b, one, figures] of c.figures) {
      const s = { a: a as number, b: b as number, one: one as number };
      expect(differences(figures, adder.figures(s)), JSON.stringify(s)).toEqual([]);
    }
  });

  it("runs from one setting to the next in the engine's steps, with either build", () => {
    for (const [name, before, after, states] of c.runs) {
      const build = builds.find((b) => b === name)!;
      const [a, b, one] = after as number[];
      const [a0, b0, one0] = before as number[];
      let state: adder.State = adder.settled(build, adder.digits(a0), adder.digits(b0), one0);
      for (const then of states as number[][][]) {
        state = adder.step(build, state, adder.digits(a), adder.digits(b), one);
        expect(state).toEqual(then);
      }
      const rest = adder.step(build, state, adder.digits(a), adder.digits(b), one);
      expect(adder.sameState(rest, state)).toBe(true);
      expect(adder.settled(build, adder.digits(a), adder.digits(b), one)).toEqual(state);
    }
  });

  it("draws, adds and averages the wider rows as the engine does", () => {
    const wide = c.wide.map(([width, seed]) => [width, seed, adder.wide(width as number, seed as number)]);
    expect(differences(c.wide, wide)).toEqual([]);
    expect(
      differences(
        c.mean,
        c.mean.map(([width]) => [width, adder.meanLongest(width)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => adder.figures({ a: 16, b: 0, one: 0 })).toThrow(/first number: a whole number from 0 to 15/);
    expect(() => adder.figures({ a: 0, b: -1, one: 0 })).toThrow(/second number/);
    expect(() => adder.figures({ a: 0, b: 0, one: 2 })).toThrow(/ninth switch/);
    expect(() => adder.wide(65, 0)).toThrow(/the places: a whole number from 1 to 64/);
    expect(() => adder.wide(8, -1)).toThrow(/a seed/);
    expect(() => adder.digits(16)).toThrow(/the number/);
  });
});

describe("why one always waits' port (queue)", () => {
  const c = cases.queue;

  it("has the engine's constants", () => {
    expectEngineConstants([queue], c.constants);
  });

  it("has the engine's long run, its day customer by customer and its mean day", () => {
    for (const at of c.shops) {
      const shop = at.shop as queue.Shop;
      const customers = queue.day(shop, at.seed);
      const steps = queue.steps(customers);
      const shown = {
        shop,
        seed: at.seed,
        figures: queue.figures(shop),
        customers: [...customers.slice(0, 6), ...customers.slice(-3)],
        steps: [steps.length, ...steps.slice(-2)],
        so_far: at.so_far.map(([minute]) => [minute, queue.soFar(customers, minute as number)]),
        course: shop.chance ? queue.course(shop).filter((_, k) => k % 12 === 0) : null,
      };
      expect(differences(at, shown)).toEqual([]);
    }
    expect(() => queue.course({ arrivals_h: 54, tills: 1, lines: "one", chance: false })).toThrow(
      /every day is the same/,
    );
  });

  it("has the engine's people at one till, by chance and with every service alike", () => {
    const means = c.means.map(([busy]) => [busy, queue.chancePeople(busy), queue.evenPeople(busy)]);
    expect(differences(c.means, means)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const shop: queue.Shop = { arrivals_h: 54, tills: 1, lines: "one", chance: true };
    for (const tills of [0, 5, 1.5]) expect(() => queue.figures({ ...shop, tills })).toThrow(/the tills are 1 to 4/);
    for (const arrivals_h of [5, 67, Number.NaN])
      expect(() => queue.day({ ...shop, arrivals_h }, 1)).toThrow(/the customers are 6 to 66/);
    expect(() => queue.course({ ...shop, lines: "none" as queue.Lines })).toThrow(/the lines are/);
    expect(() => queue.soFar([], 601)).toThrow(/the day runs from naught to 600/);
    expect(() => queue.chancePeople(1)).toThrow(/busy less than all its time/);
  });
});

describe("the port of the water that gets up the tree (tree)", () => {
  const c = cases.tree;

  it("has the engine's constants and Koch's readings", () => {
    expectEngineConstants([tree], c.constants);
    expect(tree.MEASURED).toEqual(c.measured);
    expect(tree.suctionM()).toBeCloseTo(c.suction_m, 12);
  });

  it("pulls at every tree as the engine does", () => {
    for (const { tree: from, figures, pulls } of c.trees) {
      expect(differences(figures, tree.figures(from))).toEqual([]);
      const here = pulls.map(([share]) => [share, tree.pullBar(from, share * from.height_m)]);
      expect(differences(pulls, here)).toEqual([]);
      expect(tree.topBar(from)).toBe(tree.pullBar(from, from.height_m));
    }
  });

  it("sends a drop up as the engine does", () => {
    const here = c.climbed.map(([share]) => [share, tree.climbed(share)]);
    expect(differences(c.climbed, here)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const at = c.trees[0].tree;
    for (const height_m of [0.5, 201, NaN]) expect(() => tree.figures({ ...at, height_m })).toThrow(/1 to 200 m/);
    for (const evaporation of [-0.1, 3.1]) expect(() => tree.figures({ ...at, evaporation })).toThrow(/three times/);
    for (const soil_bar of [-1, 21]) expect(() => tree.figures({ ...at, soil_bar })).toThrow(/0 to 20 bar/);
    for (const tip_um of [2.9, 31]) expect(() => tree.figures({ ...at, tip_um })).toThrow(/3 to 30/);
    for (const pore_nm of [0.9, 501]) expect(() => tree.figures({ ...at, pore_nm })).toThrow(/1 to 500/);
    for (const height of [-1, 111]) expect(() => tree.pullBar(at, height)).toThrow(/root to the top/);
    for (const share of [-0.1, 1.1]) expect(() => tree.climbed(share)).toThrow(/naught and one/);
  });
});

describe("the port of seeing with the ears (bat)", () => {
  const c = cases.bat;

  it("has the engine's constants", () => {
    expectEngineConstants([bat], c.constants);
  });

  it("hears the engine's echoes and calls when the engine calls", () => {
    for (const { hunt, figures, chase } of c.hunts) {
      expect(differences(figures, bat.figures(hunt))).toEqual([]);
      expect(differences(chase, bat.chase(hunt))).toEqual([]);
    }
    for (const { distance_m, speed_ms, heard, pause_s } of c.pauses) {
      expect(bat.pauseS(distance_m, speed_ms, heard)).toBeCloseTo(pause_s, 12);
    }
  });

  it("carries each pitch as far as the engine does", () => {
    for (const { prey_mm, level_db, course } of c.courses) {
      expect(differences(course, bat.pitchCourse(prey_mm, level_db))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const at = c.hunts[0].hunt;
    for (const distance_m of [0.05, 6.1, NaN]) expect(() => bat.figures({ ...at, distance_m })).toThrow(/0.1 to 6 m/);
    for (const speed_ms of [0, 11]) expect(() => bat.chase({ ...at, speed_ms })).toThrow(/1 to 10 m/);
    for (const pitch_khz of [9, 121]) expect(() => bat.figures({ ...at, pitch_khz })).toThrow(/10 to 120 kHz/);
    expect(() => bat.pitchCourse(50, 120)).toThrow(/2 to 40 mm/);
    expect(() => bat.pitchCourse(10, 90)).toThrow(/100 to 140 dB/);
  });
});

describe("the port of the dance that shows the way (waggle)", () => {
  const c = cases.waggle;

  it("has the engine's constants", () => {
    expectEngineConstants([waggle], c.constants);
  });

  it("dances the engine's dance and finds the engine's misses", () => {
    for (const { flowers, figures, misses } of c.dances) {
      expect(differences(figures, waggle.figures(flowers))).toEqual([]);
      for (const { distance_m, bearing_deg, miss } of misses) {
        expect(differences(miss, waggle.miss(flowers, distance_m, bearing_deg))).toEqual([]);
      }
    }
  });

  it("turns the dance through the day as the engine does", () => {
    for (const { day, course } of c.courses) expect(differences(course, waggle.course(day))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const at = c.dances[0].flowers;
    for (const distance_m of [99, 4501, NaN])
      expect(() => waggle.figures({ ...at, distance_m })).toThrow(/100 to 4500 m/);
    for (const bearing_deg of [-1, 361]) expect(() => waggle.figures({ ...at, bearing_deg })).toThrow(/0 to 360/);
    for (const day of [59, 305, 100.5])
      expect(() => waggle.figures({ ...at, day })).toThrow(/whole one from 60 to 304/);
    for (const clock_h of [4.9, 22.1]) expect(() => waggle.figures({ ...at, clock_h })).toThrow(/5 to 22 h/);
    expect(() => waggle.miss(at, 50, 0)).toThrow(/100 to 4500 m/);
    expect(() => waggle.course(1)).toThrow(/whole one from 60 to 304/);
  });
});

describe("the flock without a leader's port (flock)", () => {
  const c = cases.flock;

  it("has the engine's constants and its table of long runs", () => {
    expectEngineConstants([flock], c.constants);
  });

  it("flies the engine's flock, to the last digit", () => {
    for (const { flock: settings, seed, aligned, birds, watched, orders } of c.flights) {
      const at = settings as flock.Flock;
      let now = flock.start(seed, aligned);
      for (const [steps, order] of orders) {
        while (now.steps < steps) now = flock.step(at, now, seed);
        expect(flock.order(now)).toBe(order);
      }
      const shown = Array.from({ length: 20 }, (_, k) => 20 * k).map((k) =>
        [now.x, now.y, now.east, now.north].map((part) => part[k]),
      );
      expect(shown).toEqual(birds);
      expect([0, 199, 399].map((bird) => flock.watched(at, now, bird))).toEqual(watched);
    }
    const scared = flock.startled(flock.start(2008), 2009);
    expect([...flock.meanHeading(scared), scared.x[7]]).toEqual(c.startled);
  });

  it("has the engine's long run where it flies a whole one", () => {
    const at: flock.Flock = { error_deg: 40, spacing: 2, sight: "distance" };
    let birds = flock.start(2008, true);
    let total = 0;
    for (let steps = 1; steps <= 8400; steps++) {
      birds = flock.step(at, birds, 2008);
      if (steps > 400) total += flock.order(birds);
    }
    expect(total / 8000).toBeCloseTo(flock.longRun(at), 4);
  }, 30_000);

  it("has the engine's ceiling and floor of the order, and its birds within sight", () => {
    expect(
      differences(
        c.ceilings,
        c.ceilings.map(([a]) => [a, flock.ceiling(a)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.seen,
        c.seen.map(([spacing]) => [spacing, flock.seenWithin(spacing)]),
      ),
    ).toEqual([]);
    expect(flock.chanceOrder()).toBeCloseTo(c.chance_order, 14);
  });

  it("refuses what the engine refuses", () => {
    const at: flock.Flock = { error_deg: 20, spacing: 1, sight: "seven" };
    const birds = flock.start(1);
    for (const error_deg of [-1, 181, Number.NaN])
      expect(() => flock.step({ ...at, error_deg }, birds, 1)).toThrow(/the error is naught to 180/);
    for (const spacing of [0.4, 2.1])
      expect(() => flock.step({ ...at, spacing }, birds, 1)).toThrow(/the spacing is 0.5 to 2/);
    expect(() => flock.step({ ...at, sight: "six" as flock.Sight }, birds, 1)).toThrow(/its seven nearest/);
    expect(() => flock.longRun({ ...at, error_deg: 25 })).toThrow(/steps of 10 degrees/);
  });
});

describe("eight queens at peace' port (queens)", () => {
  const c = cases.queens;

  it("has the engine's constants", () => {
    expectEngineConstants([queens], c.constants);
  });

  it.each(c.sides.map((s) => [s.n, s] as const))("counts and searches %i rows as the engine", (n, s) => {
    expect(queens.placements(n)).toEqual(s.placements);
    expect(queens.levels(n)).toEqual(s.levels);
    const solved = queens.solutions(n);
    expect([solved.length, solved.slice(0, 3), solved.slice(-2)]).toEqual(s.solutions);
    const forms = queens.forms(n);
    expect([forms.length, forms.slice(0, 12)]).toEqual(s.forms);
    const first = queens.nextSolution(queens.newSearch(n));
    expect(first).toEqual(s.first);
    expect(queens.nextSolution(first)).toEqual(s.second);
    expect(queens.toTheEnd(queens.newSearch(n))).toEqual(s.end);
  });

  it("goes the engine's way step by step", () => {
    let search = queens.newSearch(8);
    for (const at of c.walk) {
      expect(search).toEqual(at);
      search = queens.step(search);
    }
  });

  it("finds the engine's clashes, free squares and completions", () => {
    for (const b of c.boards)
      expect({
        n: b.n,
        squares: b.squares,
        clashes: queens.clashes(b.n, b.squares),
        free: queens.free(b.n, b.squares),
        completions: queens.completions(b.n, b.squares),
      }).toEqual(b);
  });

  it("refuses what the engine refuses", () => {
    for (const n of [1, 11, 4.5]) expect(() => queens.newSearch(n)).toThrow(/the board has 2 to 10 rows/);
    expect(() => queens.clashes(8, [64])).toThrow(/a queen stands on the board/);
    expect(() => queens.free(8, [3, 3])).toThrow(/a square holds one queen/);
  });
});

describe("a picture made of waves' port (pixels)", () => {
  const c = cases.pixels;
  /** Each line of a picture as one whole number, as the engine's cases tell it. */
  const lines = (samples: ArrayLike<number>, width: number) =>
    Array.from({ length: samples.length / width }, (_, y) =>
      Array.from({ length: width }, (_, x) => (x + 1) * samples[y * width + x]).reduce((a, b) => a + b, 0),
    );
  const held = (result: pixels.Result, told: (typeof c.saved)[number] | (typeof c.waves)[number]) => {
    const { width } = pixels.picture(told.picture as pixels.PictureName);
    expect(lines(result.samples, width)).toEqual(told.lines);
    expect(differences(told.last, [...result.kept[result.kept.length - 1]])).toEqual([]);
    expect([result.share, result.bits, result.error]).toEqual([told.share, told.bits, told.error]);
  };

  it("has the engine's constants", () => {
    expectEngineConstants([pixels], c.constants);
  });

  it.each(Object.entries(c.pictures))("draws the engine's picture, point by point: %s", (name, told) => {
    const drawn = pixels.picture(name as pixels.PictureName);
    expect([drawn.width, drawn.height, drawn.previous]).toEqual([told.width, told.height, told.previous]);
    expect(lines(drawn.samples, drawn.width)).toEqual(told.lines);
    expect(differences(told.first, [...pixels.strengthsOf(name as pixels.PictureName)[0]])).toEqual([]);
  });

  it("scales the steps as the engine", () => {
    for (const [quality, steps] of Object.entries(c.steps)) expect(pixels.stepsAt(Number(quality))).toEqual(steps);
  });

  it.each(c.saved.map((s) => [s.picture, s.quality, s] as const))("rounds and counts bits: %s at %i", (name, q, s) =>
    held(pixels.saved(name as pixels.PictureName, q), s),
  );

  it.each(c.waves.map((w) => [w.picture, w.waves, w] as const))("adds the first waves: %s, %i", (name, n, w) =>
    held(pixels.firstWaves(name as pixels.PictureName, n), w),
  );

  it("refuses what the engine refuses", () => {
    for (const q of [0, 101, 50.5]) expect(() => pixels.stepsAt(q)).toThrow(/quality goes from 1 to 100/);
    for (const n of [0, 65, 1.5]) expect(() => pixels.firstWaves("edge", n)).toThrow(/1 to 64 waves/);
  });
});

describe("the text nobody wrote's port (babble)", () => {
  const c = cases.babble;
  const name = (text: string) => text as babble.TextName;

  it("has the engine's constants and, sign for sign, its texts", () => {
    expectEngineConstants([babble], c.constants);
    expect(
      Object.fromEntries(
        Object.entries(babble.TEXTS).map(([key, text]) => [key, createHash("sha256").update(text).digest("hex")]),
      ),
    ).toEqual(c.texts);
  });

  it.each(c.runs.map((run) => [`${run.text} ${run.order} ${run.seed} ${run.letters}`, run] as const))(
    "counts, writes and judges as the engine: %s",
    (_, run) => {
      const table = babble.followers(name(run.text), run.order);
      const written = babble.babble(name(run.text), run.order, run.seed, table, run.letters);
      expect(written).toBe(run.written);
      expect([...table.get(run.before)!]).toEqual(run.next);
      expect(differences(run.spread, babble.spread(table))).toEqual([]);
      expect(babble.knownShare(name(run.text), written)).toBe(run.known_share);
      expect(babble.copied(name(run.text), written)).toEqual(run.copied);
    },
  );

  it("refuses what the engine refuses", () => {
    expect(() => babble.followers(name("french"), 1)).toThrow(/the texts are/);
    for (const order of [-1, 10, 1.5]) expect(() => babble.followers("abra", order)).toThrow(/the order is/);
    const table = babble.followers("abra", 1);
    for (const seed of [-1, 2 ** 32, 0.5]) expect(() => babble.babble("abra", 1, seed, table)).toThrow(/the seed is/);
  });
});

describe("the last digit keeps watch's port (barcode)", () => {
  const c = cases.barcode;
  const digitsOf = (number: string) => [...number].map(Number);

  it("has the engine's constants", () => {
    expectEngineConstants([barcode], c.constants);
  });

  it.each(c.numbers.map((n) => [n.number, n] as const))("adds up, mends and draws as the engine: %s", (number, n) => {
    const digits = digitsOf(number);
    expect(barcode.products(digits)).toEqual(n.products);
    expect(barcode.passes(digits)).toBe(n.passes);
    expect(barcode.checkDigit(digits.slice(0, -1))).toBe(n.check_digit);
    expect(barcode.mends(digits)).toEqual(n.mends);
    expect(n.swapped.map((_, place) => barcode.swapped(digits, place))).toEqual(n.swapped);
    expect(barcode.bars(digits)).toBe(n.bars);
  });

  it("finds a digit's bars where the engine does", () => {
    expect(c.modules.map((_, k) => barcode.moduleOf(k + 1))).toEqual(c.modules);
  });

  it.each(Object.entries(c.rules))("notices and misses what the engine does: %s", (name, rule) => {
    const pairs = Array.from({ length: 100 }, (_, k) => String(k).padStart(2, "0"));
    const missed = pairs.filter((p) => barcode.swapPasses(name as barcode.RuleName, Number(p[0]), Number(p[1])));
    expect(missed).toEqual(rule.missed);
    expect(differences(rule.shares, barcode.shares(name as barcode.RuleName))).toEqual([]);
  });

  it("weighs whole numbers and divides bank accounts as the engine", () => {
    for (const [rule, number, total] of c.weighed)
      expect(barcode.weighed(rule as Exclude<barcode.RuleName, "iban">, number as string)).toBe(total);
    for (const [iban, rest] of c.ibans) expect(barcode.ibanRemainder(iban as string)).toBe(rest);
  });

  it("refuses what the engine refuses", () => {
    const pen = barcode.NUMBERS.pen;
    for (const digits of [pen.slice(1), [...pen.slice(1), 10], [...pen.slice(1), 0.5]])
      expect(() => barcode.bars(digits)).toThrow(/has 13 digits/);
    expect(() => barcode.checkDigit(pen)).toThrow(/has 12 digits/);
    for (const place of [-1, 12]) expect(() => barcode.swapped(pen, place)).toThrow(/no right neighbour/);
    for (const place of [0, 13]) expect(() => barcode.moduleOf(place)).toThrow(/digits 1 to 12/);
    for (const number of ["", "12345678901"])
      expect(() => barcode.weighed("isbn", number)).toThrow(/too long or empty/);
    for (const iban of ["CH93", "CH93-0076"]) expect(() => barcode.ibanRemainder(iban)).toThrow(/letters and digits/);
  });
});

describe("seven bridges, one walk's port (bridges)", () => {
  const c = cases.bridges;

  it("has the engine's constants, the sites and the nets among them", () => {
    expectEngineConstants([bridges], c.constants);
  });

  it.each(c.nets.map((n) => [`${n.name}: ${n.built ?? "as opened"}`, n] as const))(
    "counts, judges and walks as the engine: %s",
    (_, n) => {
      const net = bridges.netOf(n.name as bridges.NetName, n.built ?? undefined);
      expect(net.bridges).toEqual(n.bridges);
      expect(bridges.counts(net)).toEqual(n.counts);
      expect(bridges.odd(net)).toEqual(n.odd);
      expect(bridges.pieces(net)).toBe(n.pieces);
      expect(bridges.starts(net)).toEqual(n.starts);
      expect(bridges.ways(net)).toEqual(n.ways);
      if (n.attempts) expect(bridges.attempts(net)).toEqual(n.attempts);
      expect(n.starts.map((start) => bridges.route(net, start))).toEqual(n.routes);
      if (n.twice) expect([bridges.twice(net), bridges.twice(net, true)]).toEqual(n.twice);
      else expect(() => bridges.twice(net)).toThrow(/do not hang together/);
      if (n.shortest) expect(bridges.shortest(net)).toEqual(n.shortest);
    },
  );

  it("refuses what the engine refuses", () => {
    expect(() => bridges.netOf("ring" as bridges.NetName)).toThrow(/the nets are old, today/);
    for (const built of [[10], [-1], [3, 3]]) expect(() => bridges.netOf("old", built)).toThrow(/a site of its own/);
    expect(() =>
      bridges.netOf(
        "own",
        Array.from({ length: 17 }, (_, k) => k),
      ),
    ).toThrow(/at most 16 bridges/);
    expect(() => bridges.route(bridges.netOf("old"), 0)).toThrow(/no walk over every bridge begins here/);
  });
});

describe("a million in twenty questions' port (halving)", () => {
  const c = cases.halving;

  it("has the engine's constants", () => {
    expectEngineConstants([halving], c.constants);
  });

  it.each(c.searches.map((s) => [s.numbers, s.share, s] as const))(
    "searches %i numbers cut at %i %% as the engine",
    (numbers, share, s) => {
      let span: halving.Span = { low: 1, high: numbers };
      const way: (number | boolean)[][] = [];
      while (halving.sizeOf(span) > 1) {
        const cut = halving.middle(span, share);
        const greater = s.number === null ? halving.dodged(span, cut) : s.number > cut;
        span = halving.answered(span, cut, greater);
        way.push([cut, greater, span.low, span.high]);
      }
      expect(way).toEqual(s.way);
      expect(halving.least(numbers)).toBe(s.least);
      expect(halving.effort(numbers, share)).toEqual(s.effort);
      expect(halving.oneByOne(numbers)).toBe(s.one_by_one);
      expect(halving.withALie(numbers)).toBe(s.with_a_lie);
    },
  );

  it("counts the questions against one lie as the engine, for odd and even numbers", () => {
    expect(c.lies.map((_, k) => halving.withALie(k + 2))).toEqual(c.lies);
  });

  it("refuses what the engine refuses", () => {
    for (const numbers of [1, 1e10 + 1, 4.5]) {
      expect(() => halving.effort(numbers)).toThrow(/the numbers are 2 to 10000000000/);
      expect(() => halving.oneByOne(numbers)).toThrow(/the numbers are/);
      expect(() => halving.withALie(numbers)).toThrow(/the numbers are/);
    }
    for (const share of [4, 51]) expect(() => halving.effort(16, share)).toThrow(/gets 5 to 50 per cent/);
    expect(() => halving.middle({ low: 7, high: 7 })).toThrow(/one number is left/);
    for (const cut of [0, 10])
      expect(() => halving.answered({ low: 1, high: 10 }, cut, true)).toThrow(/cut what is left in two/);
  });
});

describe("the jam out of nothing's port (jam)", () => {
  const c = cases.jam;

  it("has the engine's constants", () => {
    expectEngineConstants([jam], c.constants);
  });

  it("has the engine's cars second by second, and its means", () => {
    for (const { road, seed, brakes, ...at } of c.roads) {
      const run = [jam.start(road)];
      for (let k = 0; k < 150; k++) run.push(jam.step(road, run[k], seed, k === 0 ? brakes : null));
      const shown = [0, 1, 2, 40, 150].map((k) => run[k]);
      expect(differences(at.run, shown)).toEqual([]);
      expect(differences(at.long_run, jam.longRun(road, 300))).toEqual([]);
    }
    expect(differences(c.page_run, jam.longRun(c.roads[0].road))).toEqual([]);
  });

  it("has the engine's flow over the cars, its calm road and its jam's way back", () => {
    const curve = jam.flowCurve(0.3, 5).filter((_, k) => k % 6 === 0);
    expect(differences(c.curve, curve)).toEqual([]);
    const calm = c.calm.map(([cars, top]) => [cars, top, jam.calmCars(top), jam.calmSpeedKmh(cars, top)]);
    expect(differences(c.calm, calm)).toEqual([]);
    const backwards = c.backwards.map(([dawdle]) => [dawdle, jam.jamKmh(dawdle)]);
    expect(differences(c.backwards, backwards)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const road: jam.Road = { cars: 20, dawdle: 0.3, top: 5 };
    for (const cars of [4, 61, 20.5]) expect(() => jam.start({ ...road, cars })).toThrow(/the cars are 5 to 60/);
    for (const dawdle of [-0.1, 0.6, Number.NaN])
      expect(() => jam.longRun({ ...road, dawdle })).toThrow(/the chance to dawdle/);
    for (const top of [0, 6, 2.5]) expect(() => jam.start({ ...road, top })).toThrow(/the top speed is 1 to 5/);
    expect(() => jam.step({ ...road, cars: 21 }, jam.start(road), 1)).toThrow(/another road's/);
  });
});

describe("the sieve of primes' port (primes)", () => {
  const c = cases.primes;

  it("has the engine's constants", () => {
    expectEngineConstants([primes], c.constants);
  });

  it("strikes out what the engine strikes, and is certain of the same numbers", () => {
    for (const [highest, taken, shown] of c.sieves)
      expect(primes.sieve(highest as number, taken as number[]), `${highest}: ${taken}`).toEqual(shown);
  });

  it("finds what each list of primes lacks", () => {
    for (const [list, shown] of c.lists) expect(primes.missing(list as number[]), String(list)).toEqual(shown);
  });

  it("counts and estimates how many there are", () => {
    for (const [x, count] of c.counts) expect(primes.countPrimes(x)).toBe(count);
    for (const [x, simple, integral] of c.estimates) {
      expect(primes.simpleEstimate(x)).toBeCloseTo(simple, 6);
      expect(primes.logIntegral(x)).toBeCloseTo(integral, 6);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => primes.sieve(29, [])).toThrow(/the table ends between 30 and 1000/);
    for (const taken of [[1], [101], [2, 2]])
      expect(() => primes.sieve(100, taken)).toThrow(/taken once, and from 2 to the table's last/);
    expect(() => primes.checkTable({ highest: 100, columns: 3, primes: [] })).toThrow(/a row holds 4 to 30/);
    for (const list of [[4], [2, 2]]) expect(() => primes.missing(list)).toThrow(/the list holds primes, each once/);
    for (const list of [[1], [1_000_003, 1_000_033]])
      expect(() => primes.missing(list)).toThrow(/the list's product stays below/);
    for (const x of [1, 1_000_001]) expect(() => primes.countPrimes(x)).toThrow(/up to a million/);
    for (const x of [1, 2e9]) expect(() => primes.logIntegral(x)).toThrow(/from 2 to 10⁹/);
  });
});

describe("the machine of four rules' port (turing)", () => {
  const c = cases.turing;
  const machine = (code: unknown, ones: unknown) => ({ code: code as string, ones: ones as number[] });
  /** The walk as the engine shows it: the squares that say 1, by their places. */
  const shown = (walk: turing.Walk) => {
    const { tape, ...rest } = walk;
    return { ...rest, ones: Array.from(tape).flatMap((symbol, i) => (symbol ? [i - turing.HALF_TAPE] : [])) };
  };

  it("has the engine's constants and machines", () => {
    expectEngineConstants([turing], c.constants);
    expect(turing.MACHINES).toEqual(c.machines);
    expect(turing.TAPES).toEqual(c.tapes);
    expect(c.counts).toEqual([1, 2, 3, 4].map(turing.machines));
  });

  it("walks as the engine walks, in one go and in two", () => {
    for (const [code, ones, most, then] of c.runs) {
      const m = machine(code, ones);
      const cards = turing.readCards(m.code);
      expect(turing.writeCards(cards)).toBe(code);
      expect(shown(turing.go(cards, turing.begin(m), most as number))).toEqual(then);
      const half = Math.floor((most as number) / 2);
      const midway = turing.go(cards, turing.begin(m), half);
      expect(shown(turing.go(cards, midway, (most as number) - half))).toEqual(then);
    }
  });

  it("says of every machine what the engine says", () => {
    for (const [code, ones, fate] of c.fates) expect(turing.fate(machine(code, ones)), String(code)).toEqual(fate);
    // One figure a machine, row after row; none of them undecided.
    expect(turing.census().join("")).toBe(c.census);
  });

  it("walks the champion of five cards to its end: the engine's laps, 4098 ones, 12,289 squares", () => {
    expect(turing.laps()).toEqual(c.laps);
    const five = machine(turing.MACHINES.five, []);
    const end = turing.go(turing.readCards(five.code), turing.begin(five), 1e9);
    expect(end.card).toBe(turing.STOP);
    expect(end.steps).toBe(c.laps.reduce((sum, lap) => sum + lap.steps, 0));
    expect(turing.countOnes(end)).toBe(4098);
    expect(end.right - end.left + 1).toBe(12_289);
  });

  it("refuses what the engine refuses", () => {
    expect(() => turing.begin(machine("1RB", []))).toThrow(/one to 6 cards of two rules/);
    expect(() => turing.begin(machine("1RB1RH", []))).toThrow(/a rule writes 0 or 1/);
    expect(() => turing.begin(machine("1RA1RH", [7]))).toThrow(/ones on squares from −6 to 6/);
    expect(() => turing.begin(machine("1RA1RH", [1, 0]))).toThrow(/each once and in order/);
  });
});

describe("how fast rain falls' port (raindrop)", () => {
  const c = cases.raindrop;
  const ways = new Map<number, raindrop.Fall>();
  /** Each drop's fall once: a thousand steps. */
  const wayOf = (d: number) => {
    const way = ways.get(d) ?? raindrop.fall(d);
    ways.set(d, way);
    return way;
  };

  it("has the engine's constants and the measured speeds", () => {
    expectEngineConstants([raindrop], c.constants);
    expect(raindrop.MEASURED).toEqual(c.measured);
  });

  it("answers every drop's figures, the round drop's speed and the drag as the engine does", () => {
    const drops = c.drops.map(([drop]) => [drop, raindrop.figures(drop as raindrop.Drop)]);
    expect(differences(c.drops, drops)).toEqual([]);
    const round = c.round.map(([d]) => [d, raindrop.endMs(d, false)]);
    expect(differences(c.round, round)).toEqual([]);
    const braking = c.braking.map(([d, v]) => [d, v, raindrop.braking(d, v)]);
    expect(differences(c.braking, braking)).toEqual([]);
  });

  it("falls as the engine's drop falls: where at every moment, when at every depth", () => {
    const states = c.states.map(([d, t]) => [d, t, raindrop.stateAt(wayOf(d as number), t as number)]);
    expect(differences(c.states, states)).toEqual([]);
    const arrivals = c.arrivals.map(([d, z]) => [d, z, raindrop.timeTo(wayOf(d), z)]);
    expect(differences(c.arrivals, arrivals)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => raindrop.fall(0.007)).toThrow(/0.01 to 6 mm/);
    expect(() => raindrop.axisRatio(NaN)).toThrow(/0.01 to 6 mm/);
    expect(() => raindrop.figures({ diameter_m: 0.002, height_m: 0.1 })).toThrow(/0.5 to 5000 m/);
    expect(() => raindrop.stateAt(wayOf(0.002), -1)).toThrow(/starts at naught/);
    expect(() => raindrop.timeTo(wayOf(0.002), -1)).toThrow(/down, not up/);
  });
});

describe("when a slope lets go's port (avalanche)", () => {
  const c = cases.avalanche;
  const snows = c.snows.map(([snow]) => snow as avalanche.Snowpack);

  it("has the engine's constants, the flow's friction and the angles counted", () => {
    expectEngineConstants([avalanche], c.constants);
    expect(avalanche.FLOW).toEqual(c.flow);
    expect(avalanche.OBSERVED_DEG).toEqual(c.observed);
  });

  it("answers every slab's figures and every slope's start and bend as the engine does", () => {
    const answers = snows.map((snow) => [snow, avalanche.figures(snow)]);
    expect(differences(c.snows, answers)).toEqual([]);
    const starts = c.starts.map(([deg, mu]) => [deg, mu, avalanche.startMs2(deg, mu)]);
    expect(differences(c.starts, starts)).toEqual([]);
    const angles = c.angles.map(([deg, s]) => [deg, s, avalanche.angleAt(deg, s)]);
    expect(differences(c.angles, angles)).toEqual([]);
  });

  it("runs as the engine's avalanche runs, at every moment", () => {
    const ways = snows.map((snow) => avalanche.run(snow));
    const states = c.states.map(([k, t]) => [k, t, avalanche.stateAt(ways[k as number], t as number)]);
    expect(differences(c.states, states)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const snow = snows[0];
    expect(() => avalanche.run({ ...snow, slope_deg: 14 })).toThrow(/15 to 60 degrees/);
    expect(() => avalanche.run({ ...snow, slab_m: NaN })).toThrow(/0.1 to 3 m thick/);
    expect(() => avalanche.run({ ...snow, friction: 0.7 })).toThrow(/0.52 to 0.68/);
    expect(() => avalanche.run({ ...snow, size: "huge" as avalanche.Size })).toThrow(/small or large/);
    expect(() => avalanche.stateAt(avalanche.run(snow), -1)).toThrow(/starts at naught/);
  });
});

describe("the wind that goes round's port (lows)", () => {
  const c = cases.lows;
  const weather = (w: unknown) => w as lows.Weather;

  it("has the engine's constants", () => {
    expectEngineConstants([lows], c.constants);
  });

  it("answers every weather's figures and the pressure's push as the engine does", () => {
    const figures = c.figures.map(([w]) => [w, lows.figures(weather(w))]);
    expect(differences(c.figures, figures)).toEqual([]);
    const pushes = c.pushes.map(([hpa, r]) => [hpa, r, lows.pull(hpa, r)]);
    expect(differences(c.pushes, pushes)).toEqual([]);
  });

  it("carries a parcel as the engine does: where it is, and how fast, at every moment", () => {
    const states = c.states.map(([w, moments]) => {
      const way = lows.path(weather(w));
      return [w, (moments as [number, number[]][]).map(([h]) => [h, lows.stateAt(way, h * 3600)])];
    });
    expect(differences(c.states, states)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = { low_hpa: 20, latitude_deg: 47.5, drag_per_h: 0.1, start_km: 600 };
    expect(() => lows.path({ ...page, low_hpa: 50 })).toThrow(/5 to 40 hPa/);
    expect(() => lows.path({ ...page, latitude_deg: 91 })).toThrow(/-90 to 90 degrees/);
    expect(() => lows.path({ ...page, drag_per_h: NaN })).toThrow(/0 to 0.5 of the speed/);
    expect(() => lows.path({ ...page, start_km: 50 })).toThrow(/100 to 1200 km/);
    expect(() => lows.stateAt(lows.path(page), -1)).toThrow(/starts at naught/);
  });
});

describe("four colours are enough' port (fourcolours)", () => {
  const c = cases.fourcolours;
  const paintings = ["listed", "unlucky", "peeled"] as const;

  it("has the engine's constants", () => {
    expectEngineConstants([fourcolours], c.constants);
  });

  it.each(c.maps.map((m) => [`${m.name} ${m.countries} ${m.seed}`, m] as const))("paints as the engine: %s", (_, m) => {
    const sheet = fourcolours.atlas(m.name, m.countries, m.seed);
    const { net } = sheet;
    expect(sheet).toEqual({ cells: m.cells, net: m.net });
    expect(fourcolours.borders(net)).toBe(m.borders);
    const thirds = net.map((_, country) => country % 3);
    expect(fourcolours.clashes(net, thirds)).toEqual(m.clashes);
    const orders = {
      listed: fourcolours.listedOrder(net),
      unlucky: fourcolours.unluckyOrder(net),
      peeled: fourcolours.peeledOrder(net),
    };
    expect(orders).toEqual(m.orders);
    for (const key of paintings) {
      expect(fourcolours.paintedBefore(net, orders[key])).toEqual(m.before[key]);
      for (const [pot, attempt] of Object.entries(m.painted[key]))
        expect(fourcolours.paintInOrder(net, orders[key], Number(pot)), `${key} ${pot}`).toEqual(attempt);
    }
    for (const [pot, attempt] of Object.entries(m.searched))
      expect(fourcolours.search(net, Number(pot)), pot).toEqual(attempt);
    expect(
      differences(
        m.ways,
        m.ways.map(([k]) => [k, fourcolours.ways(sheet, k)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => fourcolours.atlas("europe")).toThrow(/the maps are swiss, ring, twelve, drawn/);
    for (const n of [4, 41]) expect(() => fourcolours.atlas("drawn", n, 1)).toThrow(/5 to 40 countries/);
    expect(() => fourcolours.atlas("drawn", 20, 0.5)).toThrow(/a seed is a whole number/);
    const { net } = fourcolours.atlas("ring");
    for (const pot of [2, 8]) expect(() => fourcolours.search(net, pot)).toThrow(/the pot holds 3 to 7/);
    expect(() => fourcolours.paintInOrder(net, [0], 2)).toThrow(/the pot holds 3 to 7/);
  });
});

describe("why thunder rolls' port (thunder)", () => {
  const c = cases.thunder;

  it("has the engine's constants, speed of sound and silence", () => {
    expectEngineConstants([thunder], c.constants);
    expect(differences(c.sound_ms, thunder.soundMs())).toEqual([]);
    const lowest = c.lowest.map(([d]) => [d, thunder.lowestM(d)]);
    expect(differences(c.lowest, lowest)).toEqual([]);
    const reach = c.reach.map(([h]) => [h, thunder.reachM(h)]);
    expect(differences(c.reach, reach)).toEqual([]);
    const straight = c.straight.map(([d, run]) => [d, run, thunder.straightS(d, run)]);
    expect(differences(c.straight, straight)).toEqual([]);
  });

  it("strikes the engine's flash from its seed and hears its thunder, tenth by tenth", () => {
    for (const one of c.flashes) {
      const channel = thunder.strike(one.flash);
      const every = <T>(list: readonly T[], n: number) => list.filter((_, i) => i % n === 0);
      expect(differences(one.pieces, every(channel.pieces, 5))).toEqual([]);
      expect(differences(one.pearls, every(channel.pearls, 97))).toEqual([]);
      expect(differences(one.roll, thunder.roll(channel))).toEqual([]);
      expect(differences(one.figures, thunder.figures(one.flash))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => thunder.strike({ distance_m: 100, cloud_m: 0, seed: 1 })).toThrow(/200 to 30000 m away/);
    expect(() => thunder.strike({ distance_m: 3000, cloud_m: -12_001, seed: 1 })).toThrow(/at most 12000 m/);
    expect(() => thunder.strike({ distance_m: 3000, cloud_m: 0, seed: 0.5 })).toThrow(/whole number of 32 bits/);
  });
});

describe("the port of the DNA copies (copies)", () => {
  const c = cases.copies;

  it("has the engine's constants, Svec's readings and the line through them", () => {
    expectEngineConstants([copies], c.constants);
    expect(copies.DILUTIONS).toEqual(c.dilutions);
    const line = c.line.map((_, k) => copies.dilutionRound(copies.MEASURED_EFFICIENCY, k));
    expect(differences(c.line, line)).toEqual([]);
  });

  it("copies round after round as the engine does, and gives its figures", () => {
    for (const { tube, rounds, figures } of c.tubes) {
      const here = figures.map(([n]) => copies.run(tube, n as number).at(-1));
      expect(differences(rounds, here)).toEqual([]);
      for (const [n, shown] of figures) {
        expect(differences(shown, copies.figures(tube, n as number))).toEqual([]);
      }
      expect(close(copies.lightRound(tube), (figures[0][1] as { light: number }).light)).toBe(true);
    }
  });

  it("refuses what the engine refuses", () => {
    expect(() => copies.run({ start: 0, efficiency: 1 }, 1)).toThrow(/a tube starts with/);
    expect(() => copies.run({ start: 1, efficiency: 0.4 }, 1)).toThrow(/the efficiency is/);
    expect(() => copies.run({ start: 1, efficiency: 1 }, 61)).toThrow(/the rounds are/);
    expect(() => copies.dilutionRound(1.1, 0)).toThrow(/the efficiency is/);
    expect(() => copies.dilutionRound(1, 6)).toThrow(/the solutions are/);
  });
});

describe("Mendel's peas' port (peas)", () => {
  const c = cases.peas;

  it("has the engine's constants and Mendel's plants", () => {
    expectEngineConstants([peas], c.constants);
  });

  it("draws the engine's children and its harvest, pea for pea, and counts it as the engine does", () => {
    for (const { bed, children, last, figures } of c.beds) {
      const here = bed as peas.Bed;
      expect(peas.children(here)).toEqual(children);
      expect(peas.crop(here).slice(-40)).toEqual(last);
      expect(differences(figures, peas.figures(here))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const bed = c.beds[0].bed as peas.Bed;
    for (const mother of [-1, 3, 0.5]) expect(() => peas.children({ ...bed, mother })).toThrow(/0, 1 or 2 wrinkled/);
    for (const child of [0, 9]) expect(() => peas.crop({ ...bed, child })).toThrow(/one of the 8 children/);
    for (const seeds of [0, 7325]) expect(() => peas.crop({ ...bed, seeds })).toThrow(/1 to 7324 peas/);
    expect(() => peas.children({ ...bed, seed: 2 ** 32 })).toThrow(/32 bits/);
  });
});

describe("the port of the moth that turned black (moth)", () => {
  const c = cases.moth;

  it("has the engine's constants and the forty counts at Caldy Common", () => {
    expectEngineConstants([moth], c.constants);
  });

  it("runs the engine's years and says of each what the engine says", () => {
    for (const { place, run, years } of c.places) {
      const genes = moth.run(place);
      expect(genes).toHaveLength(201);
      expect(
        differences(
          run,
          genes.filter((_, i) => i % 25 === 0),
        ),
      ).toEqual([]);
      for (const { year, figures } of years) expect(differences(figures, moth.figures(place, year))).toEqual([]);
    }
  });

  it("races a dominant gene against a recessive one as the engine does", () => {
    for (const { recessive, shares } of c.race) {
      const run = moth.race(recessive);
      expect(
        differences(
          shares,
          [0, 1, 16, 100, 2020, 3000].map((year) => run[year]),
        ),
      ).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const { place } = c.places[0];
    for (const start of [0, 0.6, NaN]) expect(() => moth.run({ ...place, start })).toThrow(/0\.0001 to 0\.5/);
    for (const sooty of [0.9, 3.1]) expect(() => moth.run({ ...place, sooty })).toThrow(/1 to 3 times/);
    for (const clean of [0.4, 1.1]) expect(() => moth.run({ ...place, clean })).toThrow(/0\.5 to 1 times/);
    for (const newcomers of [-0.1, 0.2]) expect(() => moth.run({ ...place, newcomers })).toThrow(/newcomers/);
    for (const clears of [1847, 2049]) expect(() => moth.run({ ...place, clears })).toThrow(/between 1848 and 2048/);
    expect(() => moth.run({ ...place, clears: 1900.5 })).toThrow(/whole year/);
    for (const year of [1847, 2049, 1900.5]) expect(() => moth.figures(place, year)).toThrow(/1848 to 2048/);
  });
});

describe("the port of the helper with only two hands (enzyme)", () => {
  const c = cases.enzyme;

  it("has the engine's constants and the jars of 1913", () => {
    expectEngineConstants([enzyme], c.constants);
    expect(enzyme.JARS).toEqual(c.jars.map(({ start_mm, readings }) => ({ start_mm, readings })));
  });

  it("gives the engine's figures for every bench", () => {
    for (const { bench, figures } of c.benches) expect(differences(figures, enzyme.figures(bench))).toEqual([]);
  });

  it("lets the helpers grab and split as the engine does, in one step or in many", () => {
    for (const { bench, shifts } of c.benches) {
      let shift = enzyme.begin(bench, c.seed);
      for (const then of shifts) {
        const from = shift.clock_s;
        for (const part of [0.1, 0.5, 0.7]) shift = enzyme.advance(bench, shift, from + (then.clock_s - from) * part);
        shift = enzyme.advance(bench, shift, then.clock_s);
        expect(differences(then, shift)).toEqual([]);
      }
    }
  });

  it("empties the jars as the engine does", () => {
    for (const { start_mm, minutes } of c.jars) {
      for (const [share, t] of minutes) expect(close(enzyme.jarMinutes(start_mm, share), t)).toBe(true);
    }
  });

  it("refuses what the engine refuses", () => {
    const bench = { sugar_mm: 2, helpers: 12, fructose_mm: 0 };
    expect(() => enzyme.figures({ ...bench, sugar_mm: 0 })).toThrow(/the sugar is/);
    expect(() => enzyme.figures({ ...bench, fructose_mm: -1 })).toThrow(/the fructose is/);
    expect(() => enzyme.figures({ ...bench, helpers: 1.5 })).toThrow(/the helpers are/);
    expect(() => enzyme.begin(bench, -1)).toThrow(/a seed/);
    const shift = enzyme.advance(bench, enzyme.begin(bench, 1), 3);
    expect(() => enzyme.advance(bench, shift, 2)).toThrow(/the clock runs on/);
    expect(() => enzyme.advance({ ...bench, helpers: 3 }, shift, 4)).toThrow(/the helpers it began with/);
    expect(() => enzyme.jarMinutes(0, 0.5)).toThrow(/a jar starts/);
    expect(() => enzyme.jarMinutes(83, 1)).toThrow(/the share split/);
  });
});

describe("the shadow of another world's port (transit)", () => {
  const c = cases.transit;
  const page = c.worlds.osiris as transit.Trial;

  it("has the engine's instruments, bounds and planets", () => {
    expectEngineConstants([transit], c.constants);
    expect(Object.keys(c.worlds)).toEqual(transit.WORLD_NAMES);
    for (const name of transit.WORLD_NAMES) {
      expect(differences(c.worlds[name], transit.world(name, 100)), name).toEqual([]);
    }
  });

  it("finds every planet's figures, its way across and the light it hides as the engine does", () => {
    for (const k of c.trials) {
      const trial = k.trial as transit.Trial;
      expect(differences(k.figures, transit.figures(trial, k.transits)), JSON.stringify(trial)).toEqual([]);
      const seen = k.seen.map(([hours]) => {
        const [across, beside] = transit.place(trial, hours);
        return [hours, across, Math.hypot(across, beside), transit.dimming(trial, hours)];
      });
      expect(differences(k.seen, seen), JSON.stringify(trial)).toEqual([]);
      const speeds = k.speeds.map(([share]) => [share, transit.velocityMS(trial, share)]);
      // Naught at half a year is a rounding's remainder of the speed's own size.
      speeds.forEach(([, v], i) => expect(Math.abs(v - k.speeds[i][1])).toBeLessThan(1e-9 * (1 + Math.abs(v))));
      const rest = [transit.windowH(trial), transit.pieceError(trial), transit.ratio(trial)];
      expect(differences([k.window_h, k.piece_error, k.ratio], rest)).toEqual([]);
      expect(transit.dimming(trial, 12 * trial.period_days)).toBe(k.behind);
    }
  });

  it("draws the engine's noise and the engine's disc", () => {
    for (const [n, means] of c.scatters) {
      const here = transit.scatter(n as number);
      (means as number[]).forEach((mean, k) => expect(here[k]).toBeCloseTo(mean, 10));
    }
    const discs = c.discs.map(([r]) => [r, transit.brightness(r, 0.47, 0.23)]);
    expect(differences(c.discs, discs)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<transit.Trial>) => () => transit.figures({ ...page, ...change }, 1);
    expect(refused({ star_radius: 6 })).toThrow(/a star has 0.05 to 5/);
    expect(refused({ dark_1: 0.8, dark_2: 0.2 })).toThrow(/together under 1/);
    expect(refused({ radius: 31 })).toThrow(/0.3 to 30 earth radii/);
    expect(refused({ mass: 0 })).toThrow(/earth masses/);
    expect(refused({ period_days: Number.NaN })).toThrow(/a year lasts 0.5 to 10000 days/);
    expect(refused({ tilt_deg: -1 })).toThrow(/tilt is 0 to 90/);
    expect(refused({ noise_ppm: 0 })).toThrow(/noise is 1 to 10000/);
    expect(refused({ star_radius: 5, period_days: 0.5 })).toThrow(/run inside the star/);
    expect(() => transit.figures(page, 1001)).toThrow(/0 to 1000 transits/);
    expect(() => transit.scatter(0)).toThrow(/1 to 1000 transits/);
  });
});

describe("the shadow of the earth's core's port (core)", () => {
  const c = cases.core;

  it("has the engine's constants", () => {
    expectEngineConstants([core], c.constants);
  });

  it.each(c.earths.map((e) => [`${e.earth} ${e.wave}`, e] as const))("sends the engine's rays: %s", (_name, e) => {
    const globe = core.globeOf(e.earth as core.Earth, e.wave as core.Wave);
    expect(differences(e.cores, [globe.core_km, globe.inner_km, globe.shells.length])).toEqual([]);
    expect(differences(e.shadow, core.shadow(globe))).toEqual([]);
    expect(differences(e.fan, core.fan(globe))).toEqual([]);
    const thin = <T>(all: readonly T[], step: number) => all.filter((_, i) => i % step === 0);
    const rays = thin(core.fan(globe), 6).map((p) => thin(core.ray(globe, p), 7));
    expect(differences(e.rays, rays)).toEqual([]);
    const runs = core.branches(globe).map((run) => thin(run, 5));
    expect(differences(e.branches, runs)).toEqual([]);
    for (const one of e.stations) {
      const asked = one.asked as core.Listening;
      expect(differences(one.figures, core.figures(asked)), JSON.stringify(asked)).toEqual([]);
      expect(differences(one.arrivals, core.arrivals(globe, asked.station_deg)), JSON.stringify(asked)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const ask = (change: Partial<core.Listening>) => () =>
      core.figures({ earth: "inner", wave: "p", station_deg: 90, ...change });
    expect(ask({ earth: "flat" as core.Earth })).toThrow(/an earth is one of/);
    expect(ask({ wave: "x" as core.Wave })).toThrow(/p or s/);
    expect(ask({ earth: "sketch", wave: "s" })).toThrow(/no speed for shear waves/);
    expect(ask({ station_deg: 0.5 })).toThrow(/1 to 180/);
    expect(ask({ station_deg: Number.NaN })).toThrow(/1 to 180/);
  });
});

describe("the port of everything that flies away from us (hubble)", () => {
  const c = cases.hubble;

  it("has the engine's constants, Hubble's nebulae and the line through them", () => {
    expectEngineConstants([hubble], c.constants);
    expect(hubble.NEBULAE).toEqual(c.nebulae);
    expect(differences(c.fit, hubble.fit(hubble.HUBBLES))).toEqual([]);
    const misfits = c.misfits.map(([k]) => [k, hubble.misfit(hubble.HUBBLES, k)]);
    expect(differences(c.misfits, misfits)).toEqual([]);
  });

  it("draws the engine's field from its seed, and has the same galaxies for home", () => {
    expect(hubble.FIELD).toHaveLength(c.count);
    expect(
      differences(
        c.field,
        c.field.map(([i]) => [i, hubble.FIELD[i as number]]),
      ),
    ).toEqual([]);
    expect(hubble.HOMES).toEqual(c.homes);
  });

  it("grows as the engine's universe grows, as old and as fast", () => {
    expect(
      differences(
        c.scales,
        c.scales.map(([h, t]) => [h, t, hubble.scale(h, t)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.rates,
        c.rates.map(([h, a]) => [h, a, hubble.rate(h, a)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.ages,
        c.ages.map(([h]) => [h, hubble.ageGyr(h), hubble.hubbleGyr(h)]),
      ),
    ).toEqual([]);
  });

  it("sees from every look what the engine sees", () => {
    for (const one of c.looks) {
      const sky = hubble.seen(one.look);
      expect(
        differences(
          one.seen,
          sky.filter((_, i) => i % 9 === 0),
        ),
      ).toEqual([]);
      expect(differences(one.figures, hubble.figures(one.look))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.looks[0].look;
    expect(() => hubble.seen({ ...start, home: 0 })).toThrow(/near the middle of the picture/);
    expect(() => hubble.seen({ ...start, h0: 81 })).toThrow(/between 50 and 80/);
    expect(() => hubble.seen({ ...start, own_km_s: -1 })).toThrow(/between 0 and 300/);
    expect(() => hubble.seen({ ...start, ago_gyr: Number.NaN })).toThrow(/goes back 0 to 8/);
    expect(() => hubble.seen({ ...start, line: 701 })).toThrow(/between 50 and 700/);
  });
});

describe("the planet that turns back's port (retrograde)", () => {
  const c = cases.retrograde;

  it("has the engine's elements, bounds and stars", () => {
    expectEngineConstants([retrograde], c.constants);
    const stars = Object.keys(c.stars).map((name) => [name, retrograde.star(name as retrograde.Star)]);
    expect(differences(c.stars, Object.fromEntries(stars))).toEqual([]);
  });

  it("places the planets and sees them from the earth as the engine does", () => {
    const places = c.places.map(([name, day]) => {
      const at = retrograde.place(name as retrograde.Body, day as number);
      return [name, day, at];
    });
    expect(differences(c.places, places)).toEqual([]);
    const sights = c.sights.map(([planet, day]) => {
      const seen = retrograde.sight(planet as retrograde.Planet, day as number);
      return [planet, day, seen];
    });
    expect(differences(c.sights, sights)).toEqual([]);
  });

  it("finds the engine's loops, and the same on circles", () => {
    for (const { look, loop } of c.loops) {
      expect(differences(loop, retrograde.loopFor(look as retrograde.Look))).toEqual([]);
    }
    const circles = retrograde.PLANETS.map((planet) => [planet, retrograde.circles(planet)]);
    expect(differences(c.circles, Object.fromEntries(circles))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => retrograde.loopFor({ planet: "mars", day: 17_001 })).toThrow(/a day lies between -36525 and 17000/);
    expect(() => retrograde.loopFor({ planet: "mars", day: Number.NaN })).toThrow(/a day lies between/);
    expect(() => retrograde.loopFor({ planet: "earth" as retrograde.Planet, day: 0 })).toThrow(/a planet is one of/);
  });
});

describe("the island drifts away's port (hawaii)", () => {
  const c = cases.hawaii;

  it("has the engine's constants", () => {
    expectEngineConstants([hawaii], c.constants);
  });

  it.each(c.slides.map((one) => [JSON.stringify(one.slide), one] as const))(
    "slides as the engine: %s",
    (_name, one) => {
      const slide = one.slide as hawaii.Slide;
      expect(differences(one.figures, hawaii.figures(slide))).toEqual([]);
      expect(hawaii.verdict(slide)).toBe(one.verdict);
      const places = one.places.map(([age, now]) => [age, now, hawaii.place(slide, age as number, now as number)]);
      expect(differences(one.places, places)).toEqual([]);
    },
  );

  it("finds the engine's best slides, lines, stations and places", () => {
    expect(differences(c.best, hawaii.VIEWS.map(hawaii.best))).toEqual([]);
    expect(differences(c.oldest, hawaii.VIEWS.map(hawaii.oldestMa))).toEqual([]);
    for (const [reach, one] of Object.entries(c.lines)) {
      expect(differences(one, hawaii.line(reach as keyof typeof hawaii.REACHES)), reach).toEqual([]);
    }
    for (const [name, one] of Object.entries(c.stations)) {
      expect(differences(one, hawaii.satellite(name as keyof typeof hawaii.STATIONS)), name).toEqual([]);
    }
    const map = c.map.map(([lat, lon]) => [lat, lon, hawaii.onMap(lat as number, lon as number)]);
    expect(differences(c.map, map)).toEqual([]);
    const summits = c.summits.map(([age]) => [age, hawaii.summitM(age)]);
    expect(differences(c.summits, summits)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const ask = (change: Partial<hawaii.Slide>) => () =>
      hawaii.figures({ ...(c.slides[0].slide as hawaii.Slide), ...change });
    expect(ask({ reach: "emperor" as hawaii.Slide["reach"] })).toThrow(/a view is one of/);
    expect(ask({ speed_mm_yr: 10 })).toThrow(/20 to 160/);
    expect(ask({ azimuth_deg: Number.NaN })).toThrow(/270 to 360/);
    expect(ask({ turn_deg: 91 })).toThrow(/0 to 90/);
  });
});

describe("who goes with whom's port (matching)", () => {
  const c = cases.matching;
  type Pairs = [number, number][];

  it("has the engine's constants, examples and drawn lists", () => {
    expectEngineConstants([matching], c.constants);
    expect(Object.keys(matching.EXAMPLES)).toEqual(c.examples);
    const all = [...Object.values(matching.EXAMPLES), ...c.drawings.map(([n, seed]) => matching.drawn(n, seed))];
    expect(all).toEqual(c.tables.map((table) => table.wishes));
  });

  it("finds every stable placing the engine finds", () => {
    for (const table of c.tables) expect(matching.stable(table.wishes)).toEqual(table.stable);
  });

  it.each(matching.SIDES)("asks round by round as the engine when the %s ask", (side) => {
    for (const { wishes, walks } of c.tables) {
      let asking = matching.begin(wishes.firms.length);
      walks[side].walk.forEach((at, round) => {
        expect(asking).toEqual(at);
        expect(matching.asks(wishes, side, asking)).toEqual(walks[side].asks[round] as Pairs);
        expect(matching.placingOf(side, asking)).toEqual(walks[side].placings[round]);
        asking = matching.answered(wishes, side, asking);
      });
      expect(matching.toTheEnd(wishes, side)).toEqual(asking);
    }
  });

  it("finds who would rather have each other, and the places on the lists", () => {
    const five = matching.drawn(5, 349);
    for (const { placing, rather, places } of c.by_hand) {
      expect(matching.rather(five, placing)).toEqual(rather);
      expect(matching.places(five, placing)).toEqual({ apprentices: places[0], firms: places[1] });
    }
  });

  it("draws the engine's crowds", () => {
    for (const [n, askers, asked] of c.crowds) expect(differences([askers, asked], matching.crowd(n))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    for (const n of [1, 7, 2.5]) expect(() => matching.drawn(n, 1)).toThrow(/2 to 6 apprentices/);
    for (const seed of [-1, 2 ** 32, 0.5]) expect(() => matching.drawn(5, seed)).toThrow(/32 bits/);
    const five = matching.drawn(5, 349);
    for (const placing of [
      [0, 0, 1, 2, 3],
      [0, 1, 2, 3],
      [0, 1, 2, 3, 5],
    ])
      expect(() => matching.rather(five, placing)).toThrow(/a firm of their own or none/);
  });
});

describe("the port of the crystal's pattern (bragg)", () => {
  const c = cases.bragg;

  it("has the engine's constants and rows, and throws the glass's atoms where the engine does", () => {
    expectEngineConstants([bragg], c.constants);
    const glass = bragg.atoms({ arrangement: "glass", wavelength_pm: 154, width_nm: 3 });
    expect(differences(c.glass, glass.flat())).toEqual([]);
    const rows = Object.keys(c.rows).map((name) => [name, bragg.rows(name as bragg.Arrangement)]);
    expect(differences(c.rows, Object.fromEntries(rows))).toEqual([]);
    const ways = Object.keys(c.ways).map((name) => [name, bragg.ways(name as bragg.Arrangement)]);
    expect(differences(c.ways, Object.fromEntries(ways))).toEqual([]);
  });

  it("has the engine's films, dots and figures for every grain", () => {
    for (const { setup: engine, figures, film, start, top } of c.grains) {
      const setup = engine as bragg.Setup;
      expect(differences(figures, bragg.figures(setup))).toEqual([]);
      const grain = bragg.atoms(setup);
      const mine = bragg.pattern(setup);
      const along = [0, 77, 250, 599].map((k) =>
        Array.from({ length: 21 }, (_, i) => mine[k * (bragg.RINGS + 1) + 12 * i]),
      );
      expect(differences(film, along)).toEqual([]);
      expect(differences(top, bragg.climb(grain, setup.wavelength_pm, start[0], start[1]))).toEqual([]);
    }
  });

  it("has the engine's angles, turns, rays and rows one behind another", () => {
    const angles = c.angles.map(([d, w]) => [d, w, bragg.deflectionDeg(d as number, w as number)]);
    expect(differences(c.angles, angles)).toEqual([]);
    expect(
      differences(
        c.turns,
        c.turns.map(([x, y, w]) => [x, y, w, bragg.turnDeg(x, y, w)]),
      ),
    ).toEqual([]);
    const film = bragg.pattern({ arrangement: "quasi", wavelength_pm: 200, width_nm: 1.3 });
    const seen = c.detector.map(([turned, side]) => [
      turned,
      side,
      bragg.detector(film, turned as number, side as 1 | -1),
    ]);
    expect(differences(c.detector, seen)).toEqual([]);
    const rays = c.rays.map(([t, a, w]) => [t, a, w, bragg.ray(t as number, a as number, w as number)]);
    expect(differences(c.rays, rays)).toEqual([]);
    expect(
      differences(
        c.stack,
        c.stack.map(([n, p]) => [n, p, bragg.stack(n, p)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const setup: bragg.Setup = { arrangement: "salt", wavelength_pm: 154, width_nm: 4 };
    expect(() => bragg.pattern({ ...setup, wavelength_pm: 601 })).toThrow(/70 to 600 pm, or green light/);
    expect(() => bragg.figures({ ...setup, width_nm: 0.5 })).toThrow(/1 to 5 nm wide/);
  });
});

describe("the port of single electrons (electrons)", () => {
  const c = cases.electrons;

  it("has the engine's constants", () => {
    expectEngineConstants([electrons], c.constants, ["EXHIBIT_SEED"]);
  });

  it("has the engine's figures, chances and dots at every setup", () => {
    for (const { setup: engine, figures, chances, dots, bright } of c.films) {
      const setup = engine as electrons.Setup;
      expect(differences(figures, electrons.figures(setup))).toEqual([]);
      const found = electrons.chances(setup);
      expect(
        differences(
          chances,
          Array.from(found).filter((_, j) => j % 23 === 0),
        ),
      ).toEqual([]);
      const landed = electrons.land(found, 1989, 3, 40);
      expect(differences(dots.flat(), Array.from(landed))).toEqual([]);
      expect(dots.map(([x]) => electrons.isBright(setup, x))).toEqual(bright);
    }
  });

  it("has the engine's wave and speed at voltages no slider sets", () => {
    const waves = c.waves.map(([v]) => [v, electrons.wavelengthPm(v), electrons.speedKmS(v)]);
    expect(differences(c.waves, waves)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const setup: electrons.Setup = { volts: 600, spacing_nm: 272, known: 0, slits: "both" };
    expect(() => electrons.chances({ ...setup, volts: 50 })).toThrow(/100 to 50000 V/);
    expect(() => electrons.figures({ ...setup, spacing_nm: 100 })).toThrow(/150 to 400 nm/);
    expect(() => electrons.figures({ ...setup, known: 1.1 })).toThrow(/from 0 to 1/);
    expect(() => electrons.land(electrons.chances(setup), -1, 0, 1)).toThrow(/32 bits/);
  });
});

describe("the port through the wall (tunnel)", () => {
  const c = cases.tunnel;

  it("has the engine's constants", () => {
    expectEngineConstants([tunnel], c.constants, [
      "RIGHT_NM",
      "EXHIBIT_SEED",
      "BALL_KG",
      "BALL_SHORT_M",
      "BALL_WALL_M",
      "G0",
    ]);
  });

  it("has the engine's figures, run and ball at every wall", () => {
    const walls = c.walls.map(({ wall, balls }) => ({
      wall,
      figures: tunnel.figures(wall),
      steps: tunnel.runSteps(wall),
      balls: balls.map(([t]) => [t, tunnel.ballNm(wall, t)]),
    }));
    expect(differences(c.walls, walls)).toEqual([]);
    expect(
      differences(
        c.through,
        c.through.map(([e, v, a]) => [e, v, a, tunnel.through(e, v, a)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.layers,
        c.layers.map(([missing]) => [missing, tunnel.layerShare(missing)]),
      ),
    ).toEqual([]);
  });

  it("steps the wave as the engine, and finds the electrons in the same cells", () => {
    for (const { wall, steps, chances, behind, cells } of c.runs) {
      const psi = tunnel.advance(tunnel.grid(wall), tunnel.begin(wall), steps);
      const found = tunnel.chances(psi);
      expect(
        differences(
          chances,
          Array.from(found).filter((_, j) => j % 16 === 0),
        ),
      ).toEqual([]);
      const past = Array.from(found).reduce((sum, p, j) => (tunnel.isBehind(wall, j) ? sum + p : sum), 0);
      expect(Math.abs(past - behind)).toBeLessThan(1e-12);
      expect(tunnel.look(found, 1981, 3, 200)).toEqual(cells);
    }
  });

  it("refuses what the engine refuses", () => {
    const wall = { energy_ev: 4, height_ev: 5, width_nm: 0.5 };
    expect(() => tunnel.grid({ ...wall, energy_ev: 0.5 })).toThrow(/energy is 1 to 10 eV/);
    expect(() => tunnel.begin({ ...wall, height_ev: 11 })).toThrow(/height is 1 to 10 eV/);
    expect(() => tunnel.figures({ ...wall, width_nm: 2 })).toThrow(/0.025 to 1 nm thick/);
    expect(() => tunnel.figures({ ...wall, width_nm: 0.51 })).toThrow(/whole number of cells/);
    expect(() => tunnel.through(0, 5, 0.5)).toThrow(/an energy above naught/);
    expect(() => tunnel.look(new Float64Array(tunnel.CELLS), -1, 0, 1)).toThrow(/32 bits/);
  });
});

describe("there are no half seats' port (seats)", () => {
  const c = cases.seats;

  it("has the engine's constants", () => {
    expectEngineConstants([seats], c.constants);
  });

  it.each(seats.METHODS)("shares out every council as the engine by %s", (method) => {
    for (const { votes, sizes } of c.lists) expect(seats.sizes(method, votes)).toEqual(sizes[method]);
  });

  it("has the engine's shares", () => {
    for (const { votes, shares } of c.lists) expect(differences(shares, seats.shares(votes, 37))).toEqual([]);
  });

  it("shares out the states of 1880 and the cantons of 2023 as the engine", () => {
    for (const [size, places] of c.states) expect(seats.states(size as number)).toEqual(places);
    for (const [size, places] of c.cantons) expect(seats.cantons(size as number)).toEqual(places);
  });

  it.each(seats.METHODS)("draws the engine's elections for %s", (method) => {
    expect(seats.bias(method)).toEqual(c.bias[method]);
  });

  it("refuses what the engine refuses", () => {
    expect(() => seats.shares([0, 0, 0, 0], 5)).toThrow(/somebody has to vote/);
    expect(() => seats.sizes("sainte", [10, -10, 20, 0])).toThrow(/somebody has to vote/);
    expect(() => seats.apportion("dhondt", [10, 0, 0, 0], 0)).toThrow(/at least one seat/);
    expect(() => seats.states(274)).toThrow(/275 to 350 seats/);
    expect(() => seats.cantons(301)).toThrow(/100 to 300 seats/);
  });
});

describe("the port of water taken apart into two gases (electrolysis)", () => {
  const c = cases.electrolysis;

  it("has the engine's constants and its work for a kilogram", () => {
    expectEngineConstants([electrolysis], c.constants);
    expect(
      differences(
        c.kwh_per_kg,
        c.kwh_per_kg.map(([u]) => [u, electrolysis.kwhPerKg(u)]),
      ),
    ).toEqual([]);
  });

  it("fills the tubes as the engine does, at every cell and from every charge", () => {
    for (const { cell, full_c, figures, runs } of c.cells) {
      expect(differences(full_c, electrolysis.fullC(cell.room_c))).toEqual([]);
      for (const [q, f] of figures) {
        expect(differences(f, electrolysis.figures(cell, q as number))).toEqual([]);
      }
      for (const [from, s, to] of runs) {
        const run = electrolysis.advance(cell, from as electrolysis.Run, s as number);
        expect(differences(to, run)).toEqual([]);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const cell = c.cells[0].cell;
    const run = { clock_s: 0, charge_c: 0 };
    expect(() => electrolysis.figures({ ...cell, current_a: 0 }, 0)).toThrow(/1 mA to 10 A/);
    expect(() => electrolysis.figures({ ...cell, volts: 21 }, 0)).toThrow(/naught to 20 V/);
    expect(() => electrolysis.advance({ ...cell, room_c: 51 }, run, 1)).toThrow(/0 to 50 °C/);
    expect(() => electrolysis.advance(cell, run, -1)).toThrow(/not back/);
    expect(() => electrolysis.figures(cell, -1)).toThrow(/a charge is/);
  });
});

describe("the scratched sheet's port (rust)", () => {
  const c = cases.rust;

  it("has the engine's constants, the metals alone, the widest scratch spared and the zinc's years in the open", () => {
    expectEngineConstants([rust], c.constants, ["AIR_STEEL_G_M2"]);
    const alone = c.alone.map(([metal]) => [metal, rust.aloneV(metal as rust.Metal)]);
    expect(differences(c.alone, alone)).toEqual([]);
    const waters = c.waters.map(([water]) => [water, rust.widestMm(water as rust.Water)]);
    expect(differences(c.waters, waters)).toEqual([]);
    expect(differences(c.air_years, rust.airYears())).toEqual([]);
  });

  it("finds the engine's potential along every drop, and what iron and zinc lose", () => {
    const every = (line: number[]) => line.filter((_, k) => k % 8 === 0);
    for (const one of c.sheets) {
      const sheet = one.sheet as rust.Sheet;
      const potential = rust.solve(sheet.coat, sheet.water, sheet.scratch_mm);
      const lost = rust.losses(sheet.coat, sheet.scratch_mm, potential);
      const lines = { potential: every(potential), iron: every(lost.iron), zinc: every(lost.zinc) };
      expect(differences(one.lines, lines)).toEqual([]);
      expect(differences(one.figures, rust.figures(sheet, potential))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.sheets[0].sheet as rust.Sheet;
    const line = rust.solve("none", "tap", 2);
    expect(() => rust.figures({ ...page, coat: "gold" as rust.Coat }, line)).toThrow(/the coat is one of/);
    expect(() => rust.figures({ ...page, water: "oil" as rust.Water }, line)).toThrow(/the water is one of/);
    for (const scratch_mm of [0.4, 17, Number.NaN]) {
      expect(() => rust.figures({ ...page, scratch_mm }, line)).toThrow(/0.5 to 16 mm/);
    }
    expect(() => rust.figures({ ...page, days: 366 }, line)).toThrow(/0 to 365 days/);
  });
});

describe("current from a lemon's port (voltaic)", () => {
  const c = cases.voltaic;

  it("has the engine's constants and its law for dissolved salts", () => {
    expectEngineConstants([voltaic], c.constants);
    expect(
      differences(
        c.shifts,
        c.shifts.map(([k]) => [k, voltaic.shiftV(k)]),
      ),
    ).toEqual([]);
  });

  it("drives the engine's current through every lamp and uses up as much metal", () => {
    for (const one of c.batteries) {
      const battery = one.battery as voltaic.Battery;
      expect(differences(one.figures, voltaic.figures(battery))).toEqual([]);
      const currents = one.currents.map(([n]) => [n, voltaic.currentA(battery, n)]);
      expect(differences(one.currents, currents)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.batteries[0].battery as voltaic.Battery;
    expect(() => voltaic.figures({ ...page, left: "lead" as voltaic.Metal })).toThrow(/a plate is one of/);
    for (const lemons of [0, 1.5, 101]) expect(() => voltaic.figures({ ...page, lemons })).toThrow(/whole lemons/);
    expect(() => voltaic.figures({ ...page, resistance_ohm: 50 })).toThrow(/100 to 10000 ohms/);
    expect(() => voltaic.figures({ ...page, lamp: "sun" as voltaic.Lamp })).toThrow(/the lamp is one of/);
    expect(() => voltaic.figures({ ...page, hours: Number.NaN })).toThrow(/0 to 24 hours/);
  });
});

describe("light gives the element away's port (balmer)", () => {
  const c = cases.balmer;

  it("has the engine's constants, lamps, sun and riddles, and hydrogen's steps", () => {
    expectEngineConstants([balmer], c.constants);
    const steps = c.steps.map(([n]) => [n, balmer.levelEv(n)]);
    expect(differences(c.steps, steps)).toEqual([]);
    const measured = c.measured.map(([nm]) => [nm, balmer.photonEv(nm, true)]);
    expect(differences(c.measured, measured)).toEqual([]);
    for (const element of balmer.ELEMENTS) {
      expect(differences(c.relative[element], balmer.relative(element)), element).toEqual([]);
    }
  });

  it("compares every light with the claims and works out every jump as the engine does", () => {
    for (const k of c.looks) {
      const look = k.look as balmer.Look;
      const words = `${JSON.stringify(look)} ${k.claims.join(" ")}`;
      expect(differences(k.figures, balmer.figures(look, k.claims as balmer.Element[])), words).toEqual([]);
      expect(differences(k.lines, balmer.lightLines(look)), words).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start: balmer.Look = { light: "hydrogen", riddle: 0, sharp_nm: 0.1, upper: 3, lower: 2 };
    const refused = (change: Partial<balmer.Look>) => () => balmer.figures({ ...start, ...change }, []);
    expect(refused({ light: "moon" as balmer.Light })).toThrow(/the light is one of/);
    expect(refused({ riddle: 8 })).toThrow(/8 riddle lamps/);
    expect(refused({ sharp_nm: 0.01 })).toThrow(/nm apart/);
    expect(refused({ sharp_nm: Number.NaN })).toThrow(/nm apart/);
    expect(refused({ lower: 5, upper: 6 })).toThrow(/ends on the steps/);
    expect(refused({ upper: 2 })).toThrow(/starts above/);
    expect(refused({ upper: 21 })).toThrow(/at most from 20/);
  });
});

describe("light knocks electrons out's port (photoeffect)", () => {
  const c = cases.photoeffect;

  it("has the engine's metals, lamps and Millikan's readings", () => {
    expectEngineConstants([photoeffect], c.constants);
    const taken = c.millikan.map(([reading]) => [reading, photoeffect.millikanV(reading)]);
    expect(differences(c.millikan, taken)).toEqual([]);
  });

  it("frees and brakes electrons as the engine does", () => {
    for (const { tube, figures, stop_v } of c.tubes) {
      expect(differences(figures, photoeffect.figures(tube)), JSON.stringify(tube)).toEqual([]);
      expect(close(photoeffect.stopV(tube.work_ev, tube.wavelength_nm), stop_v)).toBe(true);
    }
  });

  it("flies the picture's electrons as the engine does", () => {
    for (const { energy_ev, brake_v, flight, places } of c.flights) {
      expect(close(photoeffect.flight(energy_ev, brake_v), flight)).toBe(true);
      const flown = places.map(([clock]) => [clock, photoeffect.place(energy_ev, brake_v, clock)]);
      expect(differences(places, flown)).toEqual([]);
    }
    const leaves = c.leaves.map(([most, u]) => [most, u, photoeffect.leavesWithEv(most, u)]);
    expect(differences(c.leaves, leaves)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: photoeffect.Tube = { work_ev: 4.3, wavelength_nm: 650, power_mw: 100, brake_v: 0 };
    expect(() => photoeffect.figures({ ...page, work_ev: 0.5 })).toThrow(/the work function is 1 to 12 eV/);
    expect(() => photoeffect.figures({ ...page, wavelength_nm: Number.NaN })).toThrow(/100 to 1000 nm/);
    expect(() => photoeffect.figures({ ...page, power_mw: 0 })).toThrow(/a nanowatt to ten watts/);
    expect(() => photoeffect.figures({ ...page, brake_v: -1 })).toThrow(/naught to 20 V/);
    expect(() => photoeffect.leavesWithEv(1, 1.1)).toThrow(/a chance/);
    expect(() => photoeffect.flight(0, 1)).toThrow(/some energy/);
  });
});

describe("the shot that came back's port (goldfoil)", () => {
  const c = cases.goldfoil;
  const name = (shot: object) => JSON.stringify(shot);

  it("has the engine's metals, counts and bounds, its hill, its law and its fit", () => {
    expectEngineConstants([goldfoil], c.constants);
    expect(
      differences(
        c.hills,
        c.hills.map(([r]) => [r, goldfoil.potentialMev(r, 79, 44)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.laws,
        c.laws.map(([angle]) => [angle, goldfoil.law(angle)]),
      ),
    ).toEqual([]);
    expect(differences(c.scales, [goldfoil.measuredScale(1), goldfoil.measuredScale(2)])).toEqual([]);
  });

  it("turns every shot as the engine does, by the closed angles and along the stepped path", () => {
    for (const k of c.shots) {
      const shot = k.shot as goldfoil.Shot;
      // An angle of a millionth of a degree is a difference of two right angles: held on their scale.
      const { angle_deg, ...rest } = goldfoil.figures(shot);
      expect(differences({ ...k.figures, angle_deg: 0 }, { ...rest, angle_deg: 0 }), name(shot)).toEqual([]);
      expect(close(angle_deg, k.figures.angle_deg, 1), name(shot)).toBe(true);
      const path = goldfoil.track(shot);
      expect(path.points, name(shot)).toHaveLength(k.steps);
      expect(close(path.nearest_fm, k.nearest_fm, 1), name(shot)).toBe(true);
      expect(close(path.deflection_deg, k.deflection_deg, 1), name(shot)).toBe(true);
      const thinned = path.points.filter((_, i) => i % 100 === 0);
      thinned.forEach((point, i) =>
        point.forEach((v, axis) => expect(close(v, k.points[i][axis], goldfoil.START_FM), name(shot)).toBe(true)),
      );
    }
  });

  it("draws the engine's bursts", () => {
    for (const { shot, shots, seed, turned } of c.bursts) {
      expect(differences(turned, goldfoil.burst(shot as goldfoil.Shot, shots, seed)), name(shot)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.shots[0].shot as goldfoil.Shot;
    const refused = (change: Partial<goldfoil.Shot>) => () => goldfoil.figures({ ...page, ...change });
    expect(refused({ element: "lead" as goldfoil.Metal })).toThrow(/gold, silver or copper/);
    expect(refused({ charge: "shell" as goldfoil.Charge })).toThrow(/a ball or the whole atom/);
    expect(refused({ energy_mev: Number.NaN })).toThrow(/4 to 9 MeV/);
    expect(refused({ aim_fm: -201 })).toThrow(/200 fm beside/);
    expect(refused({ ball_fm: 5 })).toThrow(/10 to 200 fm/);
    expect(refused({ leaf_um: 2 })).toThrow(/0.05 to 1 µm/);
    for (const shots of [0, 1.5, goldfoil.MOST_SHOTS + 1])
      expect(() => goldfoil.burst(page, shots, 1)).toThrow(/a burst has/);
    for (const seed of [-1, 2 ** 32, 0.5]) expect(() => goldfoil.burst(page, 1, seed)).toThrow(/32 bits/);
    expect(() => goldfoil.potentialMev(-1, 79, 7)).toThrow(/a place is/);
  });
});

describe("the port of bread from the air (ammonia)", () => {
  const c = cases.ammonia;

  it("has the engine's constants and the measured shares", () => {
    expectEngineConstants([ammonia], c.constants);
    expect(ammonia.MEASURED).toEqual(c.measured);
  });

  it("gives the engine's figures for every plant", () => {
    for (const { plant, figures } of c.plants) expect(differences(figures, ammonia.figures(plant))).toEqual([]);
  });

  it("takes the gas to its equilibrium as the engine does", () => {
    for (const { plant, passage, after } of c.plants) {
      const way = ammonia.passage(plant.celsius, plant.atm);
      expect(differences(passage, way)).toEqual([]);
      const here = after.map(([time]) => {
        const turned = ammonia.conversionAfter(way, time);
        return [time, turned, ammonia.fallApart(way, turned)];
      });
      expect(differences(after, here)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = { celsius: 350, atm: 200, contact_s: 0.2 };
    for (const celsius of [299, 701, NaN]) expect(() => ammonia.figures({ ...page, celsius })).toThrow(/the iron is/);
    for (const atm of [0.5, 1001]) expect(() => ammonia.figures({ ...page, atm })).toThrow(/the pressure is/);
    for (const contact_s of [0, 101]) expect(() => ammonia.figures({ ...page, contact_s })).toThrow(/contact time/);
    const way = ammonia.passage(450, 200);
    expect(() => ammonia.conversionAfter(way, -1)).toThrow(/over the iron for/);
    expect(() => ammonia.fallApart(way, 0.99)).toThrow(/to its equilibrium/);
  });
});

describe("the port of the gas in the cellar (radon)", () => {
  const c = cases.radon;

  it("has the engine's constants", () => {
    expectEngineConstants([radon], c.constants);
  });

  it("gives the engine's air for every cellar, from outdoor air and from another", () => {
    for (const one of c.cellars) {
      const cellar = one.cellar as radon.Cellar;
      const name = JSON.stringify(cellar);
      expect(differences(one.figures, radon.reading(cellar, radon.start(cellar))), name).toEqual([]);
      expect(differences(one.steady, radon.steady(cellar)), name).toEqual([]);
      const later = [0, 0.2, 5, 100].map((h) => radon.after(cellar, c.air as unknown as radon.Air, h));
      expect(differences(one.after, later), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: radon.Cellar = { inflow_bq_m3_h: 46, air_per_h: 0.1, days: 0 };
    const refused = (change: Partial<radon.Cellar>) => () => radon.start({ ...page, ...change });
    for (const inflow_bq_m3_h of [-1, 1001, NaN]) expect(refused({ inflow_bq_m3_h })).toThrow(/the inflow is/);
    expect(refused({ air_per_h: 20.5 })).toThrow(/the air changes/);
    expect(refused({ days: 3651 })).toThrow(/the days are/);
    expect(() => radon.after(page, radon.FRESH, -1)).toThrow(/the hours are not negative/);
  });
});

describe("the port of the bottle that fizzes (soda)", () => {
  const c = cases.soda;

  it("has the engine's constants", () => {
    expectEngineConstants([soda], c.constants);
  });

  it("gives the engine's figures and turn of the cap for every bottle", () => {
    for (const one of c.bottles) {
      const bottle = one.bottle as soda.Bottle;
      expect(differences(one.figures, soda.figures(bottle)), JSON.stringify(bottle)).toEqual([]);
      expect(differences(one.turned, soda.turned(bottle)), JSON.stringify(bottle)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: soda.Bottle = { celsius: 20, grams_l: 7, litres: 1, germs: "scratch", cap: "new", time_s: 0 };
    const refused = (change: Partial<soda.Bottle>) => () => soda.figures({ ...page, ...change });
    expect(refused({ germs: "sand" as soda.GermKind })).toThrow(/the germs are one of/);
    expect(refused({ cap: "lost" as soda.Cap })).toThrow(/the cap is one of/);
    for (const celsius of [-1, 46, NaN]) expect(refused({ celsius })).toThrow(/0 to 45 °C/);
    for (const grams_l of [-1, 9.1]) expect(refused({ grams_l })).toThrow(/grams in a litre/);
    expect(refused({ litres: 0.05, cap: "open" })).toThrow(/litres/);
    expect(refused({ litres: 0.5 })).toThrow(/a new bottle is full/);
    expect(refused({ time_s: 43201 })).toThrow(/seconds/);
  });
});

describe("the port of the egg that grows in water (osmosis)", () => {
  const c = cases.osmosis;

  it("has the engine's constants", () => {
    expectEngineConstants([osmosis], c.constants);
  });

  it("gives the engine's figures and course for every glass", () => {
    for (const one of c.baths) {
      const bath = one.bath as osmosis.Bath;
      expect(differences(one.figures, osmosis.figures(bath)), JSON.stringify(bath)).toEqual([]);
      expect(
        differences(
          one.points,
          osmosis.run(bath).points.filter((_, i) => i % 25 === 0),
        ),
      ).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: osmosis.Bath = { cell: "egg", solute: "salt", grams_l: 0, celsius: 20, time_s: 0 };
    const refused = (change: Partial<osmosis.Bath>) => () => osmosis.figures({ ...page, ...change });
    expect(refused({ cell: "frog" as osmosis.CellKind })).toThrow(/the cell is one of/);
    expect(refused({ solute: "syrup" as osmosis.Solute })).toThrow(/the water holds one of/);
    for (const grams_l of [-1, 121, NaN]) expect(refused({ grams_l })).toThrow(/grams in a litre/);
    for (const celsius of [-1, 41]) expect(refused({ celsius })).toThrow(/0 to 40 °C/);
    expect(refused({ time_s: 172801 })).toThrow(/seconds/);
  });
});

describe("two liquids boiled apart's port (still)", () => {
  const c = cases.still;

  it("has the engine's constants and the measured pairs", () => {
    expectEngineConstants([still], c.constants);
  });

  it("boils every setting as the engine does, and both curves", () => {
    for (const one of c.settings) {
      const setting = one.still as still.Still;
      expect(differences(one.figures, still.figures(setting)), JSON.stringify(setting)).toEqual([]);
    }
    const curves = c.curves.map(([pair, w]) => {
      const at = [pair as still.Pair, w as number] as const;
      return [...at, still.ease(...at), still.vapourPct(...at)];
    });
    expect(differences(c.curves, curves)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: still.Still = { pair: "spirit", start_pct: 10, times: 0 };
    const refused = (change: Partial<still.Still>) => () => still.figures({ ...page, ...change });
    expect(refused({ pair: "oil" as still.Pair })).toThrow(/the pair is/);
    for (const start_pct of [0, 100, NaN]) expect(refused({ start_pct })).toThrow(/the pot holds/);
    for (const times of [-1, 1.5, 21]) expect(refused({ times })).toThrow(/a whole number of times/);
    expect(() => still.ease("spirit", 101)).toThrow(/a share is/);
  });
});

describe("the drop that turns it all's port (titration)", () => {
  const c = cases.titration;

  it("has the engine's constants", () => {
    expectEngineConstants([titration], c.constants);
  });

  it("gives the engine's figures for every flask", () => {
    for (const one of c.flasks) {
      const flask = one.flask as titration.Flask;
      expect(titration.mostDrops(flask)).toBe(one.most);
      expect(differences(one.figures, titration.figures(flask)), JSON.stringify(flask)).toEqual([]);
      const ph = one.ph.map(([n]) => [n, titration.phAfter(flask, n)]);
      expect(differences(one.ph, ph)).toEqual([]);
    }
    const shares = c.shares.map(([dye, ph]) => [dye, ph, titration.share(dye as titration.Indicator, ph as number)]);
    expect(differences(c.shares, shares)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: titration.Flask = {
      acid: "hydrochloric",
      indicator: "phenolphthalein",
      strength_mol_l: 0.1,
      flask_ml: 25,
      drops: 0,
    };
    const refused = (change: Partial<titration.Flask>) => () => titration.figures({ ...page, ...change });
    expect(refused({ acid: "citric" as titration.Acid })).toThrow(/the acid is/);
    expect(refused({ indicator: "litmus" as titration.Indicator })).toThrow(/the indicator is/);
    for (const strength_mol_l of [0, 0.3, NaN]) expect(refused({ strength_mol_l })).toThrow(/the solutions are/);
    for (const flask_ml of [4, 51]) expect(refused({ flask_ml })).toThrow(/the flask holds/);
    for (const drops of [-1, 0.5, 1001]) expect(refused({ drops })).toThrow(/the drops are whole/);
    expect(() => titration.share("litmus" as titration.Indicator, 7)).toThrow(/the indicator is/);
    expect(() => titration.share("phenolphthalein", NaN)).toThrow(/a pH is a number/);
  });
});

describe("the port of cold slows the glow (glowstick)", () => {
  const c = cases.glowstick;

  it("has the engine's constants and the measured light", () => {
    expectEngineConstants([glowstick], c.constants);
    expect(glowstick.MEASURED).toEqual(c.measured);
  });

  it("gives the engine's figures for every pair of sticks, at every minute", () => {
    for (const { sticks, figures } of c.sticks) {
      const here = figures.map(([minutes]) => [minutes, glowstick.figures(sticks, minutes as number)]);
      expect(differences(figures, here), JSON.stringify(sticks)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = { left_c: 0, right_c: 60, energy_kj: 56.4 };
    for (const left_c of [-1, 71, NaN]) expect(() => glowstick.figures({ ...page, left_c }, 0)).toThrow(/water is/);
    for (const energy_kj of [19, 121]) expect(() => glowstick.figures({ ...page, energy_kj }, 0)).toThrow(/energy is/);
    expect(() => glowstick.figures(page, -1)).toThrow(/from the snap on/);
  });
});

describe("where the wax goes' port (candle)", () => {
  const c = cases.candle;

  it("has the engine's constants", () => {
    expectEngineConstants([candle], c.constants);
  });

  it("gives the engine's figures for every candle", () => {
    for (const one of c.candles) {
      const setup = one.candle as candle.Candle;
      expect(differences(one.figures, candle.figures(setup)), JSON.stringify(setup)).toEqual([]);
    }
    const grams = c.grams.map(([wax]) => [wax, candle.perGram(wax as candle.Wax)]);
    expect(differences(c.grams, grams)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: candle.Candle = {
      wax: "paraffin",
      way: "open",
      rate_g_h: 6.3,
      candle_g: 50,
      glass_l: 3,
      limit_pct: 14,
      time_s: 0,
    };
    const refused = (change: Partial<candle.Candle>) => () => candle.figures({ ...page, ...change });
    expect(refused({ wax: "tallow" as candle.Wax })).toThrow(/the wax is/);
    expect(refused({ way: "under water" as candle.Way })).toThrow(/burns open, caught or closed/);
    for (const rate_g_h of [1, 9, NaN]) expect(refused({ rate_g_h })).toThrow(/wax an hour/);
    for (const candle_g of [5, 101]) expect(refused({ candle_g })).toThrow(/the candle weighs/);
    for (const glass_l of [0, 21]) expect(refused({ glass_l })).toThrow(/the glass holds/);
    for (const limit_pct of [9, 18]) expect(refused({ limit_pct })).toThrow(/the flame goes out/);
    for (const time_s of [-1, 1e6]) expect(refused({ time_s })).toThrow(/the time is/);
    expect(() => candle.perGram("tallow" as candle.Wax)).toThrow(/the wax is/);
  });
});

describe("the colour from the size's port (quantumdot)", () => {
  const c = cases.quantumdot;

  it("has the engine's gap, vials and samples", () => {
    expectEngineConstants([quantumdot], c.constants);
  });

  it("gives every grain the engine's colour, box and atoms", () => {
    for (const { grain, figures } of c.grains) {
      expect(differences(figures, quantumdot.figures(grain)), JSON.stringify(grain)).toEqual([]);
      expect(close(quantumdot.measuredNm(grain.size_nm), figures.wavelength_nm)).toBe(true);
      expect(close(quantumdot.boxEv(grain.size_nm), figures.box_ev)).toBe(true);
      expect(close(quantumdot.quantumEv(figures.wavelength_nm), figures.quantum_ev)).toBe(true);
    }
  });

  it("has the engine's levels and round waves", () => {
    const levels = c.levels.map(([size, n]) => [size, n, quantumdot.electronEv(size, n)]);
    expect(differences(c.levels, levels)).toEqual([]);
    const waves = c.waves.map(([part, n]) => [part, n, quantumdot.wave(part, n)]);
    expect(differences(c.waves, waves)).toEqual([]);
  });

  it("refuses the grains the engine refuses", () => {
    for (const size_nm of [1.5, 10.1, Number.NaN]) {
      expect(() => quantumdot.figures({ size_nm })).toThrow(/a grain is 1\.6 to 10 nm across/);
    }
  });
});

describe("the two coins' port (entangled)", () => {
  const c = cases.entangled;
  const name = (game: object) => JSON.stringify(game);

  it("has the engine's plans, cards, bounds and laboratories, and its two curves", () => {
    expectEngineConstants([entangled], c.constants, ["DELFT_ROUNDS", "DELFT_WON", "TELL_ERRORS"]);
    expect(c.plan_wins.map(([plan]) => [plan, entangled.planWins(String(plan))])).toEqual(c.plan_wins);
    const same = c.same.map(([deg]) => [deg, entangled.sameChance(deg), entangled.noteSame(deg)]);
    expect(differences(c.same, same)).toEqual([]);
    const labs = c.labs.map(([lab]) => [lab, ...entangled.labWin(lab as entangled.Lab)]);
    expect(differences(c.labs, labs)).toEqual([]);
  });

  it("gives every game the engine's figures", () => {
    for (const { game, figures } of c.games) {
      // The signal is a difference of two halves, naught but for their last bits: held on their scale.
      const { signal, ...rest } = entangled.figures(game as entangled.Game);
      expect(differences({ ...figures, signal: 0 }, { ...rest, signal: 0 }), name(game)).toEqual([]);
      expect(close(signal, figures.signal, 1), name(game)).toBe(true);
    }
  });

  it("plays the engine's rounds and gives the best plan its luck", () => {
    for (const { game, seed, rounds, tally, last } of c.played) {
      const counted = entangled.tally(game as entangled.Game, seed, rounds);
      expect({ ...counted, running: counted.running.filter((_, i) => i % 97 === 0) }, name(game)).toEqual(tally);
      expect(entangled.roundAt(game as entangled.Game, seed, rounds - 1), name(game)).toEqual(last);
    }
    expect(
      differences(
        c.luck,
        c.luck.map(([won, rounds]) => [won, rounds, entangled.luck(won, rounds)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.games[0].game as entangled.Game;
    const refused = (change: Partial<entangled.Game>) => () => entangled.figures({ ...page, ...change });
    expect(refused({ partners: "phone" as entangled.Game["partners"] })).toThrow(/a plan or a pair/);
    expect(refused({ plan: "HHH" })).toThrow(/four coins/);
    expect(() => entangled.planWins("XXXX")).toThrow(/four coins/);
    for (const angle of [91, NaN]) expect(refused({ left_star_deg: angle })).toThrow(/a filter stands/);
    expect(refused({ purity: 1.1 })).toThrow(/a share, 0 to 1/);
    expect(() => entangled.noteSame(91)).toThrow(/degrees apart/);
    expect(() => entangled.roundAt(page, 1, 10_000)).toThrow(/a round is/);
    expect(() => entangled.tally(page, -1, 1)).toThrow(/a seed is/);
    expect(() => entangled.tally(page, 1, 10_001)).toThrow(/the rounds is/);
    expect(() => entangled.luck(5, 4)).toThrow(/the rounds won/);
  });
});

describe("up or down, never between's port (spin)", () => {
  const c = cases.spin;
  const name = (setup: object) => JSON.stringify(setup);

  it("has the engine's constants, its chance over the angle and its cover of the plate", () => {
    expectEngineConstants([spin], c.constants);
    for (const [a, b, share] of c.turns) expect(close(spin.upShare(a, b), share, 1)).toBe(true);
    for (const [kind, place, gradient, thick] of c.densities) {
      const here = spin.density(kind as spin.Kind, place as number, gradient as number, 1000);
      expect(close(here, thick as number, 1), `${kind} ${place} ${gradient}`).toBe(true);
    }
  });

  it("sends every atom where the engine sends it, with the engine's figures", () => {
    for (const k of c.setups) {
      const setup = k.setup as spin.Setup;
      expect(differences(k.figures, spin.figures(setup)), name(setup)).toEqual([]);
      expect(differences(k.flights, spin.burst(setup, 40, k.seed)), name(setup)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as spin.Setup;
    const refused = (change: Partial<spin.Setup>) => () => spin.figures({ ...page, ...change });
    expect(refused({ magnets: 4 })).toThrow(/1 to 3 magnets/);
    expect(refused({ second_deg: 181 })).toThrow(/0 to 180 degrees/);
    expect(refused({ first_deg: Number.NaN })).toThrow(/0 to 180 degrees/);
    expect(refused({ kind: "waves" as spin.Kind })).toThrow(/of atoms or of arrows/);
    expect(refused({ kind: "arrows", magnets: 2 })).toThrow(/one magnet only/);
    expect(refused({ gradient_t_cm: 21 })).toThrow(/0 to 20 T\/cm/);
    expect(refused({ oven_c: 900 })).toThrow(/970 to 1300 °C/);
    for (const atoms of [0, 1.5, spin.MOST_ATOMS + 1]) expect(() => spin.burst(page, atoms, 1)).toThrow(/a burst has/);
    for (const seed of [-1, 2 ** 32, 0.5]) expect(() => spin.burst(page, 1, seed)).toThrow(/32 bits/);
  });
});

describe("why salt melts ice's port (saltice)", () => {
  const c = cases.saltice;

  it("has the engine's constants", () => {
    expectEngineConstants([saltice], c.constants);
  });

  it("brings the glass to rest where the engine does, with its figures", () => {
    for (const { mix, figures } of c.mixes) {
      expect(differences(figures, saltice.figures(mix)), JSON.stringify(mix)).toEqual([]);
    }
  });

  it("gives the engine's straight line and its ice on the road", () => {
    expect(
      differences(
        c.line,
        c.line.map(([percent]) => [percent, saltice.lineC(percent)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.road,
        c.road.map(([celsius]) => [celsius, saltice.icePerSalt(celsius)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = { ice_c: 0, salt_g: 5, heat_kj: 0 };
    for (const ice_c of [-25.1, 0.1, NaN]) expect(() => saltice.figures({ ...page, ice_c })).toThrow(/the ice is/);
    for (const salt_g of [-1, 41]) expect(() => saltice.figures({ ...page, salt_g })).toThrow(/the salt is/);
    for (const heat_kj of [-1, 46]) expect(() => saltice.figures({ ...page, heat_kj })).toThrow(/the heat is/);
    for (const percent of [-1, 100]) expect(() => saltice.lineC(percent)).toThrow(/a share of salt/);
    for (const celsius of [0, -21.2]) expect(() => saltice.icePerSalt(celsius)).toThrow(/at rest/);
  });
});

describe("the port of balls that order themselves (packing)", () => {
  const c = cases.packing;
  const laid = {
    squares: packing.inSquares(),
    rows: packing.inRows(),
    gap: packing.without(packing.inRows(), 88),
  };
  const shareAfter = (fade_s: number, seed: number) =>
    Math.round(100 * packing.look(packing.attempt({ strength: c.attempts_strength, fade_s, seed })).six_share);

  it("has the engine's constants and its attempts", () => {
    expectEngineConstants([packing], c.constants);
    expect(packing.ATTEMPTS).toEqual(c.attempts);
  });

  it("lays the balls by hand and reads them as the engine does", () => {
    for (const start of ["squares", "rows", "gap"] as const) {
      expect(differences(c.laid[start].places, laid[start])).toEqual([]);
      expect(differences(c.laid[start].look, packing.look(laid[start]))).toEqual([]);
    }
  });

  it("shakes every ball to the engine's place", () => {
    for (const { start, strength, seed, sweeps, places, look } of c.runs) {
      const tray = new packing.Tray(laid[start as keyof typeof laid], seed);
      for (let k = 0; k < sweeps; k += 1) tray.sweep(strength);
      expect(differences(places, tray.places())).toEqual([]);
      expect(differences(look, packing.look(tray.places()))).toEqual([]);
    }
  });

  it("lets the strength fall as the engine does", () => {
    for (const { shake, plan, strengths } of c.shakes) {
      expect(packing.plan(shake)).toBe(plan);
      expect(
        differences(
          strengths,
          strengths.map(([sweep]) => [sweep, packing.strengthAt(shake, sweep)]),
        ),
      ).toEqual([]);
    }
  });

  it("ends the attempts the page draws where the engine's list has them, slow ones as one large grain", () => {
    for (const [fade, seeds] of [
      [0, [1, 8, 20]],
      [1, [2]],
      [2, [3]],
      [4, [15]],
    ] as const) {
      const listed = c.attempts[`${fade}`];
      for (const seed of seeds) expect(shareAfter(fade, seed)).toBe(listed[seed - 1]);
    }
    const slow = packing.look(packing.attempt({ strength: c.attempts_strength, fade_s: 8, seed: 10 }));
    expect(Math.round(100 * slow.six_share)).toBe(c.attempts["8"][9]);
    expect(slow.grains).toEqual([slow.with_six]);
  });

  it("leaves mostly one grain after a slow fade and always several after a sudden stop", () => {
    const grains = (fade_s: number, seed: number) =>
      packing.look(packing.attempt({ strength: c.attempts_strength, fade_s, seed })).grains.length;
    const seeds = [1, 2, 3, 4, 5];
    for (const seed of seeds) expect(grains(0, seed), `seed ${seed}`).toBeGreaterThan(1);
    expect(seeds.filter((seed) => grains(8, seed) === 1).length).toBeGreaterThan(2);
  }, 180_000);

  it("refuses what the engine refuses", () => {
    const page = { strength: 2, fade_s: 0, seed: 15 };
    for (const strength of [0.05, 4.1, NaN]) expect(() => packing.plan({ ...page, strength })).toThrow(/strength/);
    for (const fade_s of [-1, 10.5]) expect(() => packing.plan({ ...page, fade_s })).toThrow(/fades/);
    for (const seed of [-1, 0.5]) expect(() => packing.plan({ ...page, seed })).toThrow(/seed/);
    expect(() => packing.without(laid.rows, 195)).toThrow(/no such ball/);
    const few = laid.rows.slice(0, packing.BALLS - packing.MOST_OUT);
    expect(() => packing.without(few, 0)).toThrow(/at most/);
  });
});

describe("the eavesdropper who gives herself away's port (photonkey)", () => {
  const c = cases.photonkey;
  const page = c.setups[0].setup as photonkey.Setup;

  it("has the engine's constants, its spoiled bits and what is left of the key", () => {
    expectEngineConstants([photonkey], c.constants);
    for (const [error, left] of c.left) expect(close(photonkey.keyLeft(error), left, 1)).toBe(true);
    for (const [angle, plus, cross] of c.spoiled) {
      expect(differences([plus, cross], [...photonkey.spoiled(angle)]), `${angle}`).toEqual([]);
    }
  });

  it("sends every photon as the engine sends it, by itself and by hand, with the engine's figures", () => {
    for (const k of c.setups) {
      const setup = k.setup as photonkey.Setup;
      const name = JSON.stringify(setup);
      const flashes = k.flashes.map((_, i) =>
        photonkey.flash(setup, k.seed, i, i >= 24 ? photonkey.CHOICES[i % 4] : undefined),
      );
      expect(differences(k.flashes, flashes), name).toEqual([]);
      expect(differences(k.tally, photonkey.tally(setup, flashes)), name).toEqual([]);
      expect(differences(k.figures, photonkey.figures(setup)), name).toEqual([]);
    }
    expect(differences(c.far, photonkey.flash(page, 182, photonkey.MOST_FLASHES - 1))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<photonkey.Setup>) => () => photonkey.figures({ ...page, ...change });
    expect(refused({ read_pct: Number.NaN })).toThrow(/0 to 100 %/);
    expect(refused({ filter: "die" as photonkey.Filter })).toThrow(/coin or fixed/);
    expect(refused({ filter_deg: 46 })).toThrow(/0 to 45 degrees/);
    expect(refused({ noise_pct: 16 })).toThrow(/0 to 15 %/);
    for (const compared of [4, 81, 20.5]) expect(refused({ compared })).toThrow(/5 to 80 bits/);
    for (const seed of [-1, 2 ** 32, 0.5]) expect(() => photonkey.flash(page, seed, 0)).toThrow(/32 bits/);
    for (const index of [-1, 0.5, photonkey.MOST_FLASHES]) {
      expect(() => photonkey.flash(page, 1, index)).toThrow(/has a number/);
    }
    expect(() => photonkey.flash(page, 1, 0, "sideways" as photonkey.Choice)).toThrow(/upright, slanted/);
  });
});

describe("light that makes light's port (laser)", () => {
  const c = cases.laser;

  it("has the engine's constants and steady state", () => {
    expectEngineConstants([laser], c.constants);
    for (const { laser: set, figures } of c.settings) {
      expect(differences(figures, laser.figures(set)), JSON.stringify(set)).toEqual([]);
    }
  });

  it("counts a mode's photons as the engine does", () => {
    expect(
      differences(
        c.over,
        c.over.map(([r, b]) => [r, b, laser.photonsOver(r, b)]),
      ),
    ).toEqual([]);
    expect(
      differences(
        c.lamps,
        c.lamps.map(([k, nm]) => [k, nm, laser.lampPhotons(k, nm)]),
      ),
    ).toEqual([]);
  });

  it("plays the engine's box, photon by photon", () => {
    let box = laser.dark(c.seed);
    let at = 0;
    for (const seen of c.run) {
      for (; at < seen.step; at++) box = laser.step(box, seen.laser);
      expect(differences(seen.box, box), `step ${seen.step}`).toEqual([]);
    }
    expect(at).toBe(1200);
  });

  it("refuses what the engine refuses", () => {
    expect(() => laser.figures({ pump: 3.1, mirror: 0.5 })).toThrow(/naught to 3 times/);
    expect(() => laser.figures({ pump: Number.NaN, mirror: 0.5 })).toThrow(/naught to 3 times/);
    expect(() => laser.figures({ pump: 1, mirror: 1 })).toThrow(/0.01 to 0.95/);
    expect(() => laser.photonsOver(-1, 0.1)).toThrow(/a pump/);
    expect(() => laser.photonsOver(1, 0)).toThrow(/a share/);
    expect(() => laser.lampPhotons(0, 600)).toThrow(/a temperature/);
    expect(() => laser.dark(-1)).toThrow(/a seed/);
  });
});

describe("the black pen drawn apart's port (chromatography)", () => {
  const c = cases.chromatography;

  it("has the engine's constants", () => {
    expectEngineConstants([chromatography], c.constants);
  });

  it("gives the engine's figures for every strip", () => {
    for (const { strip, figures } of c.strips) {
      const here = chromatography.figures(strip as chromatography.Strip);
      expect(differences(figures, here), JSON.stringify(strip)).toEqual([]);
    }
  });

  it("draws the engine's molecules, one by one", () => {
    for (const { strip, lane, seed, molecules } of c.lots) {
      const here = chromatography.drawn(strip as chromatography.Strip, lane, seed).filter((_, i) => i % 10 === 0);
      expect(differences(molecules, here), `${JSON.stringify(strip)} ${lane} ${seed}`).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: chromatography.Strip = { pen: "black", time_min: 0, hold: 1, step_mm: 0.5, stroke_mm: 2 };
    const refused = (change: Partial<chromatography.Strip>) => () => chromatography.figures({ ...page, ...change });
    expect(refused({ pen: "gold" as chromatography.Pen })).toThrow(/the pen is one/);
    for (const time_min of [-1, 41, NaN]) expect(refused({ time_min })).toThrow(/minutes in the water/);
    for (const hold of [0, 11]) expect(refused({ hold })).toThrow(/the paper's hold/);
    for (const step_mm of [0.1, 3]) expect(refused({ step_mm })).toThrow(/a piece of way/);
    for (const stroke_mm of [-1, 11]) expect(refused({ stroke_mm })).toThrow(/the stroke is/);
    for (const seed of [-1, 0.5, 2 ** 32]) expect(() => chromatography.drawn(page, 0, seed)).toThrow(/a seed is/);
  });
});

describe("the port of paper, sheet metal or lead (shielding)", () => {
  const c = cases.shielding;

  it("has the engine's sources, materials, laws and bounds", () => {
    expectEngineConstants([shielding], c.constants);
  });

  it("ends, thins out and halves the three rays as the engine does, and counts them alike", () => {
    for (const k of c.plates) {
      const plate = k.plate as shielding.Plate;
      const name = JSON.stringify(plate);
      expect(differences(k.figures, shielding.figures(plate)), name).toEqual([]);
      const shares = shielding.RAYS.map((ray) => shielding.share(ray, plate));
      expect(differences(k.shares, shares), name).toEqual([]);
      expect(
        shielding.RAYS.map((ray) => shielding.passed(ray, plate, 500, 7)),
        name,
      ).toEqual(k.passed);
    }
  });

  it("draws the engine's depths from any seed", () => {
    const at = [
      [0, 0],
      [1899, 1],
      [2 ** 32 - 1, 19_999],
    ];
    const drawn = at.map(([seed, k]) => shielding.RAYS.map((ray) => shielding.depthMm(ray, "lead", seed, k)));
    expect(differences(c.depths, drawn)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.plates[0].plate as shielding.Plate;
    const refused = (change: Partial<shielding.Plate>) => () => shielding.figures({ ...page, ...change });
    expect(refused({ material: "gold" as shielding.MaterialName })).toThrow(/a plate is of air/);
    for (const thickness_mm of [0.001, 1001, Number.NaN]) expect(refused({ thickness_mm })).toThrow(/a plate is 0.01/);
    for (const sent of [-1, 0.5, shielding.MOST_SENT + 1])
      expect(() => shielding.passed("beta", page, sent, 1)).toThrow(/rays of a kind/);
    for (const seed of [-1, 0.5, 2 ** 32]) expect(() => shielding.passed("beta", page, 1, seed)).toThrow(/32 bits/);
  });
});

describe("the port of how soap carries grease into water (soap)", () => {
  const c = cases.soap;

  it("has the engine's constants", () => {
    expectEngineConstants([soap], c.constants);
  });

  it("gives the engine's figures for every bath, and its limits", () => {
    for (const one of c.baths) {
      expect(differences(one.figures, soap.figures(one.bath)), JSON.stringify(one.bath)).toEqual([]);
    }
    expect(
      differences(
        c.limits,
        c.limits.map(([tail]) => [tail, soap.limitMmol(tail)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    for (const tail of [7, 17, 12.5, NaN]) expect(() => soap.figures({ tail, total_mmol: 1 })).toThrow(/8 to 16/);
    for (const total_mmol of [-0.1, 200.1, NaN]) {
      expect(() => soap.figures({ tail: 12, total_mmol })).toThrow(/0 to 200/);
    }
  });
});

describe("the port of the same formula in another shape (isomers)", () => {
  const c = cases.isomers;

  it("has the engine's bounds, its straight chains and the molecules it knows", () => {
    expectEngineConstants([isomers], c.constants);
    expect(isomers.STRAIGHT_C).toEqual(c.straight_c);
    expect(isomers.KNOWN).toEqual(c.known);
  });

  it("lays, names and measures every known molecule as the engine does", () => {
    for (const { isomer, laid, code, paths, pairs, estimate_c, boils_c } of c.looks) {
      const name = isomer as isomers.Isomer;
      const here = isomers.laid(name);
      expect(here, isomer).toEqual(laid);
      expect(isomers.code(here.skeleton)).toBe(code);
      expect(isomers.known(here.skeleton)).toBe(isomer);
      expect([isomers.pathNumber(here.skeleton), isomers.threeApart(here.skeleton)], isomer).toEqual([paths, pairs]);
      const warm = { estimate_c: isomers.estimateC(here.skeleton), boils_c: isomers.boilsC(name) };
      expect(differences({ estimate_c, boils_c }, warm), isomer).toEqual([]);
    }
  });

  it("knows every molecule the engine grows, and counts as it counts", () => {
    for (const [carbons, codes] of Object.entries(c.grown)) {
      const known = isomers.isomersOf(Number(carbons)).map((isomer) => isomers.code(isomers.laid(isomer).skeleton));
      expect(known.sort(), carbons).toEqual(codes);
    }
    expect(c.counts.map((_, k) => isomers.count(k + 1))).toEqual(c.counts);
  });

  it("refuses what the engine refuses", () => {
    expect(() => isomers.code([0])).toThrow(/joined to none/);
    expect(() => isomers.code([-1, 1])).toThrow(/an earlier one/);
    expect(() => isomers.code([-1, 0, 0, 0, 0, 0])).toThrow(/4 arms/);
    for (const carbons of [0, 2.5, 31]) expect(() => isomers.count(carbons)).toThrow(/counted are/);
    expect(() => isomers.known(Array.from({ length: 9 }, (_, k) => k - 1))).toThrow(/known are/);
  });
});

describe("the port of the bent water (molecules)", () => {
  const c = cases.molecules;
  const placesOf = (places: number[][]) => places as unknown as molecules.Vec3[];

  it("has the engine's bounds and its measured molecules", () => {
    expectEngineConstants([molecules], c.constants);
    expect(molecules.MEASURED).toEqual(c.measured);
  });

  it("throws the pairs where the engine does, and lets them fall as it does", () => {
    for (const { shell, seed, start, after, hardest, end, steps, look } of c.falls) {
      const weighed = molecules.weights(shell);
      let now = molecules.thrown(shell.bonds + shell.lone, seed);
      expect(differences(start, now)).toEqual([]);
      let pushed = 0;
      for (let k = 0; k < 40; k += 1) ({ places: now, hardest: pushed } = molecules.step(now, weighed));
      expect(differences({ after, hardest }, { after: now, hardest: pushed })).toEqual([]);
      const rest = molecules.settle(placesOf(start), weighed);
      expect(differences(end, rest.places)).toEqual([]);
      expect(rest.steps).toBe(steps);
      expect(differences(look, molecules.look(shell, rest.places))).toEqual([]);
    }
  });

  it("finds the engine's deepest valley", () => {
    for (const { shell, places } of c.deepest) {
      const found = molecules.deepest(shell);
      expect(differences(places, found.places), JSON.stringify(shell)).toEqual([]);
      expect(molecules.look(shell, found.places).deeper).toBe(false);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = { bonds: 2, lone: 2, push: 1.25 };
    for (const bonds of [1, 2.5, 7]) expect(() => molecules.weights({ ...page, bonds })).toThrow(/the bonds are/);
    for (const lone of [-1, 4]) expect(() => molecules.weights({ ...page, lone })).toThrow(/the lone pairs are/);
    expect(() => molecules.weights({ ...page, bonds: 5 })).toThrow(/at most 6 together/);
    for (const push of [0.9, 2.6, NaN]) expect(() => molecules.weights({ ...page, push })).toThrow(/the push/);
    expect(() => molecules.thrown(4, -1)).toThrow(/the seed/);
    expect(() => molecules.thrown(7, 1)).toThrow(/so many pairs/);
    expect(() => molecules.look(page, molecules.thrown(3, 1))).toThrow(/one place for every pair/);
  });
});

describe("the chain reaction on a leash's port (reactor)", () => {
  const c = cases.reactor;

  it("has the engine's constants and figures wherever the rods stand", () => {
    expectEngineConstants([reactor], c.constants);
    for (const { next_per_1000, figures } of c.figures) {
      expect(differences(figures, reactor.figures({ next_per_1000, mode: "late" })), `${next_per_1000}`).toEqual([]);
    }
  });

  it("runs the engine's chains, step by step, to both of the model's ends", () => {
    for (const legs of c.runs) {
      let state = reactor.even();
      for (const leg of legs) {
        state = reactor.advance(state, leg.chain as reactor.Chain, leg.steps);
        expect(differences(leg.state, state), JSON.stringify(leg.chain)).toEqual([]);
        expect(reactor.ended(state)).toBe(leg.ended);
      }
    }
    expect(c.runs.flat().filter((leg) => leg.ended)).toHaveLength(2);
  });

  it("refuses what the engine refuses", () => {
    for (const next_per_1000 of [979, 1011, NaN]) {
      expect(() => reactor.figures({ next_per_1000, mode: "late" })).toThrow(/980 to 1010/);
    }
    const chain: reactor.Chain = { next_per_1000: 1000, mode: "late" };
    expect(() => reactor.figures({ ...chain, mode: "cold" as reactor.Mode })).toThrow(/late, none, warm/);
    for (const steps of [-1, 1.5, 1_000_001]) {
      expect(() => reactor.advance(reactor.even(), chain, steps)).toThrow(/whole steps/);
    }
  });
});

describe("the ion trap's port (iontrap)", () => {
  const c = cases.iontrap;

  it("has the engine's ions, bounds, edge and start, and steps one flip as it does", () => {
    expectEngineConstants([iontrap], c.constants);
    for (const [q, trace] of c.traces) expect(close(iontrap.trace(q), trace), `${q}`).toBe(true);
  });

  it("gives every trap the engine's path and figures", () => {
    for (const { trap, figures, track } of c.traps) {
      const mine = trap as iontrap.Trap;
      expect(differences(figures, iontrap.figures(mine)), JSON.stringify(trap)).toEqual([]);
      const { step, x, y, hit } = iontrap.track(mine);
      const thin = (v: number[]) => v.filter((_, i) => i % 97 === 0);
      const path = { step, points: x.length, x: thin(x), y: thin(y), hit };
      expect(differences(track, path), JSON.stringify(trap)).toEqual([]);
    }
  });

  it("refuses the traps the engine refuses", () => {
    const trap: iontrap.Trap = { ion: "calcium", volts: 1600, mhz: 23.5, field: "flip" };
    for (const volts of [90, 3001, Number.NaN]) {
      expect(() => iontrap.track({ ...trap, volts })).toThrow(/the voltage is 100 to 3000 V/);
    }
    for (const mhz of [11, 41]) expect(() => iontrap.figures({ ...trap, mhz })).toThrow(/12 to 40 MHz/);
    expect(() => iontrap.figures({ ...trap, ion: "gold" as iontrap.Ion })).toThrow(/magnesium, calcium or barium/);
    expect(() => iontrap.figures({ ...trap, field: "off" as iontrap.Field })).toThrow(/flips or stands still/);
  });
});

describe("why the sun shines's port (binding)", () => {
  const c = cases.binding;

  it("has the engine's constants and its table of measured masses", () => {
    expectEngineConstants([binding, nuclideMasses], c.constants);
    expect(
      differences(
        c.bound,
        c.bound.map(([a]) => [a, binding.protons(a), binding.boundMev(a)]),
      ),
    ).toEqual([]);
  });

  it("joins and splits nuclei as the engine does", () => {
    for (const { nuclei, figures } of c.nuclei) {
      expect(differences(figures, binding.figures(nuclei as binding.Nuclei)), JSON.stringify(nuclei)).toEqual([]);
    }
    for (const [a, k, shares] of c.parts) expect(binding.parts(a as number, k as number)).toEqual(shares);
  });

  it("weighs the drop's five terms as the engine does", () => {
    for (const [a, z, drop] of c.drops) {
      expect(differences(drop, binding.drop(a as number, z as number)), `${a}, ${z}`).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const sun: binding.Nuclei = { nucleons: 4, pieces: 4, way: "join" };
    for (const nucleons of [3, 239, 4.5, Number.NaN]) {
      expect(() => binding.figures({ ...sun, nucleons })).toThrow(/4 to 238/);
    }
    for (const pieces of [1, 5]) expect(() => binding.figures({ ...sun, pieces })).toThrow(/2 to 4/);
    expect(() => binding.figures({ ...sun, way: "melt" as binding.Way })).toThrow(/joined or split/);
    expect(() => binding.drop(0, 0)).toThrow(/1 to 300/);
    expect(() => binding.drop(4, 5)).toThrow(/0 to 4/);
  });
});

describe("the port of a thread out of a beaker (polymer)", () => {
  const c = cases.polymer;

  it("has the engine's constants", () => {
    expectEngineConstants([polymer], c.constants);
  });

  it("gives the engine's figures for every batch, and its chains of every length", () => {
    for (const { batch, figures } of c.batches) {
      expect(differences(figures, polymer.figures(batch)), JSON.stringify(batch)).toEqual([]);
    }
    for (const [n, p, r, chains] of c.chains) expect(differences(chains, polymer.chains(n, p, r))).toEqual([]);
  });

  it("joins the same hands as the engine, draw by draw", () => {
    for (const { batch, joins, sizes, part_of } of c.beakers) {
      const beaker = polymer.run(batch);
      expect(beaker.joins.slice(-40), JSON.stringify(batch)).toEqual(joins);
      expect(beaker.sizes).toEqual(sizes);
      expect(beaker.part_of.filter((_, i) => i % 50 === 0)).toEqual(part_of);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: polymer.Batch = { progress: 0.9, balance: 1, branched: 0, seed: 1 };
    const refused = (change: Partial<polymer.Batch>) => () => polymer.run({ ...page, ...change });
    for (const progress of [-0.1, 1, NaN]) expect(refused({ progress })).toThrow(/the progress lies/);
    for (const balance of [0.49, 1.01]) expect(refused({ balance })).toThrow(/the balance lies/);
    for (const branched of [-0.1, 1.1]) expect(refused({ branched })).toThrow(/three-armed molecules/);
    for (const seed of [-1, 0.5, 2 ** 32]) expect(refused({ seed })).toThrow(/a seed is a whole number/);
  });
});

describe("the port of hydrogen's cloud (orbitals)", () => {
  const c = cases.orbitals;

  it("has the engine's constants, figures, chances and looks in every state", () => {
    expectEngineConstants([orbitals], c.constants, ["EXHIBIT_SEED"]);
    expect(c.states).toHaveLength(20);
    for (const { state, figures, bars, densities, looks } of c.states) {
      const name = JSON.stringify(state);
      expect(differences(figures, orbitals.figures(state)), name).toEqual([]);
      expect(differences(bars, orbitals.bars(state, 12)), name).toEqual([]);
      const here = densities.map(([r, cosine]) => [r, cosine, orbitals.density(state, r, cosine)]);
      expect(differences(densities, here), name).toEqual([]);
      expect(differences(looks.flat(), Array.from(orbitals.look(state, 1926, 3, 5))), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const ground = { n: 1, l: 0, m: 0 };
    expect(() => orbitals.figures({ ...ground, n: 1.5 })).toThrow(/whole/);
    expect(() => orbitals.figures({ ...ground, n: 5 })).toThrow(/step n is 1 to 4/);
    expect(() => orbitals.bars({ ...ground, l: 1 }, 5)).toThrow(/shape l/);
    expect(() => orbitals.look({ ...ground, m: 1 }, 1, 0, 1)).toThrow(/turning m/);
    expect(() => orbitals.look(ground, -1, 0, 1)).toThrow(/32 bits/);
    expect(() => orbitals.look(ground, 1, 0, 10_001)).toThrow(/10000 looks/);
  });
});

describe("the port of the finger in the field (touch)", () => {
  const c = cases.touch;
  const page: touch.Setup = {
    cover_mm: 1,
    glove_mm: 0,
    pitch_mm: 5,
    noise_ff: 5,
    threshold_pct: 50,
    seed: 1,
    read: "crossings",
  };

  it("reads every crossing and wire and finds the places as the engine does", () => {
    expectEngineConstants([touch], c.constants);
    for (const k of c.pictures) {
      const fingers = k.fingers as unknown as touch.Place[];
      const got = touch.figures(k.setup as touch.Setup, fingers, k.drop as unknown as touch.Place | null);
      expect(differences(k.figures, got), JSON.stringify(k.setup)).toEqual([]);
    }
    for (const [pitch, ends] of c.reaches) expect(differences(ends, touch.reach(pitch as number))).toEqual([]);
    for (const [glove, read, share] of c.gloves)
      expect(differences(share, touch.gloveShare(1, glove as number, 5, read as touch.Read))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<touch.Setup>) => () => touch.figures({ ...page, ...change }, [], null);
    expect(refused({ cover_mm: 0.2 })).toThrow(/0.3 to 3 mm/);
    expect(refused({ glove_mm: -1 })).toThrow(/at most 3 mm/);
    expect(refused({ pitch_mm: 11 })).toThrow(/4 to 10 mm/);
    expect(refused({ noise_ff: 51 })).toThrow(/at most 50 fF/);
    expect(refused({ threshold_pct: 5 })).toThrow(/10 to 90/);
    expect(refused({ seed: 1.5 })).toThrow(/whole number/);
    expect(() => touch.figures(page, [[2, 20]], null)).toThrow(/a mesh off the edge/);
  });
});

describe("the port of the thin shield (ozone)", () => {
  const c = cases.ozone;
  const page: ozone.Sky = { air: "real", chlorine_ppb: 3.24, sun_deg: 60 };

  it("balances, grows and shades the column as the engine does", () => {
    expectEngineConstants([ozone], c.constants);
    for (const k of c.skies) {
      const sky = k.sky as ozone.Sky;
      const name = JSON.stringify(sky);
      const settled = ozone.balance(sky);
      const clean = ozone.balance({ ...sky, chlorine_ppb: 0 });
      expect(differences(k.balance, settled), name).toEqual([]);
      expect(differences(k.figures, ozone.figures(sky)), name).toEqual([]);
      let grown = Array.from({ length: ozone.LAYERS }, () => 0);
      for (let n = 0; n < 10; n += 1) grown = ozone.step(sky, grown, k.days);
      expect(differences(k.grown, grown), name).toEqual([]);
      expect(differences(k.growing, ozone.figures(sky, settled, clean, grown)), name).toEqual([]);
    }
    for (const [nm, share] of c.passed) expect(differences(share, ozone.passed(nm, 300, 90))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const none = Array.from({ length: ozone.LAYERS }, () => 0);
    expect(() => ozone.balance({ ...page, air: "helium" as ozone.Air })).toThrow(/oxygen alone/);
    for (const chlorine_ppb of [-1, 21, NaN])
      expect(() => ozone.balance({ ...page, chlorine_ppb })).toThrow(/20 parts/);
    for (const sun_deg of [9, 91]) expect(() => ozone.balance({ ...page, sun_deg })).toThrow(/10 to 90/);
    expect(() => ozone.step(page, [1], 1)).toThrow(/60 layers/);
    for (const days of [0, 101]) expect(() => ozone.step(page, none, days)).toThrow(/at most 100 days/);
  });
});

describe("the port of Caesar's last breath (breath)", () => {
  const c = cases.breath;

  it("counts, draws and sorts the portions as the engine does", () => {
    expectEngineConstants([breath], c.constants);
    for (const one of c.mixes) {
      const mix = one.mix as breath.Mix;
      expect(differences(one.figures, breath.figures(mix)), JSON.stringify(mix)).toEqual([]);
      for (const { seed, takes, tally } of one.tallies) {
        expect(differences(tally, breath.tally(mix, seed, takes)), JSON.stringify(mix)).toEqual([]);
      }
    }
    for (const { mean, bars } of c.bars) expect(differences(bars, breath.bars(mean)), String(mean)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: breath.Mix = { into: "atmosphere", poured_l: 0.5, taken_l: 0.5 };
    expect(() => breath.figures({ ...page, into: "bath" as breath.Whole })).toThrow(/the lake or the sea/);
    for (const litres of [0, 3, NaN]) {
      expect(() => breath.figures({ ...page, poured_l: litres })).toThrow(/a portion is/);
      expect(() => breath.tally({ ...page, taken_l: litres }, 1, 1)).toThrow(/a portion is/);
    }
    for (const seed of [-1, 0.5, 2 ** 32]) expect(() => breath.tally(page, seed, 1)).toThrow(/32 bits/);
    for (const takes of [-1, 0.5, 3001]) expect(() => breath.tally(page, 1, takes)).toThrow(/portions are taken/);
  });
});

describe("scale in the kettle, stone in the cave's port (limescale)", () => {
  const c = cases.limescale;

  it("finds the engine's balance of the charges, in the rock, the cave and the kettle", () => {
    expectEngineConstants([limescale], c.constants);
    for (const [percent, celsius, water] of c.waters as [number, number, object][]) {
      expect(differences(water, limescale.saturated(percent, celsius)), `${percent} %, ${celsius} °C`).toEqual([]);
    }
    for (const one of c.ways)
      expect(differences(one.figures, limescale.figures(one.way)), JSON.stringify(one.way)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: limescale.Way = { soil_percent: 2, ground_c: 10, cave_percent: 0.1, kettle_c: 90 };
    const refused = (change: Partial<limescale.Way>) => () => limescale.figures({ ...page, ...change });
    for (const percent of [0.04, 10.1, NaN]) {
      expect(refused({ soil_percent: percent })).toThrow(/the air holds/);
      expect(refused({ cave_percent: percent })).toThrow(/the air holds/);
      expect(() => limescale.saturated(percent, 10)).toThrow(/the air holds/);
    }
    for (const ground_c of [-1, 26]) expect(refused({ ground_c })).toThrow(/the ground is/);
    for (const kettle_c of [24, 91]) expect(refused({ kettle_c })).toThrow(/the kettle is/);
    expect(() => limescale.saturated(1, 91)).toThrow(/the water is/);
  });
});

describe("the port of the oil one molecule thick (oilfilm)", () => {
  const c = cases.oilfilm;
  const page: oilfilm.Reading = { place: "dish", oil_nl: 10, read_m: 0.06, error: 0.05, slender: 1 };

  it("has the engine's places, its measured patches and the first colour", () => {
    expectEngineConstants([oilfilm], c.constants);
    expect(differences(c.places, oilfilm.PLACES)).toEqual([]);
  });

  it("gives the engine's figures for every reading, its patches and its heights", () => {
    for (const { reading, figures } of c.readings) {
      expect(differences(figures, oilfilm.figures(reading as oilfilm.Reading)), JSON.stringify(reading)).toEqual([]);
    }
    for (const [place, oil, width] of c.patches) {
      expect(oilfilm.patchM(place as oilfilm.PlaceName, oil as number)).toBeCloseTo(width as number, 9);
    }
    for (const [oil, width, height] of c.heights) expect(oilfilm.heightNm(oil, width)).toBeCloseTo(height, 9);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<oilfilm.Reading>) => () => oilfilm.figures({ ...page, ...change });
    expect(refused({ place: "sea" as oilfilm.PlaceName })).toThrow(/dish, the tub or the pond/);
    for (const oil_nl of [4, 61, NaN]) expect(refused({ oil_nl })).toThrow(/so much oil/);
    for (const read_m of [0.002, 0.31, NaN]) expect(refused({ read_m })).toThrow(/diameter read/);
    for (const error of [-0.01, 0.21]) expect(refused({ error })).toThrow(/at most a fifth/);
    for (const slender of [0.9, 6.1]) expect(refused({ slender })).toThrow(/1 to 6 times/);
  });
});

describe("the glowing body's port (glow)", () => {
  const c = cases.glow;
  const page: glow.Glow = { temperature_k: 1100, law: "planck" };

  it("keeps the engine's constants", () => {
    expectEngineConstants([glow], c.constants);
  });

  it("answers every body as the engine does, by Planck's law and by the old account", () => {
    for (const k of c.glows) {
      const body = k.glow as glow.Glow;
      const name = JSON.stringify(body);
      expect(differences(k.figures, glow.figures(body)), name).toEqual([]);
      expect(differences(k.levels, glow.levels(body)), name).toEqual([]);
      expect(differences(k.screen, glow.screen(body)), name).toEqual([]);
      const light = k.light.map(([nm]) => [nm, glow.radiance(body, nm)]);
      expect(differences(k.light, light), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    for (const temperature_k of [249, 20_001, NaN]) {
      expect(() => glow.figures({ ...page, temperature_k })).toThrow(/250 to 20000 K/);
    }
    expect(() => glow.figures({ ...page, law: "wien" as glow.Glow["law"] })).toThrow(/Planck's law or the old one/);
  });
});

describe("the port of sugar turning the light (sugarlight)", () => {
  const c = cases.sugarlight;

  it("has the engine's constants and dispersion", () => {
    expectEngineConstants([sugarlight], c.constants);
    for (const [sugar, nm, value] of c.specific) {
      expect(differences(value, sugarlight.specific(sugar as sugarlight.Sugar, nm as number))).toEqual([]);
    }
  });

  it("gives the engine's figures and the light from the side and at the end", () => {
    for (const { tube: setting, figures, end, side } of c.tubes) {
      const tube = setting as sugarlight.Tube;
      const nm = tube.light === "white" ? 0 : sugarlight.LIGHTS[tube.light];
      /** The light at `cm` with the plane turned by `turned` more, `deep` of it: three numbers in white, one else. */
      const light = (cm: number, turned: number, deep: number) =>
        (tube.light === "white"
          ? sugarlight.lightOf(sugarlight.twistAt(tube, cm), turned)
          : [sugarlight.shareAt(tube, nm, cm, turned)]
        ).map((part) => 1 + deep * part);
      // Beside 1, the brightest there is: the dark is 0 on one side and 1e-33 on the other.
      const beside1 = (parts: number[]) => parts.map((part) => 1 + part);
      expect(differences(figures, sugarlight.figures(tube)), JSON.stringify(tube)).toEqual([]);
      expect(differences(beside1(end), light(tube.cm, tube.filter_deg - tube.eyepiece_deg, 1))).toEqual([]);
      for (const [share, height, seen] of side as [number, number, number[]][]) {
        const { turnedDeg, deep } = sugarlight.seenAt(tube, height);
        expect(differences(beside1(seen), light(share * tube.cm, turnedDeg, deep)), `${share} ${height}`).toEqual([]);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.tubes[0].tube as sugarlight.Tube;
    const refused = (change: Partial<sugarlight.Tube>) => () => sugarlight.figures({ ...page, ...change });
    expect(refused({ sugar: "milk" as sugarlight.Sugar })).toThrow(/the sugar is/);
    for (const g_per_100ml of [-1, 86, NaN]) expect(refused({ g_per_100ml })).toThrow(/100 ml hold/);
    expect(refused({ sugar: "grape", g_per_100ml: 46 })).toThrow(/100 ml hold/);
    for (const mirror_percent of [-1, 101]) expect(refused({ mirror_percent })).toThrow(/mirror molecules/);
    for (const cm of [9, 101]) expect(refused({ cm })).toThrow(/the tube is/);
    expect(refused({ filter_deg: -1 })).toThrow(/a filter's angle/);
    expect(refused({ eyepiece_deg: 181 })).toThrow(/a filter's angle/);
    expect(refused({ light: "violet" as sugarlight.Light })).toThrow(/the light is/);
  });
});

describe("the hydraulic press's port (press)", () => {
  const c = cases.press;

  it("has the engine's constants, bubble, push along the stroke and figures", () => {
    expectEngineConstants([press], c.constants);
    for (const k of c.presses) {
      const p = k.press as press.Press;
      const strokes = k.strokes.map(([x]) => [x, press.bubbleMl(p, x), press.pushN(p, x)]);
      expect(differences(k.strokes, strokes), JSON.stringify(p)).toEqual([]);
      const figures = k.figures.map(([n]) => [n, press.figures(p, n as number)]);
      expect(differences(k.figures, figures), JSON.stringify(p)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: press.Press = { narrow_m: 0.01, wide_m: 0.24, stroke_m: 0.1, load_kg: 2000, air_ml: 0 };
    const refused =
      (change: Partial<press.Press>, strokes = 0) =>
      () =>
        press.figures({ ...page, ...change }, strokes);
    expect(refused({ narrow_m: 0.001 })).toThrow(/2 mm to 10 cm/);
    expect(refused({ wide_m: 0.009 })).toThrow(/as wide as the pump's/);
    expect(refused({ stroke_m: 0 })).toThrow(/1 cm to 1 m/);
    expect(refused({ load_kg: NaN })).toThrow(/1 kg to 100 t/);
    expect(refused({ air_ml: -1 })).toThrow(/naught to a litre/);
    expect(refused({ load_kg: 100_000, wide_m: 0.05 })).toThrow(/4000 psi/);
    expect(refused({}, 1.5)).toThrow(/whole strokes/);
    expect(() => press.pushN(page, 0.2)).toThrow(/top and the bottom/);
  });
});

describe("the port of the wheels in the hub (planetary)", () => {
  const c = cases.planetary;

  it("has the engine's constants and the most planets that find room", () => {
    expectEngineConstants([planetary], c.constants);
    const most = c.most.map(([sun, planet]) => [sun, planet, planetary.mostPlanets(sun, planet)]);
    expect(differences(c.most, most)).toEqual([]);
  });

  it("gives the engine's figures, places and angles for every way to hold, drive and take off", () => {
    for (const k of c.gears) {
      const g = k.gear as planetary.Gear;
      const port = {
        gear: g,
        figures: planetary.figures(g),
        places: planetary.places(g),
        angles: k.angles.map(([turns]) => [turns, planetary.angles(g, turns as number)]),
      };
      expect(differences(k, port), JSON.stringify(g)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.gears[0].gear as planetary.Gear;
    const refused = (change: Partial<planetary.Gear>) => () => planetary.figures({ ...page, ...change });
    for (const sun of [11, 41, 20.5]) expect(refused({ sun })).toThrow(/the sun has 12 to 40/);
    expect(refused({ planet: 31 })).toThrow(/a planet has 12 to 30/);
    expect(refused({ planets: 9 })).toThrow(/the carrier has 2 to 8/);
    expect(refused({ held: "axle" as planetary.Part })).toThrow(/a part is/);
    expect(refused({ driver: page.held })).toThrow(/neither drives/);
    expect(() => planetary.angles(page, Infinity)).toThrow(/turns are a number/);
  });
});

describe("the port of the ball in the tower (damper)", () => {
  const c = cases.damper;

  it("has the engine's constants, rules and common points", () => {
    expectEngineConstants([damper], c.constants);
    for (const [mu, tuning, damping, rope] of c.rules) {
      expect(differences(tuning, damper.bestTuning(mu))).toEqual([]);
      expect(differences(damping, damper.bestDamping(mu))).toEqual([]);
      expect(differences(rope, damper.ropeFor(tuning))).toEqual([]);
    }
    for (const [mu, f, points] of c.points as [number, number, number[]][]) {
      expect(differences(points, damper.fixedPoints(mu, f))).toEqual([]);
    }
  });

  it("gives the engine's figures, its settled swing and its steps", () => {
    for (const one of c.setups) {
      const setup = one.setup as damper.Setup;
      expect(differences(one.figures, damper.figures(setup)), JSON.stringify(setup)).toEqual([]);
      expect(differences(one.steady, damper.steady(setup)), JSON.stringify(setup)).toEqual([]);
      for (const [g, sway] of one.sways as [number, number | null][]) {
        expect(differences(sway, damper.sway(setup, g))).toEqual([]);
      }
      let y = damper.REST;
      for (const [seconds, reached] of one.stepped as [number, number[]][]) {
        y = damper.step(setup, y, seconds);
        expect(differences(reached, y), JSON.stringify(setup)).toEqual([]);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as damper.Setup;
    const refused = (change: Partial<damper.Setup>) => () => damper.figures({ ...page, ...change });
    for (const ball_t of [-1, 3301, NaN]) expect(refused({ ball_t })).toThrow();
    for (const rope_m of [1.9, 31, NaN]) expect(refused({ rope_m })).toThrow();
    for (const damping of [-0.01, 0.61, NaN]) expect(refused({ damping })).toThrow();
    for (const own of [-0.01, 0.06, NaN]) expect(refused({ own })).toThrow();
    for (const wind_s of [2.9, 16, NaN]) expect(refused({ wind_s })).toThrow();
  });
});

describe("the port of the two toothed wheels (gears)", () => {
  const c = cases.gears;

  it("has the engine's constants, circles, drawn tooth and the pegs' places", () => {
    expectEngineConstants([gears], c.constants);
    for (const [teeth, pitch, base, reach, tooth] of c.wheels as [number, number, number, number, number[][]][]) {
      expect(differences(pitch, gears.pitchMm(teeth))).toEqual([]);
      expect(differences(base, gears.baseMm(teeth))).toEqual([]);
      expect(differences(reach, gears.reachMm(teeth))).toEqual([]);
      expect(differences(tooth, gears.tooth(teeth))).toEqual([]);
    }
    for (const [teeth_1, teeth_2, lean] of c.leans) {
      expect(differences(lean, gears.pegLean({ teeth_1, teeth_2, flank: "pegs", passed: 0 }))).toEqual([]);
    }
  });

  it("gives the engine's figures for both shapes of tooth", () => {
    for (const { pair, figures } of c.pairs) {
      expect(differences(figures, gears.figures(pair as gears.Pair)), JSON.stringify(pair)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.pairs[0].pair as gears.Pair;
    const refused = (change: Partial<gears.Pair>) => () => gears.figures({ ...page, ...change });
    for (const teeth_1 of [16, 61, 18.5, NaN]) expect(refused({ teeth_1 })).toThrow(/17 to 60 whole teeth/);
    expect(refused({ flank: "square" as gears.Flank })).toThrow(/involute or pegs/);
    for (const passed of [-1, NaN, 2e6]) expect(refused({ passed })).toThrow(/naught to a million teeth/);
  });
});

describe("the port of silence from two sounds (silence)", () => {
  const c = cases.silence;

  it("has the engine's constants, and its noises' pressure", () => {
    expectEngineConstants([silence], c.constants);
    const pressures = c.pressures.map(([kind, u]) => [kind, u, silence.pressure(kind as silence.Kind, u as number)]);
    expect(differences(c.pressures, pressures)).toEqual([]);
  });

  it("gives the engine's figures for every headphone and its patches in the room", () => {
    for (const { phones, figures } of c.settings) {
      expect(differences(figures, silence.figures(phones as silence.Phones)), JSON.stringify(phones)).toEqual([]);
    }
    const patches = c.patches.map(([hz, cosPhi]) => [hz, cosPhi, silence.patchHalfM(hz, cosPhi)]);
    expect(differences(c.patches, patches)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.settings[0].phones as silence.Phones;
    const refused = (change: Partial<silence.Phones>) => () => silence.figures({ ...page, ...change });
    expect(refused({ kind: "song" as silence.Kind })).toThrow(/the noise is/);
    expect(refused({ counter: "loud" as silence.Counter })).toThrow(/the counter sound is/);
    for (const pitch_hz of [10, 30_000, NaN]) expect(refused({ pitch_hz })).toThrow(/the pitch is/);
    for (const delay_us of [-1, 20_000]) expect(refused({ delay_us })).toThrow(/the delay is/);
    for (const strength of [-0.1, 2.1]) expect(refused({ strength })).toThrow(/the strength is/);
  });
});

describe("the port of the seats and the rows (periodic)", () => {
  const c = cases.periodic;

  it("has the engine's constants, rooms, rows, places and charges", () => {
    expectEngineConstants([periodic], c.constants);
    for (const order of ["rule", "levels", "measured"] as const) {
      expect(differences(c.rooms[order], periodic.rooms(order)), order).toEqual([]);
      expect(differences(c.closings[order], periodic.closings(order)), order).toEqual([]);
    }
    const all = Array.from({ length: periodic.MOST }, (_, i) => i + 1);
    expect(differences(c.places, all.map(periodic.place))).toEqual([]);
    const felt = all.map((electrons) => periodic.figures({ electrons, order: "rule" }).felt);
    expect(differences(c.felt, felt)).toEqual([]);
  });

  it("gives the engine's figures in all three orders", () => {
    for (const { state, figures } of c.states) {
      const port = periodic.figures(state as periodic.State);
      expect(differences(figures, port), JSON.stringify(state)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const refused = (electrons: number, order: string) => () =>
      periodic.figures({ electrons, order: order as periodic.Order });
    for (const electrons of [0, 1.5, 119, NaN]) expect(refused(electrons, "rule")).toThrow(/1 to 118 whole electrons/);
    for (const order of ["levels", "measured"]) expect(refused(109, order)).toThrow(/1 to 108 whole electrons/);
    expect(refused(1, "alphabet")).toThrow(/the order is/);
  });
});

describe("the port of the pulley block (pulleys)", () => {
  const c = cases.pulleys;

  it("holds the engine's constants, figures, strands and pulls", () => {
    expectEngineConstants([pulleys], c.constants);
    for (const k of c.tackles) {
      const t = k.tackle;
      const port = {
        tackle: t,
        figures: pulleys.figures(t),
        lifted: pulleys.strandsN(t, false).slice(0, 25),
        lowered: pulleys.strandsN(t, true).slice(0, 25),
        pulls: pulleys.pullsN(t, 20),
        moves: pulleys.moves(t),
      };
      expect(differences(k, port), JSON.stringify(t)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: pulleys.Tackle = { parts: 4, load_kg: 100, friction: 0.09, sheave_kg: 0.5, hand_n: 250 };
    const refused = (change: Partial<pulleys.Tackle>) => () => pulleys.figures({ ...page, ...change });
    for (const parts of [0, 1.5, 2001]) expect(refused({ parts })).toThrow(/whole strands/);
    expect(refused({ load_kg: 0 })).toThrow(/the load is/);
    expect(refused({ friction: 0.3 })).toThrow(/a quarter/);
    expect(refused({ sheave_kg: -1 })).toThrow(/a sheave weighs/);
    expect(refused({ hand_n: NaN })).toThrow(/the hand pulls/);
  });
});

describe("the port of the one that is left (resistance)", () => {
  const c = cases.resistance;

  it("has experiment 23's counts and the engine's bounds", () => {
    // The page's rate and seed come with the defaults; the empty cultures are the first of the bins.
    expectEngineConstants([resistance], c.constants, ["EXHIBIT_RATE", "EXHIBIT_SEED", "LD_EMPTY"]);
    expect(resistance.LD_BINS[0]).toBe(c.constants.LD_EMPTY);
  });

  it("grows the engine's families and leaves its survivors, culture for culture", () => {
    for (const k of c.sets) {
      const name = JSON.stringify(k.culture);
      const tray = resistance.grow(k.culture, k.seed);
      for (const [doubling, there] of k.grown)
        expect(resistance.present(tray, doubling as number), name).toEqual(there);
      for (const story of k.stories) {
        const left = resistance.survivors(k.culture, tray, story.before);
        expect(left, name).toEqual(story.left);
        expect(differences(story.tally, resistance.tally(k.culture, left)), name).toEqual([]);
        const p = resistance.distribution(k.culture, story.before);
        expect(differences(story.chances, p.slice(0, 12)), name).toEqual([]);
        // The last bin is what the others leave of 1: nothing, or a rounding of it.
        const bins = resistance.expectedBins(p);
        expect(differences(story.bins.slice(0, -1), bins.slice(0, -1)), name).toEqual([]);
        expect(bins.at(-1), name).toBeCloseTo(story.bins.at(-1)!, 12);
        expect(differences(story.figures, resistance.figures(k.culture, story.before, p)), name).toEqual([]);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page = { rate: 4.58e-9, cells: 2.4e8 };
    expect(() => resistance.grow({ ...page, rate: 1e-5 }, 1)).toThrow(/one cell in a million/);
    expect(() => resistance.grow({ ...page, cells: Number.NaN }, 1)).toThrow(/a hundred thousand/);
    expect(() => resistance.grow({ rate: 1e-6, cells: 1e9 }, 1)).toThrow(/a hundred mutations at most/);
    expect(() => resistance.grow(page, -1)).toThrow(/32 bits/);
    expect(() => resistance.distribution(page, true, 1001)).toThrow(/up to 1000/);
    expect(() => resistance.expectedBins([1])).toThrow(/reach the last bin/);
    expect(() => resistance.rateFromEmpty(2, 1, 1e8)).toThrow(/no more cultures/);
  });
});
describe("the washboard road's port (washboard)", () => {
  const c = cases.washboard;

  it("has the engine's constants, figures, growth and creep for every blade", () => {
    expectEngineConstants([washboard], c.constants);
    for (const { blade, figures, ripples } of c.blades) {
      expect(differences(figures, washboard.figures(blade)), JSON.stringify(blade)).toEqual([]);
      const here = ripples.map(([n]) => [n, washboard.growth(blade, n), washboard.creepM(blade, n)]);
      expect(differences(ripples, here), JSON.stringify(blade)).toEqual([]);
    }
  });

  it("grades the engine's roads, and drives over one pass by pass until the blade takes off", () => {
    const roads = c.graded.map(([seed]) => [seed, washboard.heights(washboard.graded(seed as number), 12)]);
    expect(differences(c.graded, roads)).toEqual([]);
    let road = washboard.graded(1);
    for (const { blade, lift, leaves, look } of c.drives) {
      expect(differences(look, washboard.look(road))).toEqual([]);
      const after = washboard.drive(road, blade);
      expect(differences({ lift, leaves }, { lift: after.lift, leaves: after.leaves })).toEqual([]);
      if (!after.leaves) road = after.road;
    }
    expect(differences(c.end, washboard.heights(road, 25))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: washboard.Blade = { speed_ms: 1.2, mass_kg: 0.3 };
    for (const speed_ms of [0.1, 2.1, NaN]) {
      expect(() => washboard.figures({ ...page, speed_ms })).toThrow(/0.2 to 2 m\/s/);
    }
    for (const mass_kg of [0.05, 1.1, NaN]) {
      expect(() => washboard.figures({ ...page, mass_kg })).toThrow(/0.1 to 1 kg/);
    }
    expect(() => washboard.growth(page, 51)).toThrow(/4 to 50 ripples/);
    expect(() => washboard.drive([], page)).toThrow(/4 to 50 ripples/);
    expect(() => washboard.heights(washboard.graded(1), 0)).toThrow(/1 to 1000 places/);
    expect(() => washboard.graded(-1)).toThrow(/32 bits/);
  });
});

describe("the caesium fountain's port (atomclock)", () => {
  const c = cases.atomclock;

  it("has the engine's constants", () => {
    expectEngineConstants([atomclock], c.constants);
  });

  it("tosses, counts and turns the microwave as the engine does, with its figures", () => {
    for (const k of c.setups) {
      const setup: atomclock.Setup = k.setup;
      const name = JSON.stringify(setup);
      expect(differences(k.figures, atomclock.figures(setup)), name).toEqual([]);
      expect(differences(k.passes, atomclock.passesS(setup.height_cm)), name).toEqual([]);
      const heights = k.heights.map(([t]) => [t, atomclock.cloudM(setup.height_cm, t)]);
      expect(differences(k.heights, heights), name).toEqual([]);
      const asked = k.asked.map(([at]) => [at, atomclock.ask(setup, at, k.seed)]);
      expect(differences(k.asked, asked), name).toEqual([]);
      const track = atomclock.regulate(setup, 12, k.seed);
      for (const [i, at] of k.track.entries()) expect(track[i], `${name} ${i}`).toBeCloseTo(at, 9);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: atomclock.Setup = c.setups[0].setup;
    const refused = (change: Partial<atomclock.Setup>) => () => atomclock.figures({ ...page, ...change });
    expect(refused({ flashes: 3 })).toThrow(/one flash or two/);
    expect(refused({ height_cm: 4 })).toThrow(/5 to 100 cm/);
    expect(refused({ atoms: 1.5 })).toThrow(/a cloud has 1/);
    expect(refused({ offset_hz: Number.NaN })).toThrow(/up to 5 Hz off/);
    expect(() => atomclock.regulate(page, 0, 1)).toThrow(/1 to 5000 times/);
    expect(() => atomclock.ask(page, 0, -1)).toThrow(/32 bits/);
  });
});

describe("the port of the hourglass on its scale (hourglass)", () => {
  const c = cases.hourglass;

  it("holds the engine's constants, figures and every moment of the run", () => {
    expectEngineConstants([hourglass], c.constants);
    expect(differences(c.timer, hourglass.TIMER)).toEqual([]);
    for (const row of c.glasses) {
      const glass: hourglass.Glass = row.glass;
      expect(differences(row.figures, hourglass.figures(glass)), JSON.stringify(glass)).toEqual([]);
      const moments = row.moments.map(([t]) => [t, hourglass.moment(glass, t as number)]);
      expect(differences(row.moments, moments), JSON.stringify(glass)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: hourglass.Glass = c.glasses[0].glass;
    const refused = (change: Partial<hourglass.Glass>) => () => hourglass.figures({ ...page, ...change });
    expect(refused({ radius_m: 0 })).toThrow(/0.01 to 0.1/);
    expect(refused({ height_m: 1 })).toThrow(/0.03 to 0.5/);
    expect(refused({ fill: 1 })).toThrow(/0.05 to 0.9/);
    expect(refused({ density: NaN })).toThrow(/500 to 10000/);
    expect(refused({ run_s: 0.5 })).toThrow(/1 to 3600/);
    expect(refused({ radius_m: 0.01, height_m: 0.5, fill: 0.9, run_s: 1 })).toThrow(/as wide as the chamber/);
    expect(() => hourglass.moment(page, -1)).toThrow(/time runs on/);
  });
});

describe("the port of the heap that gets no steeper (sandpile)", () => {
  const c = cases.sandpile;
  const told = (grid: sandpile.Grid) => ({
    state: grid.state,
    sand: grid.sand,
    grains: grid.grains,
    counted: grid.counted,
    topplings: grid.topplings,
    largest: grid.largest,
    level_sum: grid.level_sum,
    still: grid.still,
    cells: grid.cells.join(""),
    bins: grid.bins,
    level: grid.level(),
    fitted: sandpile.fitted(grid.bins, grid.side),
  });

  it("has the engine's constants, and finds every heap's slope, width and sand as the engine does", () => {
    expectEngineConstants([sandpile], c.constants);
    for (const k of c.heaps) {
      expect(differences(k.figures, sandpile.figures(k.heap)), JSON.stringify(k.heap)).toEqual([]);
    }
  });

  it("pours every grid as the engine does, cell for cell", () => {
    for (const k of c.grids) {
      const grid = new sandpile.Grid(k.side, k.seed);
      expect(differences(k.mean, sandpile.meanTopplings(k.side))).toEqual([]);
      for (const step of k.steps) {
        expect(differences(step.slide, grid.pour(step.grains)), `${k.side}`).toEqual([]);
        expect(differences(step.after, told(grid)), `${k.side} after ${grid.grains}`).toEqual([]);
      }
    }
    const example = new sandpile.Grid(4, 0, sandpile.EXAMPLE);
    expect([sandpile.EXAMPLE, sandpile.EXAMPLE_AT]).toEqual([c.example.cells, c.example.at]);
    const [row, column] = sandpile.EXAMPLE_AT;
    expect(differences(c.example.slide, example.drop(4 * row + column))).toEqual([]);
    expect(differences(c.example.after, told(example))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: sandpile.Heap = c.heaps[0].heap;
    const refused = (change: Partial<sandpile.Heap>) => () => sandpile.figures({ ...page, ...change });
    for (const repose_deg of [10, 50, NaN]) expect(refused({ repose_deg })).toThrow(/angle of repose/);
    expect(refused({ height_m: 0 })).toThrow(/m high/);
    expect(refused({ cohesion_pa: -1 })).toThrow(/water's grip/);
    for (const side of [0, 2.5, 61]) expect(() => new sandpile.Grid(side, 1)).toThrow(/cells wide/);
    expect(() => new sandpile.Grid(4, -1)).toThrow(/a seed/);
    expect(() => new sandpile.Grid(2, 1, [0, 1, 2, 4])).toThrow(/0 to 3 grains/);
    expect(() => new sandpile.Grid(2, 1).drop(4)).toThrow(/on a cell/);
    expect(() => new sandpile.Grid(2, 1).pour(0)).toThrow(/grains at a time/);
  });
});

describe("the port of half a tennis court in the chest (lung)", () => {
  const c = cases.lung;

  it("has the engine's constants and Weibel's table", () => {
    expectEngineConstants([lung], c.constants);
  });

  it("finds every tree's figures and tubes, and the table's, as the engine does", () => {
    for (const k of c.trees) {
      const tree: lung.Lung = k.lung;
      expect(differences(k.figures, lung.figures(tree)), JSON.stringify(tree)).toEqual([]);
      const tubes = k.tubes.map((_, z) => lung.tube(tree, z));
      expect(differences(k.tubes, tubes), JSON.stringify(tree)).toEqual([]);
      const table = k.table.map((_, z) => lung.tableTube(z, tree.flow_ml_s));
      expect(differences(k.table, table), JSON.stringify(tree)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: lung.Lung = c.trees[0].lung;
    const refused = (change: Partial<lung.Lung>) => () => lung.figures({ ...page, ...change });
    for (const shrink of [0.6, 0.95, NaN]) expect(refused({ shrink })).toThrow(/0\.65 to 0\.9 times/);
    for (const depth of [0, 2.5, 24]) expect(refused({ depth })).toThrow(/1 to 23 whole times/);
    for (const flow_ml_s of [10, 6000]) expect(refused({ flow_ml_s })).toThrow(/50 to 5000 mL/);
  });
});

describe("the port of the oven's waves and its plate (microwave)", () => {
  const c = cases.microwave;

  it("finds the engine's waves, heat, turned plate and spots in every oven", () => {
    expectEngineConstants([microwave], c.constants);
    for (const k of c.ovens) {
      const oven = k.oven as microwave.Oven;
      const heat = microwave.heatMap(oven);
      const table = microwave.fieldTable(oven);
      const port = {
        oven,
        mean: heat.mean,
        rings: k.rings.map(([ring]) => [ring, heat.rings[ring as number]]),
        turned: microwave.ringMeans(heat),
        outside: k.outside.map(([x, y]) => [x, y, microwave.heatAt(oven, table, x, y)]),
        figures: k.figures.map(([time, turning]) => [
          time,
          turning,
          {
            ...microwave.ovenFigures(oven, heat),
            ...microwave.doseFigures(microwave.doses(heat, time as number, turning as boolean)),
          },
        ]),
      };
      expect(differences(k, port), JSON.stringify(oven)).toEqual([]);
    }
    const patterns = c.patterns.map(([low, high]) => [
      low,
      high,
      microwave.patternsBetween(c.ovens[1].oven as microwave.Oven, low as number, high as number),
    ]);
    expect(differences(c.patterns, patterns)).toEqual([]);
    const left = c.left.map(([food, cm]) => [food, cm, microwave.powerLeft(food as microwave.Food, cm as number)]);
    expect(differences(c.left, left)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.ovens[0].oven as microwave.Oven;
    const refused = (change: Partial<microwave.Oven>) => () => microwave.fieldTable({ ...page, ...change });
    expect(refused({ width_cm: 19 })).toThrow(/width in cm is 20 to 45/);
    expect(refused({ depth_cm: 46 })).toThrow(/depth in cm is 20 to 45/);
    expect(refused({ height_cm: NaN })).toThrow(/height in cm is 12 to 30/);
    expect(refused({ food_cm: 0 })).toThrow(/food's height in cm is 0.5 to 10/);
    expect(refused({ ghz: 5.8 })).toThrow(/frequency in GHz is 2.4 to 2.5/);
    expect(refused({ quality: 1 })).toThrow(/quality is 5 to 200/);
    expect(() => microwave.doses(microwave.heatMap(page), 11, true)).toThrow(/even times is 0 to 10/);
    expect(() => microwave.lightFrom(0, 2.45)).toThrow(/more than naught/);
    expect(() => microwave.powerLeft("cheese" as microwave.Food, 1)).toThrow(/water, potato or ice/);
    expect(() => microwave.powerLeft("ice", -1)).toThrow(/naught or more/);
  });
});

describe("the pin tumbler lock's port (lock)", () => {
  const c = cases.lock;
  const page = c.looks[0].lock as lock.Lock;

  it("has the engine's constants, and draws the same locks from the same seeds", () => {
    expectEngineConstants([lock], c.constants);
    for (const { asked, lock: made } of c.drawn) {
      const [pins, depths, step, seed] = asked;
      expect(differences(made, lock.drawn(pins, depths, step, seed)), `${asked}`).toEqual([]);
    }
  });

  it("gives the engine's figures and its chart", () => {
    for (const { lock: asked, figures } of c.looks) {
      expect(differences(figures, lock.figures(asked as lock.Lock)), JSON.stringify(asked)).toEqual([]);
    }
    for (const { depths, step, rows } of c.by_pins) expect(differences(rows, lock.byPins(depths, step))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (change: Partial<lock.Lock>) => () => lock.figures({ ...page, ...change });
    const row = (cuts: number) => Array.from({ length: cuts }, () => 1);
    expect(refused({ code: row(3) })).toThrow(/4 to 7 pins/);
    expect(refused({ code: row(8) })).toThrow(/4 to 7 pins/);
    for (const depths of [3, 11, 6.5]) expect(refused({ depths })).toThrow(/4 to 10 depths/);
    for (const step of [1, 10, Number.NaN]) expect(refused({ step })).toThrow(/up to 2 to 9 steps/);
    expect(refused({ key: row(4) })).toThrow(/a cut for every pin/);
    for (const cut of [0, 8, 1.5]) expect(refused({ key: [cut, 1, 1, 1, 1] })).toThrow(/from 1 to 7/);
    expect(refused({ code: [1, 7, 7, 7, 7] })).toThrow(/keep the rule/);
    expect(refused({ master: [1, 7, 7, 7, 7] })).toThrow(/keep the rule/);
    for (const seed of [-1, 2 ** 32, 0.5]) expect(() => lock.drawn(5, 7, 4, seed)).toThrow(/32 bits/);
  });
});

describe("the port of the truss bridge (truss)", () => {
  const c = cases.truss;

  it("lays the engine's rods, finds its forces and folds the way it does", () => {
    expectEngineConstants([truss], c.constants, ["EGLISAU_SPAN_M", "EGLISAU_HEIGHT_M"]);
    for (const k of c.bridges) {
      const bridge = k.bridge as truss.Bridge;
      const shapes = truss.fold(bridge);
      const port = {
        bridge,
        joints: truss.joints(bridge),
        rods: truss.rods(bridge),
        loads: truss.jointLoadsKn(bridge),
        figures: truss.figures(bridge),
        along: k.along.map(([rod]) => [rod, truss.influenceKn(bridge, rod as number)]),
        fold: { count: shapes.length, middle: shapes[Math.floor(shapes.length / 2)], last: shapes[shapes.length - 1] },
      };
      expect(differences(k, port), JSON.stringify(bridge)).toEqual([]);
    }
    expect(c.ways.map(([j, r]) => [j, r, truss.waysToMove(j, r)])).toEqual(c.ways);
    expect(
      differences(
        c.buckling,
        c.buckling.map(([m, d]) => [m, d, truss.bucklingKn(m, d)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.bridges[0].bridge as truss.Bridge;
    const refused = (change: Partial<truss.Bridge>) => () => truss.figures({ ...page, ...change });
    expect(refused({ kind: "arch" as truss.Kind })).toThrow(/the bridge is one of/);
    expect(refused({ spread: "two" as truss.Spread })).toThrow(/the load is one of/);
    for (const panels of [5, 10, 2.5]) expect(refused({ panels })).toThrow(/even number of panels, 2 to 8/);
    expect(refused({ height_m: NaN })).toThrow(/the height is 1 to 20/);
    expect(refused({ at_m: 31 })).toThrow(/the load's place is 0 to 30/);
    for (const out of [-1, 24]) expect(refused({ out })).toThrow(/one of the bridge's, or 0/);
    expect(() => truss.influenceKn(page, 0)).toThrow(/counted from 1/);
    expect(() => truss.bucklingKn(0, 100)).toThrow(/a length and a thickness/);
  });
});

describe("the port of the blood that does not turn sour so easily (buffer)", () => {
  const c = cases.buffer;

  it("has the engine's constants", () => {
    expectEngineConstants([buffer], c.constants, ["SPRINT_PH", "SPRINT_LACTATE"]);
  });

  it("gives the engine's three glasses for every drop and breath", () => {
    for (const { drip, figures } of c.drips) {
      expect(differences(figures, buffer.figures(drip)), JSON.stringify(drip)).toEqual([]);
    }
    const capacities = c.capacities.map(([vessel, ph]) => [
      vessel,
      ph,
      buffer.capacity(vessel as "lid" | "lungs", ph as number),
    ]);
    expect(differences(c.capacities, capacities)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    for (const drops of [-1, 0.5, 601, NaN]) {
      expect(() => buffer.figures({ drops, pco2_mmhg: 40 })).toThrow(/the drops are whole/);
    }
    for (const pco2_mmhg of [19, 81, NaN]) {
      expect(() => buffer.figures({ drops: 0, pco2_mmhg })).toThrow(/the lung keeps/);
    }
    expect(() => buffer.capacity("lid", NaN)).toThrow(/a pH is a number/);
  });
});

describe("the port of the lamp that takes all colours (sodium)", () => {
  const c = cases.sodium;

  it("has the engine's constants and its things' tables", () => {
    expectEngineConstants([sodium], c.constants, [
      ...["SODIUM_LINES", "TWIN_GREEN_NM", "TWIN_RED_NM", "CANDLE_K", "BAND_STEPS"],
      ...["WHITE", "LAB_DELTA", "DAYLIGHT", "WHITE_LED"],
    ]);
    expect(Object.keys(c.things)).toEqual(sodium.THINGS);
    for (const [thing, shares] of Object.entries(c.things)) {
      const port = shares.map(([nm]) => [nm, sodium.reflectance(thing as sodium.Thing, nm)]);
      expect(differences(shares, port), thing).toEqual([]);
    }
  });

  it("gives the engine's light, figures and colours under every lamp", () => {
    for (const k of c.looks) {
      const look = k.look as sodium.Look;
      const light = sodium.lines(look);
      const inks = (eye: sodium.Eye) =>
        Object.fromEntries(sodium.THINGS.map((thing) => [thing, sodium.screen(light, thing, eye)]));
      const drawn = { camera: inks("camera"), used: inks("used") };
      const port = { look, lines: light, figures: sodium.figures(look), screen: drawn };
      expect(differences(k, port), JSON.stringify(look)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.looks[0].look as sodium.Look;
    const refused = (change: Partial<sodium.Look>) => () => sodium.figures({ ...page, ...change });
    expect(refused({ lamp: "moon" as sodium.Lamp })).toThrow(/no such lamp/);
    expect(refused({ thing: "hat" as sodium.Thing })).toThrow(/no such thing/);
    for (const centre_nm of [449, 641, NaN]) expect(refused({ centre_nm })).toThrow(/450 to 640 nm/);
    for (const width_nm of [0, 101]) expect(refused({ width_nm })).toThrow(/1 to 100 nm wide/);
    expect(() => sodium.reflectance("red", 379)).toThrow(/measured from 380 to 780/);
  });
});

describe("the port of the body that always gets up (gomboc)", () => {
  const c = cases.gomboc;

  it("has the engine's constants and counts and measures every shape's rests as it does", () => {
    expectEngineConstants([gomboc], c.constants);
    for (const k of c.shapes) {
      const s = k.shape as gomboc.Shape;
      expect(differences(k.figures, gomboc.figures(s)), JSON.stringify(s)).toEqual([]);
      // Where a rest lies is found by closing in on a flat top: good to 1e-8, its height to the last bits.
      const rests = gomboc.rests(s);
      expect(rests.map((r) => r.kind)).toEqual(k.rests.map((r) => r.kind));
      rests.forEach((r, i) => {
        expect(r.angle).toBeCloseTo(k.rests[i].angle, 6);
        expect(r.z).toBeCloseTo(k.rests[i].z, 6);
      });
    }
  });

  it("rolls as the engine does, a quarter of a second from three places", () => {
    for (const k of c.shapes) {
      const s = k.shape as gomboc.Shape;
      const off = gomboc.centreOff(s);
      const drop = gomboc.figures(s).drop_mm / gomboc.RADIUS_MM;
      for (const row of k.rolled) {
        let u = gomboc.place(row.angle, row.z);
        expect(gomboc.heightMm(s, u, off)).toBeCloseTo(row.height, 9);
        expect(gomboc.distanceMm(s, u, off)).toBeCloseTo(row.far, 9);
        for (let i = 0; i < 300; i++) u = gomboc.step(s, u, off, drop);
        u.forEach((x, i) => expect(x).toBeCloseTo(row.after[i], 6));
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.shapes[0].shape as gomboc.Shape;
    const refused = (change: Partial<gomboc.Shape>) => () => gomboc.figures({ ...page, ...change });
    expect(refused({ figure: "cube" as "body" })).toThrow(/a slice or a body/);
    for (const change of [{ oval: 0.2 }, { egg: -0.01 }, { weight: 0.7 }, { turn: 0.4 }, { depth: 1 }, { turn: NaN }]) {
      expect(refused(change)).toThrow(/is from .* to/);
    }
    expect(() => gomboc.place(0, 1.1)).toThrow(/an angle and a z/);
  });
});

describe("the echo out of the water's port (mri)", () => {
  const c = cases.mri;

  it("has the engine's constants", () => {
    // Behind the figures, the signals and the row below; or in the page's words alone.
    const inside = ["GAMMA_MHZ_T", "FIELD_T", "GRADIENT_MT_M", "T1_MS", "ROW", "SAMPLES", "PLACES"];
    expectEngineConstants([mri], c.constants, [...inside, "PLANCK", "BOLTZMANN", "BODY_K", "PULSE_MS"]);
    expect(close(mri.pitchHzMm(), c.constants.GAMMA_MHZ_T * c.constants.GRADIENT_MT_M, 1)).toBe(true);
  });

  it("fans, gathers and reads the row as the engine does", () => {
    for (const k of c.scans) {
      const scan = k.scan as mri.Scan;
      const name = JSON.stringify(scan);
      expect(differences(k.figures, mri.figures(scan)), name).toEqual([]);
      for (const [t, height] of k.signals) expect(mri.signal(scan, t), `${name} ${t}`).toBeCloseTo(height, 12);
      for (const [place, t, turns] of k.ahead) expect(mri.aheadTurns(scan, place, t)).toBeCloseTo(turns, 12);
      for (const [place, t, x, y] of k.arrows) {
        const [px, py] = mri.arrow(scan, place, t);
        expect(px, `${name} ${place} ${t}`).toBeCloseTo(x, 12);
        expect(py, `${name} ${place} ${t}`).toBeCloseTo(y, 12);
      }
      const row = mri.picture(scan);
      expect(row).toHaveLength(k.picture.length);
      row.forEach((v, i) => expect(v, `${name} ${i}`).toBeCloseTo(k.picture[i], 12));
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.scans[0].scan as mri.Scan;
    const refused = (change: Partial<mri.Scan>) => () => mri.figures({ ...page, ...change });
    expect(refused({ tissue: "bone" as mri.Tissue })).toThrow(/white matter, grey matter or the fluid/);
    expect(refused({ uneven_ppm: 3.1 })).toThrow(/0 to 3 millionths/);
    expect(refused({ tau_ms: 4 })).toThrow(/5 to 90 ms/);
    expect(refused({ flip_deg: -1 })).toThrow(/0 to 180 degrees/);
    expect(refused({ tr_ms: Number.NaN })).toThrow(/200 to 6000 ms/);
    expect(() => mri.signal(page, 201)).toThrow(/0 to 200 ms/);
    expect(() => mri.arrow(page, 1.5, 1)).toThrow(/between -1/);
  });
});

describe("the port of the car on its way (cruising)", () => {
  const c = cases.cruising;

  it("has the engine's constants and figures", () => {
    expectEngineConstants([cruising], c.constants, ["ZOE_ECO", "ZOE_NORMAL", "EPA_EQUAL_KM_H"]);
    for (const { car, figures } of c.cars) {
      expect(differences(figures, cruising.figures(car)), JSON.stringify(car)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: cruising.Car = { speed_km_h: 50, wind_km_h: 0, drag_m2: 0.65, mass_kg: 1800, aux_kw: 0.5 };
    const refused = (change: Partial<cruising.Car>) => () => cruising.figures({ ...page, ...change });
    expect(refused({ speed_km_h: 9 })).toThrow(/the speed in km\/h is 10 to 200/);
    expect(refused({ wind_km_h: -31 })).toThrow(/the wind in km\/h is -30 to 60/);
    expect(refused({ drag_m2: NaN })).toThrow(/the drag area in square metres is 0.3 to 1.5/);
    expect(refused({ mass_kg: 4001 })).toThrow(/the mass in kilograms is 500 to 4000/);
    expect(refused({ aux_kw: -0.1 })).toThrow(/the power besides in kilowatts is 0 to 8/);
  });
});

describe("the port of the wheel in the wind (windturbine)", () => {
  const c = cases.windturbine;

  it("has the engine's constants, figures, machine, tube of air and dots", () => {
    expectEngineConstants([windturbine], c.constants, ["HALDENSTEIN_KW", "HALDENSTEIN_KWH"]);
    for (const { wheel, figures } of c.wheels) {
      expect(differences(figures, windturbine.figures(wheel)), JSON.stringify(wheel)).toEqual([]);
    }
    const machine = c.machine.map(([v]) => [v, windturbine.windWM2(v), windturbine.machineWM2(v)]);
    expect(differences(c.machine, machine)).toEqual([]);
    const tubes = c.tubes.map(([r, x]) => [r, x, windturbine.speedShare(r, x)]);
    expect(differences(c.tubes, tubes)).toEqual([]);
    // The tube is as wide as the engine's speed asks: as much air passes everywhere as at the wheel.
    for (const [r, x, speed] of c.tubes) {
      expect(windturbine.radiusShare(r, x) ** 2 * speed).toBeCloseTo((1 + r) / 2, 12);
    }
    // Places that may be naught: compared ten radii on.
    const placed = (places: number[]) => places.map((x) => x + 10);
    for (const [rest, shift, places] of c.marks as [number, number, number[]][]) {
      expect(differences(placed(places), placed(windturbine.marks(rest, shift)))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: windturbine.Wheel = { wind_m_s: 8, diameter_m: 126, rest: 0.7, mean_m_s: 6 };
    const refused = (change: Partial<windturbine.Wheel>) => () => windturbine.figures({ ...page, ...change });
    expect(refused({ wind_m_s: -1 })).toThrow(/the wind in m\/s is 0 to 40/);
    expect(refused({ diameter_m: 0 })).toThrow(/the wheel in metres is 1 to 300/);
    expect(refused({ mean_m_s: NaN })).toThrow(/the year's wind in m\/s is 1 to 15/);
    expect(refused({ rest: 1.1 })).toThrow(/what is left of the wind/);
    expect(() => windturbine.marks(0.5, 1)).toThrow(/the shift/);
  });
});

describe("the port of the wing (wing)", () => {
  const c = cases.wing;

  it("has the engine's constants", () => {
    expectEngineConstants([wing], c.constants);
  });

  it("carries the dust past every wing as the engine does, with its outline and figures", () => {
    // Places and differences that may be naught: compared a step away from it, where a relative
    // comparison would not see that 10⁻¹⁵ is naught.
    const placed = (v: unknown): unknown => (Array.isArray(v) ? v.map(placed) : typeof v === "number" ? v + 1 : v);
    for (const k of c.wings) {
      const w: wing.Wing = k.wing;
      const name = JSON.stringify(w);
      expect(differences(placed(Object.values(k.figures)), placed(Object.values(wing.figures(w)))), name).toEqual([]);
      const outline = wing.outline(w).filter((_, i) => i % (wing.SIDES / 8) === 0);
      expect(differences(placed(k.outline), placed(outline)), name).toEqual([]);
      const paths = k.paths.map(([off]) => [off, wing.path(w, off as number, 1.6).filter((_, i) => i % 15 === 0)]);
      expect(differences(placed(k.paths), placed(paths)), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: wing.Wing = c.wings[0].wing;
    const refused = (change: Partial<wing.Wing>) => () => wing.figures({ ...page, ...change });
    expect(refused({ angle_deg: 19 })).toThrow(/the angle is -8 to 18/);
    expect(refused({ camber_pct: -9 })).toThrow(/the bend is/);
    expect(refused({ thickness_pct: -1 })).toThrow(/the thickness is/);
    expect(refused({ speed_m_s: Number.NaN })).toThrow(/the wind is/);
    expect(() => wing.path(page, 0, 1)).toThrow(/off the dividing line/);
    expect(() => wing.path(page, 0.1, 9)).toThrow(/behind the middle/);
  });
});

describe("the port of the satellites and the phone's clock (gps)", () => {
  const c = cases.gps;

  it("has the engine's constants", () => {
    expectEngineConstants([gps], c.constants);
  });

  it("draws the rings, reckons the place and scatters the fixes as the engine does", () => {
    for (const k of c.skies) {
      const sky: gps.Sky = k.sky;
      const name = JSON.stringify(sky);
      expect(differences(k.figures, gps.figures(sky)), name).toEqual([]);
      expect(differences(k.places, gps.placesKm(sky)), name).toEqual([]);
      expect(differences(k.fixes, gps.fixesM(sky, k.seed).slice(0, k.fixes.length)), name).toEqual([]);
      const steps = gps.reckon(sky);
      const [here, engine] = [
        [...steps.slice(0, k.steps.length), steps[steps.length - 1]].flat(),
        [...k.steps, k.found].flat(),
      ];
      expect(here).toHaveLength(engine.length);
      engine.forEach((v, i) => expect(here[i], `${name} ${i}`).toBeCloseTo(v, 6));
    }
  });

  it("refuses what the engine refuses", () => {
    const page: gps.Sky = c.skies[0].sky;
    const refused = (change: Partial<gps.Sky>) => () => gps.figures({ ...page, ...change });
    expect(refused({ left_deg: -61 })).toThrow(/60 degrees to the side/);
    expect(refused({ right_deg: Number.NaN })).toThrow(/to the side/);
    expect(refused({ third_deg: 42 })).toThrow(/between the others/);
    expect(refused({ fast_ms: 5.1 })).toThrow(/at most 5 ms/);
    expect(refused({ taken_ms: Number.NaN })).toThrow(/at most 5 ms/);
    expect(refused({ jitter_ns: 0 })).toThrow(/1 to 30 ns/);
    expect(() => gps.fixesM(page, -1)).toThrow(/32 bits/);
  });
});

describe("the port of the lake for a battery (reservoir)", () => {
  const c = cases.reservoir;

  it("holds the engine's constants, figures, days and fitted lakes", () => {
    expectEngineConstants([reservoir], c.constants);
    for (const plant of c.plants) {
      const w = plant.works as reservoir.Works;
      const hourly = Object.entries(reservoir.day(w)).map(([name, values]) => [
        name,
        (values as number[]).filter((_, i) => i % 12 === 0),
      ]);
      const port = {
        works: w,
        figures: reservoir.figures(w),
        fitted: reservoir.fitted(w),
        day: Object.fromEntries(hourly) as unknown,
      };
      expect(differences(plant, port), JSON.stringify(w)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.plants[0].works as reservoir.Works;
    const refused = (change: Partial<reservoir.Works>) => () => reservoir.day({ ...page, ...change });
    expect(refused({ homes: 10 })).toThrow(/a town has/);
    expect(refused({ supply: -0.1 })).toThrow(/is generated/);
    expect(refused({ source: "wind" as reservoir.Supply })).toThrow(/the source is/);
    expect(refused({ volume_mm3: 0 })).toThrow(/the lake holds/);
    expect(refused({ head_m: NaN })).toThrow(/the head is/);
    expect(refused({ pipe_m: 0 })).toThrow(/the pipe is/);
    expect(refused({ fill: 1.1 })).toThrow(/empty to full/);
  });
});

describe("the port of the shadow that mostly misses (eclipse)", () => {
  const c = cases.eclipse;

  it("finds the engine's new moons, eclipses, bars and figures", () => {
    expectEngineConstants([eclipse], c.constants, ["START_MOON", "SAROS_MOONS", "MOON_NEAR_KM", "MOON_FAR_KM"]);
    const passings = c.passings.map((p) => eclipse.passing(p.moon));
    expect(differences(c.passings, passings)).toEqual([]);
    const eclipses = eclipse.century().flatMap((p) => (p.kind === null ? [] : [[p.moon, p.kind]]));
    expect(eclipses).toEqual(c.eclipses);
    for (const { setup, figures } of c.setups) {
      expect(differences(figures, eclipse.figures(setup)), JSON.stringify(setup)).toEqual([]);
    }
    expect(c.bars.map(([tilt]) => [tilt, eclipse.bars(tilt as number)])).toEqual(c.bars);
  });

  it("refuses what the engine refuses", () => {
    const refused = (moon: number, tilt_deg: number) => () => eclipse.figures({ moon, tilt_deg });
    for (const moon of [12, 1250, 334.5]) expect(refused(moon, 5)).toThrow(/new moons run from 13 to 1249/);
    for (const tilt of [-0.1, 6.1, Number.NaN]) expect(refused(334, tilt)).toThrow(/tilted 0 to 6/);
  });
});

describe("the port of the camera (camera)", () => {
  const c = cases.camera;

  it("draws the engine's spots and finds its limits, its best stop and its time", () => {
    expectEngineConstants([camera], c.constants);
    for (const { shot, figures, at_7_m } of c.shots) {
      const here = shot as camera.Shot;
      const port = { figures: camera.figures(here), at_7_m: [camera.airyMm(here), camera.blurMm(here, 7)] };
      expect(differences({ figures, at_7_m }, port), JSON.stringify(shot)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.shots[0].shot as camera.Shot;
    const refused = (change: Partial<camera.Shot>) => () => camera.figures({ ...start, ...change });
    expect(refused({ camera: "film" as camera.Camera })).toThrow(/one of large, phone/);
    expect(refused({ glass: "half" as camera.Glass })).toThrow(/in or out/);
    for (const stop of [0, 17, 2.5]) expect(refused({ stop })).toThrow(/a whole one, 1 to 16/);
    expect(refused({ focal_mm: 10 })).toThrow(/focal length in mm is 20 to 135/);
    expect(refused({ focus_m: 0.05 })).toThrow(/focus in metres is 0.7 to 100/);
    expect(refused({ back_m: Infinity })).toThrow(/behind in metres is 1 to 100/);
    expect(refused({ sharp_mm: NaN })).toThrow(/sharp spot in mm is 0.01 to 0.1/);
  });
});

describe("the port of the honeycomb (honeycomb)", () => {
  const c = cases.honeycomb;

  it("counts the engine's walls, angles and bottoms and gives way as it does", () => {
    expectEngineConstants([honeycomb], c.constants);
    // A naught, and what rounding leaves of one: compared a step away from it.
    const placed = (v: unknown): unknown => (Array.isArray(v) ? v.map(placed) : typeof v === "number" ? v + 1 : v);
    for (const k of c.combs) {
      const comb = k.comb as honeycomb.Comb;
      const name = JSON.stringify(comb);
      const figures = honeycomb.figures(comb);
      expect(Object.keys(k.figures).sort(), name).toEqual(Object.keys(figures).sort());
      for (const [key, value] of Object.entries(k.figures)) {
        expect(differences(placed(value), placed(figures[key as keyof typeof figures])), `${name} ${key}`).toEqual([]);
      }
      const after = [1, 60, 960].map((steps) => honeycomb.relax(comb.width_mm, comb.rise_mm, steps));
      expect(differences(placed(k.after), placed(after)), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.combs[0].comb as honeycomb.Comb;
    const refused = (change: Partial<honeycomb.Comb>) => () => honeycomb.figures({ ...start, ...change });
    expect(refused({ kind: "pentagon" as honeycomb.Comb["kind"] })).toThrow(/triangles, squares/);
    for (const width_mm of [2.9, 9.1, NaN]) expect(refused({ width_mm })).toThrow(/mm wide/);
    for (const rise_mm of [-0.1, 5.1]) expect(refused({ rise_mm })).toThrow(/the upright walls are gone/);
    expect(refused({ raise_mm: 3.1 })).toThrow(/the bottom is raised/);
  });
});

describe("the port of the petrol engine (engine)", () => {
  const c = cases.engine;
  const angles = c.angles.map(([angle]) => angle!);

  it("holds the engine's constants, every angle's gas, every motor's figures, speeds and torques", () => {
    expectEngineConstants([petrolEngine], c.constants);
    const gas = angles.map((a) => [
      a,
      petrolEngine.depthMm(a),
      petrolEngine.advanceMm(a),
      petrolEngine.volumeL(10, a),
      petrolEngine.pressureBar(10, a),
      petrolEngine.temperatureK(10, a),
    ]);
    expect(differences(c.angles, gas)).toEqual([]);
    for (const { motor, figures, speeds, torques } of c.motors) {
      const which = JSON.stringify(motor);
      expect(differences(figures, petrolEngine.figures(motor)), which).toEqual([]);
      const ported = petrolEngine.speedsRpm(motor).filter((_, i) => i % 45 === 0);
      expect(differences(speeds, ported), which).toEqual([]);
      const turning = angles.map((a) => petrolEngine.totalTorqueNm(motor, a));
      expect(differences(torques, turning), which).toEqual([]);
    }
    expect(petrolEngine.efficiency(10, petrolEngine.BURNT_GAMMA)).toBeCloseTo(c.burnt, 12);
  });

  it("refuses what the engine refuses", () => {
    const page: petrolEngine.Motor = { ratio: 10, cylinders: 1, wheel_kg: 10 };
    const refused = (change: Partial<petrolEngine.Motor>) => () => petrolEngine.figures({ ...page, ...change });
    for (const ratio of [3.9, 16.1, NaN]) expect(refused({ ratio })).toThrow(/squeezed/);
    expect(refused({ cylinders: 1.5 })).toThrow(/whole cylinders/);
    for (const cylinders of [0, 7]) expect(refused({ cylinders })).toThrow(/1 to 6 cylinders/);
    for (const wheel_kg of [0.5, 41]) expect(refused({ wheel_kg })).toThrow(/flywheel weighs/);
    expect(() => petrolEngine.depthMm(NaN)).toThrow(/some angle/);
    expect(() => petrolEngine.efficiency(10, 1)).toThrow(/above 1/);
  });
});

describe("the port of the two braking cars (brakes)", () => {
  const c = cases.brakes;

  it("holds the engine's constants, grips, figures, places and speeds", () => {
    expectEngineConstants([brakes], c.constants);
    for (const road of Object.keys(brakes.ROADS) as brakes.Road[]) {
      expect(differences(c.best[road], brakes.bestSlip(road)), road).toEqual([]);
      const grips = c.grips[road].map(([slip]) => [slip, brakes.grip(road, slip)]);
      expect(differences(c.grips[road], grips), road).toEqual([]);
    }
    for (const run of c.runs) {
      const cars = run.cars as brakes.Cars;
      const fast = run.figures.fast_kmh;
      const port = {
        cars,
        figures: brakes.figures(cars),
        ways: run.ways.map(([t]) => [t, brakes.wayM(cars, cars.slow_kmh, t), brakes.wayM(cars, fast, t)]),
        speeds: run.speeds.map(([x]) => [
          x,
          brakes.speedAtKmh(cars, cars.slow_kmh, x),
          brakes.speedAtKmh(cars, fast, x),
        ]),
      };
      expect(differences(run, port), JSON.stringify(cars)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: brakes.Cars = { slow_kmh: 50, more_kmh: 10, reaction_s: 2, road: "dry", brakes: "abs" };
    const refused = (change: Partial<brakes.Cars>) => () => brakes.figures({ ...page, ...change });
    expect(refused({ slow_kmh: 5 })).toThrow(/10 to 200/);
    expect(refused({ more_kmh: -1 })).toThrow(/naught to 100/);
    expect(refused({ reaction_s: NaN })).toThrow(/naught to 5/);
    expect(refused({ road: "sand" as brakes.Road })).toThrow(/the road is/);
    expect(refused({ brakes: "none" as brakes.Brakes })).toThrow(/the brakes are/);
    expect(() => brakes.grip("dry", 1.1)).toThrow(/the slip is/);
    expect(() => brakes.speedAtKmh(page, 50, -1)).toThrow(/a place/);
    expect(() => brakes.wayM(page, 50, Infinity)).toThrow(/time runs on/);
  });
});

describe("the port of the heat pump (heatpump)", () => {
  const c = cases.heatpump;

  it("holds the engine's constants, every machine's figures and propane's pressures", () => {
    expectEngineConstants([heatpump], c.constants);
    for (const { machine, figures } of c.machines) {
      expect(differences(figures, heatpump.figures(machine as heatpump.Machine)), JSON.stringify(machine)).toEqual([]);
    }
    const pressures = c.pressures.map(([celsius]) => [celsius, heatpump.pressureBar(celsius)]);
    expect(differences(c.pressures, pressures)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: heatpump.Machine = { place: "house", cold_c: -7, warm_c: 35, share: 0.38 };
    const refused = (change: Partial<heatpump.Machine>) => () => heatpump.figures({ ...page, ...change });
    expect(refused({ place: "igloo" as heatpump.Place })).toThrow(/warms a house or is a fridge/);
    for (const cold_c of [-26, 21, NaN]) expect(refused({ cold_c })).toThrow(/the cold side/);
    expect(refused({ warm_c: 71 })).toThrow(/the warm side/);
    for (const share of [0.29, 1.01]) expect(refused({ share })).toThrow(/of the limit/);
    expect(() => heatpump.limit(20, 20)).toThrow(/warmer than the cold/);
    expect(() => heatpump.pressureBar(76)).toThrow(/tabulated/);
  });
});

describe("the port of the balls that throttle the steam (governor)", () => {
  const c = cases.governor;

  it("has the engine's constants, figures and live runs", () => {
    expectEngineConstants([governor], c.constants);
    for (const { setup, figures, rest, stepped, freed } of c.setups) {
      const here = setup as governor.Setup;
      expect(differences(figures, governor.figures(here)), JSON.stringify(setup)).toEqual([]);
      expect(differences(rest, governor.atRest(here)), JSON.stringify(setup)).toEqual([]);
      const start = governor.atRest({ ...here, load: 0.5 });
      let y = start;
      for (const [seconds, reached] of stepped as [number, number[]][]) {
        y = governor.step(here, y, seconds);
        expect(differences(reached, y), JSON.stringify(setup)).toEqual([]);
      }
      expect(differences(freed, governor.step({ ...here, regulated: false }, start, 45))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as governor.Setup;
    const refused = (change: Partial<governor.Setup>) => () => governor.figures({ ...page, ...change });
    for (const load of [0.05, 0.95, NaN]) expect(refused({ load })).toThrow(/the load is/);
    for (const gain of [1.9, 21, NaN]) expect(refused({ gain })).toThrow(/a metre of lift/);
    for (const friction of [-0.1, 6.1, NaN]) expect(refused({ friction })).toThrow(/the friction/);
    for (const spin_up_s of [1, 21, NaN]) expect(refused({ spin_up_s })).toThrow(/the flywheel/);
    for (const seconds of [-1, 601, NaN]) {
      expect(() => governor.step(page, governor.atRest(page), seconds)).toThrow(/a run is naught/);
    }
  });
});

describe("the port of the shower (shower)", () => {
  const c = cases.shower;
  const kept = (taps: number[]) => taps.filter((_, n) => n % 60 === 0);

  it("has the engine's constants, figures, taps, pipe and swings", () => {
    expectEngineConstants([shower], c.constants);
    for (const row of c.showers) {
      const s = row.shower as shower.Shower;
      const taps = shower.later(s, [shower.COLD_C], 1200);
      const port = {
        shower: s,
        figures: shower.figures(s),
        taps: kept(taps),
        pipe: [0, 0.01, 1.23, 7.9, 59.7, 61].map((back) => shower.mixedAt(taps, back)),
        felt: kept(shower.feltC(s, 60)),
        kept: shower.later(s, taps, 2600).length,
      };
      expect(differences(row, port), JSON.stringify(s)).toEqual([]);
    }
    for (const [product, waves] of c.swings as [number, number[] | null][]) {
      expect(differences(waves, shower.swing(product)), String(product)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.showers[0].shower as shower.Shower;
    const refused = (change: Partial<shower.Shower>) => () => shower.figures({ ...page, ...change });
    for (const pipe_m of [0.5, 31, NaN]) expect(refused({ pipe_m })).toThrow(/the pipe is/);
    for (const flow_l_min of [3, 21]) expect(refused({ flow_l_min })).toThrow(/litres flow/);
    expect(refused({ hand: "left" as shower.Hand })).toThrow(/the hand is one of/);
    for (const eager of [0, 1.1]) expect(refused({ eager })).toThrow(/the hand turns/);
    for (const own_c of [9, 61]) expect(refused({ own_c })).toThrow(/the tap mixes/);
  });
});

describe("the port of the crank that walks (strider)", () => {
  const c = cases.strider;

  it("has the engine's constants, legs, feet, walks and figures", () => {
    expectEngineConstants([strider], c.constants);
    const offsets = c.offsets.map(([legs]) => [legs, strider.crankOffsets(legs as number)]);
    expect(differences(c.offsets, offsets)).toEqual([]);
    for (const row of c.walkers) {
      const w = row.walker as strider.Walker;
      const path = strider.footPath(w);
      const whole = path.every((p) => p !== null) ? (path as strider.Point[]) : null;
      const walk = whole && strider.gait(whole, w.legs);
      const port = {
        walker: w,
        figures: strider.figures(w),
        poses: c.turns.map((turn) => strider.pose(w, turn)),
        feet: whole && strider.feet(whole, w.legs, 100),
        walk: walk && Array.from({ length: 30 }, (_, n) => [walk.hip[24 * n], walk.way[24 * n], walk.down[24 * n]]),
      };
      expect(differences(row, port), JSON.stringify(w)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.walkers[3].walker as strider.Walker;
    for (const k of [0, 201, NaN]) expect(() => strider.figures({ ...page, k })).toThrow(/1 to 200 cm/);
    for (const legs of [0, 3, 8]) expect(() => strider.figures({ ...page, legs })).toThrow(/1, 2, 4 or 6 legs/);
    expect(() => strider.pose(page, Infinity)).toThrow(/angle is a number/);
  });
});

describe("the port of the rods on pins (linkage)", () => {
  const c = cases.linkage;

  it("has the engine's constants", () => {
    expectEngineConstants([linkage], c.constants);
  });

  it("puts every pin where the engine does, with the same figures", () => {
    for (const k of c.setups) {
      const setup = k.setup as linkage.Setup;
      expect(differences(k.line_cm, linkage.lineCm(setup))).toEqual([]);
      for (const { turn, joints, figures } of k.poses) {
        const name = `${JSON.stringify(setup)} ${turn}`;
        const here = linkage.joints(setup, turn);
        expect(here).toHaveLength(joints.length);
        joints.flat().forEach((v, i) => expect(here.flat()[i], name).toBeCloseTo(v, 9));
        const { off_mm, ...rest } = linkage.figures(setup, turn);
        const { off_mm: engine, ...others } = figures;
        expect(off_mm, name).toBeCloseTo(engine, 8);
        expect(differences(others, rest), name).toEqual([]);
      }
    }
  });

  it("follows the hand to the nearest place on the pen's way", () => {
    const watt = c.setups[0].setup as linkage.Setup;
    const joints = linkage.joints(watt, 25);
    expect(linkage.nearestTurn(watt, 0, joints[4])).toBeCloseTo(25, 1);
    // Back in the middle it stays on the upright branch, not on the one that crosses it.
    expect(linkage.nearestTurn(watt, 20, [0, 0])).toBeCloseTo(0, 1);
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as linkage.Setup;
    const refused = (change: Partial<linkage.Setup>) => () => linkage.figures({ ...page, ...change }, 0);
    expect(refused({ linkage: "hart" as linkage.Kind })).toThrow(/Watt's or Peaucellier's/);
    expect(refused({ beam_cm: 9.9 })).toThrow(/long rods of Watt's/);
    expect(refused({ long_cm: Number.NaN })).toThrow(/long rods of the cell/);
    expect(refused({ pin_cm: 8 })).toThrow(/distance of the pins/);
    expect(() => linkage.figures(page, Number.POSITIVE_INFINITY)).toThrow(/angle is a number/);
  });
});

describe("the port of the crash and its dummy (airbag)", () => {
  const c = cases.airbag;

  it("holds the engine's constants, figures and motions", () => {
    expectEngineConstants([airbag], c.constants);
    for (const run of c.runs) {
      const crash = run.crash as airbag.Crash;
      expect(differences(run.figures, airbag.figures(crash)), JSON.stringify(crash)).toEqual([]);
      const moments = run.moments.map(([t]) => [t, airbag.moment(crash, t as number)]);
      expect(differences(run.moments, moments), JSON.stringify(crash)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: airbag.Crash = { kmh: 50, crumple_m: 0.45, slack_m: 0, hold: "belt" };
    const refused = (change: Partial<airbag.Crash>) => () => airbag.figures({ ...page, ...change });
    expect(refused({ kmh: 5 })).toThrow(/10 to 130/);
    expect(refused({ crumple_m: 0 })).toThrow(/0.02 to 1.5/);
    expect(refused({ slack_m: NaN })).toThrow(/naught to 0.1/);
    expect(refused({ hold: "hands" as airbag.Hold })).toThrow(/the hold is/);
    expect(() => airbag.moment(page, -1)).toThrow(/time runs on/);
  });
});

describe("the port of the hall that rings on (reverb)", () => {
  const c = cases.reverb;

  it("has the engine's constants, figures and faces", () => {
    expectEngineConstants([reverb], c.constants);
    for (const row of c.rooms) {
      const room = row.room as reverb.Room;
      const found = {
        figures: reverb.figures(room),
        faces: reverb.faces(room),
        clap: reverb.clapAt(room),
        crowd: reverb.crowd(room),
      };
      const { figures, faces, clap, crowd } = row;
      expect(differences({ figures, faces, clap, crowd }, found), JSON.stringify(room)).toEqual([]);
    }
    // Sabine's lecture-room by the engine's numbers: bare, and worth twice as much with 146 m of cushion.
    const k = c.constants;
    expect(reverb.foggS(0)).toBeCloseTo((k.SABINE * k.FOGG_M3) / k.FOGG_OPEN_M2, 12);
    for (const metres of [60, k.FOGG_BARE_M, 250]) {
      expect(reverb.foggS(metres) * (1 + metres / k.FOGG_BARE_M)).toBeCloseTo(reverb.foggS(0), 12);
    }
  });

  it("flies the engine's dots from hit to hit and hears them die away alike", () => {
    for (const row of c.rooms) {
      const name = JSON.stringify(row.room);
      const ways = reverb.flights(row.room as reverb.Room);
      expect(
        ways.reduce((sum, way) => sum + way.t.length, 0),
        name,
      ).toBe(row.hits);
      const some = [0, ways.length / 2, ways.length - 1].map((k) => {
        const { t, x, y, z, ln } = ways[k];
        return t.slice(0, 12).map((_, i) => [t[i], x[i], y[i], z[i], ln[i]]);
      });
      expect(differences(row.ways, some), name).toEqual([]);
      const levels = row.levels.map(([t]) => [t, reverb.levelDb(ways, t)]);
      expect(differences(row.levels, levels), name).toEqual([]);
      const end = row.levels[8][0];
      expect(
        differences(
          row.levels.map(([, db]) => db),
          reverb.decay(ways, end, 8),
        ),
        name,
      ).toEqual([]);
      // The levels are the engine's, so the moment they pass 60 dB is too: just before it, more is left.
      const gone = reverb.dotsS(ways);
      const followed = Math.min(...ways.map((way) => way.t[way.t.length - 1]));
      if (gone === null) expect(reverb.levelDb(ways, followed), name).toBeGreaterThan(-reverb.FALL_DB);
      else {
        expect(reverb.levelDb(ways, gone), name).toBeLessThanOrEqual(-reverb.FALL_DB);
        expect(reverb.levelDb(ways, gone * (1 - 1e-9)), name).toBeGreaterThan(-reverb.FALL_DB);
      }
      // On its way between two hits a dot is on the line from one to the other.
      // The last two: in the tall shaft the first dot has only the clap and one hit.
      const way = ways[0];
      const last = way.t.length - 1;
      const middle = reverb.placeAt(way, (way.t[last - 1] + way.t[last]) / 2);
      expect(middle.x).toBeCloseTo((way.x[last - 1] + way.x[last]) / 2, 9);
      expect(middle.z).toBeCloseTo((way.z[last - 1] + way.z[last]) / 2, 9);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.rooms[0].room as reverb.Room;
    const refused = (change: Partial<reverb.Room>) => () => reverb.figures({ ...page, ...change });
    expect(refused({ length_m: 1.9 })).toThrow(/length is 2 to 60/);
    expect(refused({ width_m: 41 })).toThrow(/width is 2 to 40/);
    expect(refused({ height_m: Number.NaN })).toThrow(/height is 2 to 30/);
    expect(refused({ walls: "gold" as reverb.Material })).toThrow(/the materials are/);
    for (const people of [-1, 1827, 1.5]) expect(refused({ people })).toThrow(/floor and galleries/);
    expect(refused({ cushions_m2: 501 })).toThrow(/naught to 500/);
    expect(() => reverb.levelDb(reverb.flights(page), -1)).toThrow(/naught or more/);
    expect(() => reverb.foggS(-1)).toThrow(/naught or more/);
  });
});

describe("the lockstitch's port (sewing)", () => {
  const c = cases.sewing;

  it("has the engine's constants, figures and moments", () => {
    expectEngineConstants([sewing], c.constants);
    for (const { seam, figures } of c.seams) {
      expect(differences(figures, sewing.figures(seam)), JSON.stringify(seam)).toEqual([]);
    }
    for (const { turns, loose, moment } of c.moments) {
      expect(differences(moment, sewing.moment(turns, loose)), `${turns} ${loose}`).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.seams[0].seam;
    const refused = (change: Partial<sewing.Seam>) => () => sewing.figures({ ...page, ...change });
    const wrong = [{ stitch: 0.9 }, { stitch: NaN }, { cloth: 6.1 }, { pull: 0.2 }, { rate: 6001 }, { bobbin: 9 }];
    for (const change of wrong) {
      expect(refused(change), JSON.stringify(change)).toThrow(/lies between/);
    }
    for (const turns of [-0.1, NaN, Infinity]) expect(() => sewing.moment(turns, true)).toThrow(/handwheel/);
  });
});

describe("the port of the mains' frequency (mains)", () => {
  const c = cases.mains;

  it("has the engine's constants, figures and runs", () => {
    expectEngineConstants([mains], c.constants);
    for (const row of c.setups) {
      const s = row.setup as mains.Setup;
      const port = {
        setup: s,
        figures: mains.figures(s),
        minute: mains.run(s, 60, 80),
        quarter: mains.run(s, 900, 1200),
      };
      expect(differences(row, port), JSON.stringify(s)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as mains.Setup;
    const refused = (change: Partial<mains.Setup>) => () => mains.figures({ ...page, ...change });
    for (const missing_gw of [-1, 6.1, NaN]) expect(refused({ missing_gw })).toThrow(/drop out/);
    for (const load_gw of [99, 451]) expect(refused({ load_gw })).toThrow(/the load is/);
    for (const start_s of [2, 16]) expect(refused({ start_s })).toThrow(/the starting time is/);
    expect(refused({ reserve_gw: 7 })).toThrow(/the reserve is/);
    for (const ramp_s of [1, 31]) expect(refused({ ramp_s })).toThrow(/the reserve arrives/);
    for (const seconds of [0, 3601, NaN]) expect(() => mains.run(page, seconds, 1)).toThrow(/a run is/);
    for (const every of [0, 1.5]) expect(() => mains.run(page, 60, every)).toThrow(/a moment is kept/);
  });
});

describe("the port of the power line (powerline)", () => {
  const c = cases.powerline;

  it("has the engine's constants, wires and figures", () => {
    expectEngineConstants([powerline], c.constants);
    // The slider's wires: the page's own, and twice its aluminium with half its resistance.
    expect(powerline.ohmPerKmOf(powerline.WIRE_MM2)).toBeCloseTo(powerline.WIRE_OHM_KM, 12);
    expect(powerline.ohmPerKmOf(2 * powerline.WIRE_MM2)).toBeCloseTo(powerline.WIRE_OHM_KM / 2, 12);
    for (const k of c.lines) {
      const line = k.line as powerline.Line;
      expect(differences(k.figures, powerline.figures(line)), JSON.stringify(line)).toEqual([]);
      expect(differences(k.figures.lost_share, powerline.lostShare(line)), JSON.stringify(line)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.lines[0].line as powerline.Line;
    const refused = (change: Partial<powerline.Line>) => () => powerline.figures({ ...page, ...change });
    for (const voltage_v of [9, 2.1e6, NaN]) expect(refused({ voltage_v })).toThrow(/the voltage is/);
    for (const power_w of [0, 1.1e10]) expect(refused({ power_w })).toThrow(/the town asks for/);
    for (const length_km of [0, 2001]) expect(refused({ length_km })).toThrow(/the line is/);
    for (const ohm_per_km of [0, 101]) expect(refused({ ohm_per_km })).toThrow(/a wire has 0.001/);
    expect(() => powerline.ohmPerKmOf(0)).toThrow(/some aluminium/);
  });
});

describe("the port of the rocket in stages (staging)", () => {
  const c = cases.staging;

  it("holds the engine's constants, every rocket's figures, its moments and the largest payloads", () => {
    expectEngineConstants([staging], c.constants);
    for (const { rocket, figures, moments } of c.rockets) {
      const r = rocket as staging.Rocket;
      expect(differences(figures, staging.figures(r)), JSON.stringify(rocket)).toEqual([]);
      for (const { burnt, moment } of moments) expect(differences(moment, staging.moment(r, burnt))).toEqual([]);
    }
    for (const { stages, structure, exhaust, share } of c.payloads) {
      expect(differences(share, staging.mostPayload(stages ?? Infinity, structure, exhaust))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: staging.Rocket = {
      rocket: "model",
      tanks: "drop",
      stages: 3,
      structure: 0.1,
      payload: 0.02,
      exhaust_km_s: 3.4,
    };
    const refused = (change: Partial<staging.Rocket>) => () => staging.figures({ ...page, ...change });
    expect(refused({ rocket: "tintin" as staging.Rocket["rocket"] })).toThrow(/the page's own or the Saturn V/);
    expect(refused({ tanks: "lost" as staging.Rocket["tanks"] })).toThrow(/dropped or kept/);
    for (const stages of [0, 2.5, 5]) expect(refused({ stages })).toThrow(/1 to 4 stages/);
    for (const structure of [0.02, 0.26, NaN]) expect(refused({ structure })).toThrow(/of a stage/);
    expect(refused({ payload: 0 })).toThrow(/of the rocket/);
    expect(refused({ exhaust_km_s: 6 })).toThrow(/the exhaust leaves/);
    expect(() => staging.moment(page, 3.1)).toThrow(/burnt runs/);
  });
});

describe("the port of the word in another colour (stroop)", () => {
  const c = cases.stroop;

  it("deals the engine's cards on the engine's constants", () => {
    expectEngineConstants([stroop], c.constants);
    for (const { seed, count, cards } of c.sessions) {
      expect(differences(cards, stroop.session(seed, count)), String(seed)).toEqual([]);
    }
  });

  it("walks, answers and compares as the engine does", () => {
    for (const row of c.readers) {
      const name = JSON.stringify(row.reader);
      expect(differences(row.figures, stroop.figures(row.reader)), name).toEqual([]);
      const middles = [true, false].map((fits) => {
        const path = stroop.middlePath(row.reader, fits);
        return [path.length, path[Math.floor(path.length / 2)], path[path.length - 1]];
      });
      expect(differences(row.middles, middles), name).toEqual([]);
      const walks = row.walks.map(([seed, fits]) => {
        const path = stroop.walk(row.reader, fits as boolean, seed as number);
        return [seed, fits, path.slice(0, 40)];
      });
      expect(differences(row.walks, walks), name).toEqual([]);
      const [short, long] = [stroop.take(row.reader, 1935, 24), stroop.take(row.reader, 7, 48)];
      const runs = [short, long, short.slice(0, 4)].map((answers) => ({
        answers,
        found: stroop.compare(answers, 1935),
      }));
      expect(differences(row.runs, runs), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.readers[0].reader;
    const refused = (change: Partial<stroop.Reader>) => () => stroop.figures({ ...page, ...change });
    for (const word of [-0.1, 0.7, NaN]) expect(refused({ word })).toThrow(/the word's lean/);
    for (const colour of [0, 0.7]) expect(refused({ colour })).toThrow(/the colour's lean/);
    for (const first of [-0.1, 1.1]) expect(refused({ first })).toThrow(/first share/);
    for (const shift_ms of [9, 401]) expect(refused({ shift_ms })).toThrow(/the attention shifts/);
    for (const barrier of [4, 26, 10.5]) expect(refused({ barrier })).toThrow(/whole steps away/);
    for (const rest_ms of [-1, 1001]) expect(refused({ rest_ms })).toThrow(/seeing and pressing/);
    for (const count of [0, 12, 104]) expect(() => stroop.deck(1, count)).toThrow(/in eights/);
    expect(() => stroop.session(-1, 24)).toThrow(/32 bits/);
    expect(() => stroop.median([])).toThrow(/no times/);
  });
});

describe("the port of the lamps and keys (choice)", () => {
  const c = cases.choice;

  it("lights the engine's lamps on the engine's constants", () => {
    expectEngineConstants([choice], c.constants, ["OLDER_MS", "OPPOSITE_BIT_MS", "LAG_MS"]);
    for (const { seed, repeats, trials } of c.sessions) {
      expect(differences(trials, choice.session(seed, repeats)), String(seed)).toEqual([]);
      const waits = trials.map((_, k) => choice.waitMs(seed, k));
      const drawn = trials.map((trial) => trial.wait_ms);
      expect(differences(drawn, waits), String(seed)).toEqual([]);
    }
    for (const [lamps, halvings] of c.questions) expect(choice.halvings(lamps)).toBe(halvings);
  });

  it("answers, fits and compares as the engine does", () => {
    expect(differences(c.lines[0], choice.fit(choice.MEASURED_LAMPS, choice.YOUNG_MS))).toEqual([]);
    for (const row of c.choosers) {
      const name = JSON.stringify(row.chooser);
      expect(differences(row.shares, choice.shares(row.chooser)), name).toEqual([]);
      expect(differences(row.figures, choice.figures(row.chooser)), name).toEqual([]);
      const [short, long] = [choice.take(row.chooser, 1952, 8), choice.take(row.chooser, 7, 16)];
      const runs = [short, long, short.slice(0, 20)].map((answers) => ({
        answers,
        found: choice.compare(answers, 1952),
      }));
      expect(differences(row.runs, runs), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.choosers[0].chooser;
    const refused = (change: Partial<choice.Chooser>) => () => choice.figures({ ...page, ...change });
    for (const lamps of [0, 17, 2.5]) expect(refused({ lamps })).toThrow(/1 to 16 lamps/);
    for (const lean of [-0.1, 1.1]) expect(refused({ lean })).toThrow(/preferred/);
    for (const start_ms of [99, 601, NaN]) expect(refused({ start_ms })).toThrow(/100 to 600/);
    for (const bit_ms of [-1, 201]) expect(refused({ bit_ms })).toThrow(/naught to 200/);
    for (const repeats of [0, 2, 51]) expect(() => choice.session(1, repeats)).toThrow(/3 to 50/);
    expect(() => choice.session(-1, 8)).toThrow(/32 bits/);
    expect(() => choice.fit([4, 4], [1, 2])).toThrow(/two numbers of lamps/);
  });
});

describe("the port of the boost from Jupiter (slingshot)", () => {
  const c = cases.slingshot;

  it("has the engine's constants", () => {
    expectEngineConstants([slingshot], c.constants);
  });

  it("flies past Jupiter as the engine does", () => {
    for (const k of c.flybys) {
      const name = JSON.stringify(k.flyby);
      const span = slingshot.halfSpanS(k.flyby);
      expect(differences(k.half_span_s, span), name).toEqual([]);
      expect(differences(k.hit_s, slingshot.hitS(k.flyby)), name).toEqual([]);
      expect(differences(k.figures, slingshot.figures(k.flyby)), name).toEqual([]);
      for (const { share, moment } of k.moments) {
        expect(differences(moment, slingshot.at(k.flyby, share * span)), `${name} ${share}`).toEqual([]);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page: slingshot.Flyby = { aim_mkm: 1.92, speed_km_s: 7.6, angle_deg: 131 };
    expect(() => slingshot.figures({ ...page, aim_mkm: 6.1 })).toThrow(/6 million km/);
    expect(() => slingshot.figures({ ...page, speed_km_s: 3.9 })).toThrow(/4 to 12 km/);
    expect(() => slingshot.halfSpanS({ ...page, angle_deg: Number.NaN })).toThrow(/10 to 170/);
    expect(() => slingshot.at(page, 1e7)).toThrow(/flight shown/);
  });
});

describe("the port of the falling weight that throws (trebuchet)", () => {
  const c = cases.trebuchet;

  it("throws the page's 87 metres without a sling, as the engine's unit test has them", () => {
    expect(Math.round(trebuchet.withoutSlingM(c.throws[0].setup))).toBe(87);
  });

  it("has the engine's constants, throws, flights, energies and swings", () => {
    expectEngineConstants([trebuchet], c.constants);
    const { long_m, short_m, hanger_m, beam_kg, start_deg } = c.machine;
    expect(differences({ long_m, short_m, hanger_m, beam_kg, start_deg }, trebuchet.MACHINE)).toEqual([]);
    expect(differences(c.height_m, trebuchet.HEIGHT_M)).toEqual([]);
    for (const { setup, figures, count, moments, flown, swung } of c.throws) {
      const here = setup as trebuchet.Setup;
      const thrown = trebuchet.run(here);
      const last = thrown[thrown.length - 1].y;
      expect(thrown, JSON.stringify(setup)).toHaveLength(count);
      expect(differences(figures, trebuchet.figures(here, thrown)), JSON.stringify(setup)).toEqual([]);
      const kept = moments.map(({ at }) => {
        const { t, y, sliding } = thrown[at];
        return { at, t, y, sliding, energies: trebuchet.energies(here, y), weight: trebuchet.weightAt(y) };
      });
      expect(differences(moments, kept), JSON.stringify(setup)).toEqual([]);
      const path = trebuchet.airPath(here, last);
      expect(differences(flown, [path.length, path[Math.floor(path.length / 2)], path[path.length - 1]])).toEqual([]);
      const later = swung.map(([seconds]) => [seconds, trebuchet.swing(here, last, seconds as number)]);
      expect(differences(swung, later), JSON.stringify(setup)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.throws[0].setup as trebuchet.Setup;
    const refused = (change: Partial<trebuchet.Setup>) => () => trebuchet.run({ ...page, ...change });
    for (const weight_kg of [0, 2e6, NaN]) expect(refused({ weight_kg })).toThrow(/have a mass/);
    for (const ball_kg of [0, 2e5, NaN]) expect(refused({ ball_kg })).toThrow(/have a mass/);
    for (const sling_m of [0, 51, NaN]) expect(refused({ sling_m })).toThrow(/the sling is above/);
    for (const hook_deg of [-1, 91, NaN]) expect(refused({ hook_deg })).toThrow(/the hook stands/);
    expect(refused({ weight_kg: 2000, ball_kg: 100, sling_m: 3, hook_deg: 90 })).toThrow(/does not throw/);
    expect(refused({ weight_kg: 500, ball_kg: 100 })).toThrow(/does not throw/);
    const { y } = trebuchet.run(page)[0];
    for (const seconds of [-1, 61, NaN]) expect(() => trebuchet.swing(page, y, seconds)).toThrow(/swings on/);
  });
});

describe("the port of the colour that is not there (afterimage)", () => {
  const c = cases.afterimage;

  it("has the engine's constants, figures, hues and fading", () => {
    expectEngineConstants([afterimage], c.constants);
    for (const row of c.stares) {
      expect(differences(row.figures, afterimage.figures(row.stare)), JSON.stringify(row.stare)).toEqual([]);
    }
    for (const [hue, after] of c.modelled) expect(afterimage.modelledDeg(hue)).toBeCloseTo(after, 6);
    for (const [on, off, share] of c.strengths) expect(afterimage.strength(on, off)).toBeCloseTo(share, 9);
  });

  it("refuses what the engine refuses", () => {
    const page: afterimage.Stare = { hue_deg: 135, stare_s: 20, wall_m: 2 };
    const refused = (change: Partial<afterimage.Stare>) => () => afterimage.figures({ ...page, ...change });
    for (const hue_deg of [-1, 360, NaN]) expect(refused({ hue_deg })).toThrow(/a hue is/);
    for (const stare_s of [0.5, 61]) expect(refused({ stare_s })).toThrow(/a stare lasts/);
    for (const wall_m of [0.4, 11]) expect(refused({ wall_m })).toThrow(/the wall is/);
    expect(() => afterimage.strength(-1)).toThrow(/times are/);
  });
});

describe("the port of the row of growing dominoes (dominoes)", () => {
  const c = cases.dominoes;

  it("has the engine's constants, and its largest factor for every gap and thickness", () => {
    expectEngineConstants([dominoes], c.constants);
    for (const [gap, thickness, most] of c.limits) {
      expect(differences(most, dominoes.mostFactor(gap, thickness)), `${gap} ${thickness}`).toEqual([]);
    }
  });

  it("lets every row fall as the engine does, stage by stage and at every moment", () => {
    for (const k of c.rows) {
      const name = JSON.stringify(k.row);
      const run = dominoes.stages(k.row);
      expect(differences(k.stages, run), name).toEqual([]);
      expect(differences(k.figures, dominoes.figures(k.row)), name).toEqual([]);
      const stones = k.stones.map(([n]) => [
        n,
        dominoes.heightM(k.row, n),
        dominoes.massKg(k.row, n),
        dominoes.tipJ(k.row, n),
        dominoes.storeJ(k.row, n),
      ]);
      expect(differences(k.stones, stones), name).toEqual([]);
      for (const { t, leading, tilts } of k.moments) {
        expect(differences(leading, dominoes.leading(run, t)), `${name} ${t}`).toEqual([]);
        expect(differences(tilts, dominoes.tilts(k.row, run, t)), `${name} ${t}`).toEqual([]);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page: dominoes.Row = { factor: 1.5, gap: 0.35, thickness: 0.125, first_m: 0.008, stones: 13, knock: 1.5 };
    const refused = (change: Partial<dominoes.Row>) => () => dominoes.figures({ ...page, ...change });
    expect(refused({ factor: 0.9 })).toThrow(/times the last/);
    expect(refused({ gap: 0.01 })).toThrow(/next stone's height/);
    expect(refused({ thickness: Number.NaN })).toThrow(/height thick/);
    expect(refused({ first_m: 1 })).toThrow(/4 to 50 mm/);
    expect(refused({ stones: 1 })).toThrow(/whole stones/);
    expect(refused({ stones: 2.5 })).toThrow(/whole stones/);
    expect(refused({ knock: 0 })).toThrow(/first stone needs/);
    expect(() => dominoes.heightM(page, 13)).toThrow(/no such stone/);
    expect(() => dominoes.tilts(page, dominoes.stages(page), -1)).toThrow(/after the knock/);
    expect(() => dominoes.mostFactor(1, 0.125)).toThrow(/next stone's height/);
  });
});

describe("the port of the boomerang that comes back (boomerang)", () => {
  const c = cases.boomerang;

  it("has the engine's constants", () => {
    expectEngineConstants([boomerang], c.constants);
  });

  it("flies every throw as the engine does, to the same end", () => {
    for (const k of c.throws) {
      const name = JSON.stringify(k.throw);
      expect(differences(k.figures, boomerang.figures(k.throw)), name).toEqual([]);
      const { moments, ...end } = boomerang.flight(k.throw);
      const { ended, farthest_m, highest_m, miss_m } = k;
      expect(differences({ ended, farthest_m, highest_m, miss_m }, end), name).toEqual([]);
      expect(moments, name).toHaveLength(k.count);
      const kept = k.moments.map(([i]) => [i, moments[i as number]]);
      expect(differences(k.moments, kept), name).toEqual([]);
      expect(differences(k.last, moments[moments.length - 1]), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.throws[0].throw;
    expect(() => boomerang.flight({ ...page, speed_ms: 9 })).toThrow(/10 to 30 m/);
    expect(() => boomerang.flight({ ...page, spin_rev_s: 31 })).toThrow(/10 to 30 times/);
    expect(() => boomerang.flight({ ...page, lean_deg: -1 })).toThrow(/0 to 90 degrees/);
    expect(() => boomerang.figures({ ...page, climb_deg: 21 })).toThrow(/0 to 20 degrees/);
    expect(() => boomerang.figures({ ...page, mass_g: Number.NaN })).toThrow(/50 to 120 grams/);
    expect(() => boomerang.figures({ ...page, lift: 0.3 })).toThrow(/0 to 0.25/);
  });
});

describe("the port of the hoop that does not fall (hulahoop)", () => {
  const c = cases.hulahoop;

  it("has the engine's constants, figures and live runs", () => {
    expectEngineConstants([hulahoop], c.constants);
    for (const k of c.setups) {
      const here = k.setup as hulahoop.Setup;
      const name = JSON.stringify(here);
      expect(differences(k.figures, hulahoop.figures(here)), name).toEqual([]);
      expect(differences(k.settled, hulahoop.settled(here)), name).toEqual([]);
      const shares = k.shares.map(([z]) => [z, hulahoop.share(here, z)]);
      expect(differences(k.shares, shares), name).toEqual([]);
      let y = hulahoop.launched(here);
      expect(differences(k.launched, y), name).toEqual([]);
      // How far it swings about being in step: by the launch alone at first, by the lag alone once settled.
      expect(hulahoop.wobble(here, y), name).toBeCloseTo(Math.abs(here.launch - 1), 12);
      const angle = 2 * Math.sin((-k.figures.lag_deg * Math.PI) / 360);
      const lagging = angle / (here.beat_hz * k.figures.swing_s);
      expect(hulahoop.wobble(here, k.settled as unknown as hulahoop.State), name).toBeCloseTo(lagging, 9);
      for (const { seconds, state, ended } of k.stepped) {
        y = hulahoop.step(here, y, seconds);
        expect(differences(state, y), name).toEqual([]);
        expect(hulahoop.ended(here, y), name).toBe(ended);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as hulahoop.Setup;
    const refused = (change: Partial<hulahoop.Setup>) => () => hulahoop.figures({ ...page, ...change });
    for (const beat_hz of [0.4, 3.1, NaN]) expect(refused({ beat_hz })).toThrow(/circles a second/);
    for (const swing_m of [0.009, 0.11, NaN]) expect(refused({ swing_m })).toThrow(/a radius of/);
    for (const hoop_m of [0.5, 1.3, NaN]) expect(refused({ hoop_m })).toThrow(/m across/);
    for (const launch of [-0.1, 2.1, NaN]) expect(refused({ launch })).toThrow(/launched at/);
    for (const seconds of [-1, 601, NaN]) {
      expect(() => hulahoop.step(page, hulahoop.launched(page), seconds)).toThrow(/a run is naught/);
    }
  });
});

describe("the port of the twelve fifths (temperament)", () => {
  const c = cases.temperament;

  it("tunes, counts and plays as the engine does", () => {
    expectEngineConstants([temperament], c.constants);
    // A naught, and what rounding leaves of one: compared a step away from it.
    const placed = (v: number | number[]) => (Array.isArray(v) ? v.map((x) => x + 1) : v + 1);
    for (const k of c.tunings) {
      const tuning = k.tuning as temperament.Tuning;
      const name = JSON.stringify(tuning);
      const figures = temperament.figures(tuning);
      expect(Object.keys(k.figures).sort(), name).toEqual(Object.keys(figures).sort());
      for (const [key, value] of Object.entries(k.figures)) {
        const ours = figures[key as keyof typeof figures];
        expect(differences(placed(value), placed(ours)), `${name} ${key}`).toEqual([]);
      }
      expect(differences(k.fifths, temperament.laidFifths(tuning)), name).toEqual([]);
      const voices = temperament.voicesHz(figures.root_hz, figures.third_hz, figures.fifth_hz);
      expect(differences(k.voices, voices), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.tunings[0].tuning as temperament.Tuning;
    const refused = (change: Partial<temperament.Tuning>) => () => temperament.figures({ ...start, ...change });
    expect(refused({ kind: "just" as temperament.Tuning["kind"] })).toThrow(/chain of equal fifths/);
    for (const narrowed_ct of [-0.1, 7.1, NaN]) expect(refused({ narrowed_ct })).toThrow(/narrowed by 0 to 7/);
    for (const key of [-1, 12, 2.5]) expect(refused({ key })).toThrow(/the key is a whole number/);
    for (const laid of [-1, 13]) expect(refused({ laid })).toThrow(/the fifths laid/);
  });
});

describe("the port of the Moon that brakes the day (moonbrake)", () => {
  const c = cases.moonbrake;

  it("finds the engine's two meetings, rates and figures", () => {
    expectEngineConstants([moonbrake], c.constants);
    expect(differences(c.meetings, moonbrake.MEETINGS)).toEqual([]);
    const rates = c.rates.map(([a]) => [a, moonbrake.earthRate(a), moonbrake.moonRate(a)]);
    expect(differences(c.rates, rates)).toEqual([]);
    for (const { setup, distance_m, figures } of c.setups) {
      const name = JSON.stringify(setup);
      expect(differences(distance_m, moonbrake.distanceM(setup)), name).toEqual([]);
      expect(differences(figures, moonbrake.figures(setup)), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const refused = (at_ga: number, friction: number) => () => moonbrake.figures({ at_ga, friction });
    for (const at of [-4.5, 16.1, Number.NaN]) expect(refused(at, 1)).toThrow(/the time runs from/);
    for (const friction of [0.1, 1.6, Number.NaN]) expect(refused(0, friction)).toThrow(/the friction is/);
  });
});

describe("the port of the star that shifts (lensing)", () => {
  const c = cases.lensing;

  it("finds the engine's pictures, rays, stars of 1919 and figures", () => {
    expectEngineConstants([lensing], c.constants);
    for (const { setup, figures } of c.setups) {
      expect(differences(figures, lensing.figures(setup as lensing.Setup)), JSON.stringify(setup)).toEqual([]);
    }
    expect(differences(c.stars, lensing.stars())).toEqual([]);
    for (const [x, y, pull, found] of c.images as [number, number, number, number[]][]) {
      expect(differences(found, lensing.images(x, y, pull)), `${x}, ${y}, ${pull}`).toEqual([]);
    }
    for (const [b, z, focus, high] of c.rays as [number, number, number | null, number][]) {
      expect(lensing.ray(b, z, focus), `${b}, ${z}, ${focus}`).toBeCloseTo(high, 12);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as lensing.Setup;
    const refused = (change: Partial<lensing.Setup>) => () => lensing.figures({ ...page, ...change });
    expect(refused({ sky: "moon" as lensing.Sky })).toThrow(/the sky is one of/);
    expect(refused({ law: "hooke" as lensing.Law })).toThrow(/the law is one of/);
    for (const mass of [-0.1, 3.1, Number.NaN]) expect(refused({ mass })).toThrow(/0 to 3 suns/);
    for (const away_au of [0.5, 2001]) expect(refused({ away_au })).toThrow(/1 to 2000 AU/);
    expect(refused({ x: 6.1 })).toThrow(/to the side/);
    expect(refused({ y: -5.6 })).toThrow(/to the side/);
  });
});

describe("the port of the rock that flows upwards (waterfall)", () => {
  const c = cases.waterfall;

  it("has the engine's constants", () => {
    expectEngineConstants([waterfall], c.constants);
  });

  it("gives the engine's figures, tiredness and picture for every look", () => {
    for (const { look, figures, moments } of c.looks) {
      const name = JSON.stringify(look);
      expect(differences(figures, waterfall.figures(look)), name).toEqual([]);
      for (const { at_s, tired, fallen } of moments) {
        const { down, up } = waterfall.tiredness(look, at_s);
        expect(differences(tired, [down, up]), `${name} ${at_s}`).toEqual([]);
        expect(differences(fallen, waterfall.fallen(look, at_s)), `${name} ${at_s}`).toEqual([]);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page: waterfall.Look = { down_s: 30, up_s: 0, tire_s: 15, notice: 0.25 };
    const refused = (change: Partial<waterfall.Look>) => () => waterfall.figures({ ...page, ...change });
    for (const down_s of [-1, 601, NaN]) expect(refused({ down_s })).toThrow(/the water falls/);
    expect(refused({ up_s: -1 })).toThrow(/the water climbs/);
    expect(refused({ tire_s: 0 })).toThrow(/the cells tire/);
    for (const notice of [0, 1]) expect(refused({ notice })).toThrow(/the least difference/);
    expect(() => waterfall.tiredness(page, -1)).toThrow(/the time runs/);
    expect(() => waterfall.fallen(page, NaN)).toThrow(/the time runs/);
  });
});

describe("the port of where the sound comes from (locate)", () => {
  const c = cases.locate;

  it("has the engine's constants, every listening's figures and the pressure on the ball", () => {
    const told = ["JUST_DEG", "WORST_DEG", "WORST_HZ", "HELPS_DEG", "SETTLES_DEG"];
    expectEngineConstants([locate], c.constants, told);
    for (const { listening, figures } of c.listenings) {
      const s = listening as locate.Listening;
      expect(differences(figures, locate.figures(s)), JSON.stringify(listening)).toEqual([]);
    }
    for (const [ka, cosGamma, re, im] of c.surface) {
      expect(differences([re, im], locate.surface(ka, cosGamma)), `${ka} ${cosGamma}`).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: locate.Listening = {
      source_deg: 40,
      turn_deg: 0,
      before_deg: 0,
      radius_cm: 8.75,
      kind: "click",
      pitch_hz: 500,
    };
    const refused = (change: Partial<locate.Listening>) => () => locate.figures({ ...page, ...change });
    for (const source_deg of [-181, 181, NaN]) expect(refused({ source_deg })).toThrow(/-180 to 180/);
    expect(refused({ turn_deg: 61 })).toThrow(/turns up to 60/);
    expect(refused({ before_deg: -61 })).toThrow(/turns up to 60/);
    expect(refused({ radius_cm: 5.9 })).toThrow(/6 to 12 cm/);
    expect(refused({ kind: "song" as locate.SoundKind })).toThrow(/a click or a tone/);
    for (const pitch_hz of [49, 8001, NaN]) expect(refused({ pitch_hz })).toThrow(/50 to 8000 Hz/);
  });
});

describe("the port of what can be left out (masking)", () => {
  const c = cases.masking;

  it("has the engine's constants and curves", () => {
    // What a source measured and the usual mp3 are the text's alone.
    expectEngineConstants([masking], c.constants, ["MP3_KBIT", "NOISE_HIDDEN_DB", "BEFORE_MS", "AFTER_MS"]);
    const loud = c.loud.map(([hz, db]): masking.Tone => [hz, db]);
    for (const { hz, bark, quiet, threshold } of c.curve) {
      expect(differences(bark, masking.bark(hz)), `bark ${hz}`).toEqual([]);
      expect(differences(quiet, masking.quietDb(hz)), `quiet ${hz}`).toEqual([]);
      expect(differences(threshold, masking.thresholdDb(hz, loud)), `threshold ${hz}`).toEqual([]);
    }
    expect(differences(c.cd_kbit, [masking.cdKbit(), masking.cdKbit(1)])).toEqual([]);
  });

  it("judges the engine's sounds tone by tone and counts the same bits", () => {
    for (const { sound, figures } of c.sounds) {
      expect(differences(figures, masking.figures(sound as masking.Sound)), JSON.stringify(sound)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.sounds[0].sound as masking.Sound;
    const refused = (change: Partial<masking.Sound>) => () => masking.figures({ ...start, ...change });
    expect(refused({ kind: "noise" as masking.Kind })).toThrow(/two tones or a chord/);
    expect(refused({ a_hz: 49 })).toThrow(/pitch in Hz is 50 to 15000/);
    expect(refused({ b_db: 91 })).toThrow(/level in dB is 0 to 90/);
    expect(refused({ chord_db: NaN })).toThrow(/level in dB/);
    expect(refused({ root_hz: 801 })).toThrow(/lowest note in Hz is 50 to 800/);
    expect(refused({ fall_db: 2 })).toThrow(/fall per octave in dB is 3 to 24/);
  });
});

describe("the port of the tap for the current (transistor)", () => {
  const c = cases.transistor;

  it("has the engine's constants", () => {
    const ofTheSheet = ["MOST_A", "GATE_LEAK_A", "GATE_LEAK_AT_V", "THRESHOLD_LEAST_V", "THRESHOLD_MOST_V"];
    const notPorted = [...ofTheSheet, "SHEET_AT_5V_A", "FIRST_CHIP", "PHONE_CHIP"];
    expectEngineConstants([transistor], c.constants, notPorted);
  });

  // The channel and its dots are the drawing's alone; the engine's law holds them.
  const channels: [number, number][] = [
    [1.4, 0.8],
    [0.5, 3.4],
    [2.9, 0.1],
  ];

  it("carries the law's current at every place of the drawn channel", () => {
    for (const [over, drain] of channels) {
      const deep = (place: number) => transistor.channelV(over, drain, place);
      for (const place of [0.1, 0.5, 0.9]) {
        const flow = (-deep(place) * (deep(place + 1e-5) - deep(place - 1e-5))) / 2e-5;
        const law = transistor.currentA(transistor.THRESHOLD_V + over, drain);
        expect((transistor.K_A_V2 * flow) / law).toBeCloseTo(1, 5);
      }
    }
    expect(transistor.channelV(1.4, 3, 1)).toBe(0);
    expect(transistor.channelV(-0.1, 1, 0.5)).toBe(0);
    expect(transistor.channelV(1.4, 0, 1)).toBe(1.4);
  });

  it("sets the dots as dense as the electrons stand", () => {
    const pieces = 4000;
    for (const [over, drain] of channels) {
      const charge = Array.from({ length: pieces }, (_, i) => transistor.channelV(over, drain, (i + 0.5) / pieces));
      const sum = (part: number[]) => part.reduce((a, b) => a + b, 0);
      for (const share of [0.25, 0.5, 0.8]) {
        const behind = Math.round(transistor.carrierPlace(over, drain, share) * pieces);
        expect(Math.abs(sum(charge.slice(0, behind)) / sum(charge) - share)).toBeLessThan(1e-3);
      }
      expect(transistor.carrierPlace(over, drain, 0)).toBeCloseTo(0, 9);
      expect(transistor.carrierPlace(over, drain, 1)).toBeCloseTo(1, 9);
    }
    expect(transistor.carrierPlace(1, 0, 0.3)).toBe(0.3);
  });

  it("gives the engine's working points and pairs", () => {
    for (const { setup, figures } of c.setups) {
      expect(differences(figures, transistor.figures(setup as transistor.Setup)), JSON.stringify(setup)).toEqual([]);
    }
    const pairs = c.pairs.map(([v]) => [v, transistor.pair(v as number)]);
    expect(differences(c.pairs, pairs)).toEqual([]);
  });

  it("gives the engine's swing and what is left below the threshold", () => {
    const swings = c.swings.map(([k]) => [k, transistor.swingV(k)]);
    expect(differences(c.swings, swings)).toEqual([]);
    const shares = c.shares.map(([v, s]) => [v, s, transistor.leftShare(v, s)]);
    expect(differences(c.shares, shares)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: transistor.Setup = { kind: "one", gate_v: 2.6, supply_v: 5, load_ohm: 50 };
    const refused = (change: Partial<transistor.Setup>) => () => transistor.figures({ ...page, ...change });
    for (const gate_v of [-0.1, 5.1, NaN]) expect(refused({ gate_v })).toThrow(/the gate has/);
    expect(refused({ supply_v: 9 })).toThrow(/the supply gives/);
    expect(refused({ load_ohm: 10 })).toThrow(/the lamp has/);
    expect(refused({ kind: "three" as transistor.Kind })).toThrow(/one transistor or a pair/);
    expect(() => transistor.currentA(3, -1)).toThrow(/the drain is/);
    expect(() => transistor.channelV(1, 1, 2)).toThrow(/a place in the channel/);
    expect(() => transistor.carrierPlace(0, 1, 0.5)).toThrow(/a share is/);
    expect(() => transistor.swingV(0)).toThrow(/a temperature/);
    expect(() => transistor.leftShare(-1, 0.06)).toThrow(/at the threshold or below/);
    expect(() => transistor.pair(6)).toThrow(/the input has/);
  });
});

describe("the port of the triangle that cannot be (impossible)", () => {
  const c = cases.impossible;

  /** Places in the picture, some of them naught but for a rounding: to a billionth of a metre. */
  const same = (engine: number[][], port: (readonly number[])[], name: string) => {
    expect(port.length, name).toBe(engine.length);
    engine.forEach((p, i) => p.forEach((v, k) => expect(port[i][k], name).toBeCloseTo(v, 9)));
  };

  it("has the engine's constants, and its figures and faces from every place", () => {
    expectEngineConstants([impossible], c.constants);
    for (const k of c.views) {
      const view = k.view as impossible.View;
      const name = JSON.stringify(view);
      // From right behind the gap is a rounding's 2e-16.
      const { gap_m: gap, ...engine } = k.figures;
      const { gap_m: here, ...port } = impossible.figures(view);
      expect(here, name).toBeCloseTo(gap, 12);
      expect(differences(engine, port), name).toEqual([]);
      const corners = impossible.CORNERS.map((p) => impossible.project(view, p));
      same(k.corners, corners, name);
      const faces = impossible.scene(view);
      expect(faces.map((f) => [f.tone, f.edges.length])).toEqual(k.faces.map((f) => [f.tone, f.edges.length]));
      faces.forEach((f, i) => {
        same(k.faces[i].outline, f.outline, name);
        same(k.faces[i].edges.flat(), f.edges.flat(), name);
      });
    }
    for (const [theta, distance, gap] of c.gaps) expect(impossible.gapM(theta, distance)).toBeCloseTo(gap, 12);
  });

  it("refuses what the engine refuses", () => {
    const page = c.views[0].view as impossible.View;
    const changes = [{ turn_deg: 181 }, { tilt_deg: -46 }, { thick_cm: 5 }, { distance_m: 61 }, { turn_deg: NaN }];
    for (const change of changes) {
      expect(() => impossible.figures({ ...page, ...change })).toThrow(/is from .* to/);
    }
  });
});

describe("the port of the picture one can look round (hologram)", () => {
  const c = cases.hologram;

  it("has the engine's film, things, laser and bounds", () => {
    expectEngineConstants([hologram], c.constants);
  });

  it("sees what the engine's eye sees through every piece, in every light", () => {
    for (const k of c.setups) {
      const port = hologram.figures(k.setup as hologram.Setup);
      expect(differences(k.figures, port), JSON.stringify(k.setup)).toEqual([]);
    }
  });

  it("draws the engine's stripes", () => {
    const stripes = c.stripes.map(([x, beam]) => [x, beam, hologram.stripesPerMm(x, 0, hologram.CARD_MM, beam)]);
    expect(differences(c.stripes, stripes)).toEqual([]);
    const film = c.film.map(([x, beam]) => [x, beam, hologram.intensity(x, beam)]);
    // The phase is some 100 000 turns: the last bits of a sine or a root show in the eighth digit.
    film.forEach(([, , bright], i) => expect(bright).toBeCloseTo(c.film[i][2], 7));
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as hologram.Setup;
    const refused = (change: Partial<hologram.Setup>) => () => hologram.figures({ ...page, ...change });
    for (const eye_mm of [151, NaN]) expect(refused({ eye_mm })).toThrow(/at most 150 mm aside/);
    expect(refused({ away_mm: 99 })).toThrow(/100 to 300 mm from the film/);
    expect(refused({ piece_mm: 0.5 })).toThrow(/1 to 100 mm wide/);
    expect(refused({ middle_mm: 1 })).toThrow(/a piece of the film/);
    expect(refused({ beam_deg: 61 })).toThrow(/0 to 60 degrees/);
    expect(refused({ light: "candle" as hologram.Light })).toThrow(/no such light/);
    expect(refused({ nm: 700 })).toThrow(/450 to 650 nm/);
    expect(() => hologram.stripesPerMm(0, 0, 0, 45)).toThrow(/behind the film/);
    expect(() => hologram.deepMm(-2000, 0, 80, 60, 650)).toThrow(/no light leaves/);
  });
});

describe("the port of the field that turns (rotor)", () => {
  const c = cases.rotor;

  it("has the engine's constants, fields, torques, figures and runs", () => {
    expectEngineConstants([rotor], c.constants);
    for (const row of c.setups) {
      const s = row.setup as rotor.Setup;
      const port = {
        setup: s,
        currents: rotor.currents(s, 0.07),
        field: rotor.field(s, 0.07),
        torques: [-3000, -1000, 1500, 2900].map((rpm) => rotor.torque(s, rpm)),
        figures: rotor.figures(s),
        runs: [0, 1500, -3000].map((rpm) =>
          [0.0007, 0.13, 1].map((seconds) => rotor.advance(s, { ...rotor.REST, rpm }, seconds)),
        ),
      };
      expect(differences(row, port), JSON.stringify(s)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as rotor.Setup;
    const refused = (change: Partial<rotor.Setup>) => () => rotor.figures({ ...page, ...change });
    for (const phases of [0, 4, 1.5]) expect(refused({ phases })).toThrow(/coils carry a current/);
    for (const load_nm of [-1, 151, NaN]) expect(refused({ load_nm })).toThrow(/the load is/);
    for (const breakdown_nm of [59, 201]) expect(refused({ breakdown_nm })).toThrow(/the breakdown torque is/);
    for (const breakdown_slip of [0, 0.7]) expect(refused({ breakdown_slip })).toThrow(/the breakdown slip is/);
    for (const seconds of [-1, 21, NaN]) expect(() => rotor.advance(page, rotor.REST, seconds)).toThrow(/a run is/);
  });
});

describe("the port of the two lights that are one movement (phi)", () => {
  const c = cases.phi;

  it("has the engine's constants", () => {
    expectEngineConstants([phi], c.constants);
  });

  it("gives the engine's figures, signals, halves and lights for every pair", () => {
    for (const { flashes, figures, signals, moments } of c.pairs) {
      const name = JSON.stringify(flashes);
      expect(differences(figures, phi.figures(flashes)), name).toEqual([]);
      for (const [delay, signal] of signals) {
        expect(differences(signal, phi.signalMs(flashes, delay)), `${name} ${delay}`).toEqual([]);
      }
      for (const { at_ms, halves, lit } of moments) {
        const { there, back } = phi.halves(flashes, at_ms);
        expect(differences(halves, [there, back]), `${name} ${at_ms}`).toEqual([]);
        const { first, second } = phi.lit(flashes, at_ms);
        expect([first, second], `${name} ${at_ms}`).toEqual(lit);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page: phi.Flashes = { delay_ms: 80, flash_ms: 40, cell_ms: 80 };
    const refused = (change: Partial<phi.Flashes>) => () => phi.figures({ ...page, ...change });
    for (const delay_ms of [-1, 2001, NaN]) expect(refused({ delay_ms })).toThrow(/the second light comes/);
    expect(refused({ flash_ms: 0 })).toThrow(/a light shines/);
    expect(refused({ cell_ms: 501 })).toThrow(/the cell remembers/);
    expect(() => phi.signalMs(page, 2001)).toThrow(/at most 2000 ms/);
    expect(() => phi.halves(page, Infinity)).toThrow(/the time is a number/);
    expect(() => phi.lit(page, -1)).toThrow(/the time runs/);
  });
});

describe("the port of the Earth on a flat sheet (worldmap)", () => {
  const c = cases.worldmap;
  type Place = [number, number];

  it("has the engine's constants and coastlines", () => {
    expectEngineConstants([worldmap, worldmapOutlines], c.constants);
  });

  it("puts every place where the engine does, stretched as there", () => {
    for (const row of c.places) {
      const [name, place] = [row.map as worldmap.MapName, row.place as Place];
      const port = {
        map: name,
        place,
        point: worldmap.project(name, ...place),
        slopes: worldmap.slopes(name, ...place),
        ellipse: worldmap.ellipse(name, ...place),
      };
      expect(differences(row, port), `${name} ${place}`).toEqual([]);
    }
  });

  it("moves the pieces, measures them and flies as the engine does", () => {
    for (const row of c.moved) {
      const [piece, place] = [row.piece as worldmap.Piece, row.place as Place];
      const points = worldmap.moved(piece, ...place).map((ring) => ring[0]);
      const port = { piece, place, points };
      expect(differences(row, port), piece).toEqual([]);
    }
    for (const row of c.figures) {
      const [name, piece, place] = [row.map as worldmap.MapName, row.piece as worldmap.Piece, row.place as Place];
      expect(differences(row.figures, worldmap.figures(name, piece, ...place)), `${name} ${piece}`).toEqual([]);
    }
    expect(differences(c.flight, worldmap.flight(5))).toEqual([]);
  });

  it("finds the place under the hand and keeps the piece on the map", () => {
    for (const name of worldmap.MAPS) {
      for (const place of [
        [0, 0],
        [100, 60],
        [-150, -40],
        [140, 70],
      ] as Place[]) {
        const found = worldmap.unproject(name, worldmap.project(name, ...place), [-42, 73]);
        expect(found[0], `${name} ${place}`).toBeCloseTo(place[0], 6);
        expect(found[1], `${name} ${place}`).toBeCloseTo(place[1], 6);
      }
    }
    expect(worldmap.nearestPlace("greenland", [0, 84])).toEqual([0, 73]);
    const [lon, lat] = worldmap.nearestPlace("africa", [180, 0]);
    expect(lat).toBe(0);
    // As far as its widest side, the western one, leaves room for, east and west alike.
    const wide = worldmap.moved("africa", 0, lat).flatMap((ring) => ring.map(([x]) => Math.abs(x)));
    expect(lon + Math.max(...wide)).toBeCloseTo(180, 9);
  });

  it("refuses what the engine refuses", () => {
    const globe = "globe" as worldmap.MapName;
    expect(() => worldmap.project(globe, 0, 0)).toThrow(/the map is/);
    expect(() => worldmap.figures(globe, "africa", 0, 0)).toThrow(/the map is/);
    for (const [lon, lat] of [
      [NaN, 0],
      [0, 90],
      [0, NaN],
    ]) {
      expect(() => worldmap.project("winkel", lon, lat)).toThrow(/a place on the map/);
    }
    expect(() => worldmap.trueAreaKm2("europe" as worldmap.Piece)).toThrow(/the piece is/);
    for (const [lon, lat] of [
      [0, 73.1],
      [0, -47.1],
      [Infinity, 0],
    ]) {
      expect(() => worldmap.moved("greenland", lon, lat)).toThrow(/centre lies between/);
    }
    for (const steps of [0, 1001]) expect(() => worldmap.flight(steps)).toThrow(/1 to 1000 steps/);
  });
});

describe("the port of the bang that flies along (boom)", () => {
  const c = cases.boom;

  it("has the engine's constants, figures, edge, footprint and times", () => {
    expectEngineConstants([boom], c.constants);
    for (const row of c.flights) {
      const f = row.flight as boom.Flight;
      const port = {
        flight: f,
        figures: boom.figures(f),
        edge: [0, 1, 2, 3, 4].map((k) => boom.trailM(f, (k * f.height_m) / 4)),
        footprint: row.footprint.map(([share]) => [share, boom.footprint(f, share as number)]),
        heard: [-25_000, 0, 25_000].map((place) => boom.heardS(f, place)),
      };
      expect(differences(row, port), JSON.stringify(f)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.flights[0].flight as boom.Flight;
    for (const mach of [0.7, 3.1, NaN]) expect(() => boom.figures({ ...page, mach })).toThrow(/Mach 0\.8 to 3/);
    for (const height_m of [2999, 20_001, NaN]) expect(() => boom.figures({ ...page, height_m })).toThrow(/3 to 20 km/);
    expect(() => boom.figures({ ...page, air: "warm" as boom.Air })).toThrow(/standard or even/);
    for (const z of [-1, 18_001, NaN]) expect(() => boom.trailM(page, z)).toThrow(/between the ground/);
    for (const share of [-0.1, 1.1, NaN]) expect(() => boom.footprint(page, share)).toThrow(/share of the way/);
    expect(() => boom.footprint({ ...page, air: "even" }, 1)).toThrow(/share of the way/);
    expect(() => boom.footprint({ ...page, mach: 1.1 }, 0.5)).toThrow(/no bang/);
  });
});

describe("the port of shorter without loss (zip)", () => {
  const c = cases.zip;

  it("has the engine's constants and finds its words under a cap", () => {
    expectEngineConstants([zip], c.constants);
    for (const [weights, most, lengths, words] of c.lengths as [number[], number, number[], string[]][]) {
      expect(differences(lengths, zip.codeLengths(weights, most)), String(weights)).toEqual([]);
      expect(differences(words, zip.wordsOf(lengths)), String(weights)).toEqual([]);
    }
    for (const [saved, power] of c.rarity) expect(differences(power, zip.rarity(saved))).toEqual([]);
  });

  it("writes every file as the engine does, bit by bit, and unpacks it", () => {
    for (const row of c.texts) {
      expect(zip.cleanText(row.text)).toBe(row.clean);
      const data = zip.dataOf(row.clean);
      expect(differences(row.data, data), row.text).toEqual([]);
      for (const { back, file, bytes, figures, passes } of row.files) {
        const name = `${row.text} from ${back} back`;
        const packed = zip.pack(data, back);
        expect(differences(file, packed), name).toEqual([]);
        expect(differences(bytes, zip.bytesOf(packed.bits)), name).toEqual([]);
        expect(differences(figures, zip.figures(data, back, packed)), name).toEqual([]);
        expect(differences(passes, zip.passes(data, back)), name).toEqual([]);
        expect(differences(data, zip.unpack(bytes)), name).toEqual([]);
      }
    }
    for (const [noise, passes] of c.noise as [number[], number[]][]) {
      expect(differences(passes, zip.passes(noise))).toEqual([]);
      expect(differences(noise, zip.unpack(zip.bytesOf(zip.pack(noise).bits)))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.start as zip.Choice;
    expect(() => zip.checkChoice(page)).not.toThrow();
    expect(() => zip.checkChoice({ ...page, source: "book" as zip.Source })).toThrow(/one of/);
    for (const back of [-1, 1001, 2.5]) expect(() => zip.checkChoice({ ...page, back })).toThrow(/whole bytes back/);
    expect(() => zip.tokensOf([1], 32769)).toThrow(/whole bytes back/);
    expect(() => zip.codeLengths([1, 1, 1, 1, 1], 2)).toThrow(/too few/);
    expect(() => zip.rarity(0)).toThrow(/at least one byte/);
    expect(() => zip.pack(Array.from({ length: 65536 }, () => 0))).toThrow(/65535/);
    expect(() => zip.unpack([7])).toThrow(/no such kind/);
    expect(() => zip.unpack([])).toThrow(/ends too early/);
  });
});

describe("the port of the hand on the wall (maze)", () => {
  const c = cases.maze;
  const words = (values: readonly number[]) => values.join(" ");

  it("has the engine's constants, and counts the mazes and the islands that fit as the engine does", () => {
    expectEngineConstants([maze], c.constants);
    for (const [side, count, islands] of c.count) {
      expect([maze.mazesOf(side!), maze.mostIslands(side!)], `${side}`).toEqual([count, islands]);
    }
  });

  it("draws every maze as the engine does and walks it by all five ways, step for step", () => {
    for (const k of c.mazes) {
      const plan = k.plan as maze.Plan;
      const m = maze.maze(plan);
      const name = JSON.stringify(plan);
      expect(words(m.open), name).toBe(k.open);
      expect(maze.ends(m, plan.way), name).toEqual(k.ends);
      expect(words(maze.wallGroups(m)), name).toBe(k.groups);
      expect(differences(k.facts, maze.facts(plan)), name).toEqual([]);
      for (const method of maze.METHODS) {
        const walk = maze.walk(m, plan.way, method, plan.seed);
        const cells = method === "drunk" ? [walk.cells.length, walk.cells.reduce((a, b) => a + b, 0)] : walk.cells;
        expect({ arrived: walk.arrived, cells: words(cells), turns: words(walk.turns) }, `${name} ${method}`).toEqual(
          k.walks[method],
        );
      }
    }
  });

  it("compares the same fifty mazes as the engine does", () => {
    for (const k of c.compared) {
      const plan = k.plan as maze.Plan;
      expect(differences(k.tally, maze.tally(plan)), JSON.stringify(plan)).toEqual([]);
      expect(differences(k.shares, maze.handShare(plan))).toEqual([]);
      expect(differences(k.dead_ends, maze.deadEndShare(plan))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.mazes[0].plan as maze.Plan;
    const refused = (change: Partial<maze.Plan>) => () => maze.maze({ ...page, ...change });
    expect(refused({ way: "up" as maze.Way })).toThrow(/the way is one of/);
    expect(refused({ kind: "odd" as maze.Kind })).toThrow(/the maze one of/);
    for (const side of [3, 21, 7.5]) expect(refused({ side })).toThrow(/cells wide/);
    for (const islands of [-1, 7]) expect(refused({ islands })).toThrow(/do not fit/);
    for (const seed of [-1, 2 ** 32]) expect(refused({ seed })).toThrow(/a seed/);
  });
});

describe("the port of the golf ball with dents (golfball)", () => {
  const c = cases.golfball;

  it("has the engine's constants", () => {
    expectEngineConstants([golfball], c.constants, ["OTHER_DIMPLES_CRITICAL", "DENTS", "DAVIES_DOWN_RPM"]);
  });

  it("flies both balls of every stroke as the engine does", () => {
    for (const k of c.shots) {
      const shot = k.shot as golfball.Shot;
      const name = JSON.stringify(shot);
      expect(differences(k.figures, golfball.figures(shot)), name).toEqual([]);
      for (const skin of ["smooth", "dimpled"] as const) {
        const { count, moments: kept, ...ends } = k.flights[skin];
        const { moments, ...flown } = golfball.fly(shot, skin);
        expect(differences(ends, flown), `${name} ${skin}`).toEqual([]);
        expect(moments, `${name} ${skin}`).toHaveLength(count);
        const same = kept.map(([i]) => [i, moments[i as number]]);
        expect(differences(kept, same), `${name} ${skin}`).toEqual([]);
      }
    }
  });

  it("has the engine's coefficients on either side of each crisis", () => {
    expect(differences(c.critical.smooth, golfball.criticalSpeedMS("smooth"))).toEqual([]);
    expect(differences(c.critical.dimpled, golfball.criticalSpeedMS("dimpled"))).toEqual([]);
    for (const [skin, v, spin, drag, lift] of c.coefficients as [golfball.Skin, number, number, number, number][]) {
      const name = `${skin} ${v} ${spin}`;
      expect(differences(drag, golfball.dragCoefficient(skin, v, spin)), name).toEqual([]);
      expect(differences(lift, golfball.liftCoefficient(skin, v, spin, "same")), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.shots[0].shot as golfball.Shot;
    expect(() => golfball.fly({ ...page, speed_m_s: 39 }, "smooth")).toThrow(/40 to 80 m/);
    expect(() => golfball.fly({ ...page, launch_deg: 21 }, "dimpled")).toThrow(/5 to 20 degrees/);
    expect(() => golfball.figures({ ...page, spin_rpm: Number.NaN })).toThrow(/0 to 4000 turns/);
    expect(() => golfball.figures({ ...page, smooth_lift: "half" as golfball.SmoothLift })).toThrow(/no lift or/);
  });
});

describe("the port of a gram more or less (weber)", () => {
  const c = cases.weber;

  it("compares, solves and counts as the engine does, on its constants", () => {
    expectEngineConstants([weber], c.constants);
    for (const { hand, figures } of c.hands) {
      expect(differences(figures, weber.figures(hand)), JSON.stringify(hand)).toEqual([]);
    }
    const points = c.points.map(([share]) => [share, weber.normalPoint(share)]);
    expect(differences(c.points, points)).toEqual([]);
    const solved = c.noticeable.map(([size, share]) => [size, share, weber.noticeable(size, 0.036, 1.9, share)]);
    expect(differences(c.noticeable, solved)).toEqual([]);
    expect(differences(c.ladder, weber.ladder(10, 100, 0.036, 1.9))).toEqual([]);
  });

  it("draws the engine's pairs, climbs its stairs and reads the answers as it does", () => {
    for (const { seed, course, pairs } of c.courses) {
      expect(differences(course, weber.course(seed, 40)), String(seed)).toEqual([]);
      const drawn = pairs.map((_, i) => weber.pair(seed, i, i % 3 === 0, i));
      expect(differences(pairs, drawn), String(seed)).toEqual([]);
    }
    c.runs.forEach(({ answers, next, found }, i) => {
      const ahead = [false, true].map((long) => weber.stepAfter(answers, long));
      expect(differences(next, ahead), String(i)).toEqual([]);
      expect(differences(found, weber.compare(answers)), String(i)).toEqual([]);
    });
    // Every third run is one the model took, from these seeds.
    c.taken.forEach(([seed, spread, count], i) => {
      expect(differences(c.runs[3 * i].answers, weber.take(spread, seed, count)), String(seed)).toEqual([]);
    });
  });

  it("refuses what the engine refuses", () => {
    const page = c.hands[0].hand;
    const refused = (change: Partial<weber.Hand>) => () => weber.figures({ ...page, ...change });
    for (const weight_g of [0.5, 5001, NaN]) expect(refused({ weight_g })).toThrow(/the weight is/);
    for (const more_g of [0, 1001]) expect(refused({ more_g })).toThrow(/the difference is/);
    for (const spread of [0.004, 0.31]) expect(refused({ spread })).toThrow(/one lift's spread/);
    for (const floor_g of [-0.1, 21]) expect(refused({ floor_g })).toThrow(/constant spread/);
    for (const share of [0, 1]) expect(() => weber.normalPoint(share)).toThrow(/between/);
    expect(() => weber.noticeable(100, 0.036, 1.9, 0.5)).toThrow(/one half/);
    expect(() => weber.noticeable(100, 1.5, 0)).toThrow(/never gets there/);
    expect(() => weber.ladder(10, 10, 0.036, 1.9)).toThrow(/the steps lead/);
    expect(() => weber.ladder(1, 10, 0.001, 0)).toThrow(/never end/);
    for (const count of [0, 41, 202]) expect(() => weber.course(1, count)).toThrow(/in twos/);
    expect(() => weber.course(-1, 40)).toThrow(/32 bits/);
    expect(() => weber.pair(1, 0, false, 10)).toThrow(/no such step/);
  });
});

describe("the port of the same grey twice (samegrey)", () => {
  const c = cases.samegrey;

  it("has the engine's constants, greys and stripes", () => {
    // Gilchrist's figures and the start's weight, set to them, are the engine's and the text's alone.
    expectEngineConstants([samegrey], c.constants, [
      "GILCHRIST_MUNSELL",
      "GILCHRIST_LIGHTER_MUNSELL",
      "GILCHRIST_STUDENTS",
      "LIGHTNESS_PER_MUNSELL",
      "EXHIBIT_WEIGHT",
    ]);
    for (const [level, light, lightness] of c.greys) {
      expect(differences([light, lightness], [samegrey.lightOf(level), samegrey.lightness(level)])).toEqual([]);
    }
    for (const [target, level] of c.nearest) expect(samegrey.levelNear(target as number)).toBe(level);
    for (const [spread, share] of c.stripes) {
      expect(differences(share, samegrey.ownStripes(spread)), String(spread)).toEqual([]);
    }
  });

  it("judges the engine's scenes as the engine does", () => {
    for (const { scene, figures } of c.scenes) {
      const s = scene as samegrey.Scene;
      expect(differences(figures, samegrey.figures(s)), JSON.stringify(s)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.scenes[0].scene as samegrey.Scene;
    const refused = (change: Partial<samegrey.Scene>) => () => samegrey.figures({ ...start, ...change });
    expect(refused({ scene: "wall" as samegrey.SceneKind })).toThrow(/two grounds or in stripes/);
    for (const left of [-1, 256, 12.5, NaN]) expect(refused({ left })).toThrow(/whole number/);
    expect(refused({ dark: 242 })).toThrow(/darker than the light/);
    for (const weight of [-0.1, 1.1, NaN]) expect(refused({ weight })).toThrow(/weight is 0 to 1/);
    for (const spread of [0.05, 5.1]) expect(refused({ spread })).toThrow(/patch widths/);
    for (const height of [0.4, 6.1]) expect(refused({ height })).toThrow(/as tall as wide/);
  });
});

describe("the port of the one tone made of many (timbre)", () => {
  const c = cases.timbre;

  it("has the engine's constants, mixes and shapes", () => {
    expectEngineConstants([timbre], c.constants);
    for (const kind of timbre.RECIPES) expect(differences(c.recipes[kind], timbre.recipe(kind)), kind).toEqual([]);
    for (const { kind, at } of c.shapes) {
      const same = at.map(([turn]) => [turn, timbre.ideal(kind as timbre.Recipe, turn)]);
      expect(differences(at, same), kind).toEqual([]);
    }
  });

  it("adds every mix up to the engine's wave and figures", () => {
    for (const k of c.mixes) {
      const mix = k.mix as timbre.Mix;
      const name = JSON.stringify(mix);
      expect(differences(k.figures, timbre.figures(mix)), name).toEqual([]);
      const wave = k.wave.map(([turn]) => [turn, timbre.pressure(mix, turn)]);
      expect(differences(k.wave, wave), name).toEqual([]);
    }
  });

  it("gives the browser's oscillator the same wave, always equally strong", () => {
    for (const k of c.mixes) {
      const mix = k.mix as timbre.Mix;
      const { cosines, sines } = timbre.oscillatorTerms(mix, 0.1);
      const { count, rms } = timbre.figures(mix);
      const power = [...cosines, ...sines].reduce((sum, a) => sum + a * a, 0) / 2;
      expect(Math.sqrt(power)).toBeCloseTo(count > 0 ? 0.1 : 0, 12);
      const at = (turn: number) =>
        cosines.reduce((sum, a, n) => sum + a * Math.cos(2 * Math.PI * n * turn), 0) +
        sines.reduce((sum, a, n) => sum + a * Math.sin(2 * Math.PI * n * turn), 0);
      for (const turn of [0, 0.13, 0.4]) {
        expect(at(turn) * (rms / 0.1)).toBeCloseTo(timbre.pressure(mix, turn), 12);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.mixes[0].mix as timbre.Mix;
    const refused = (change: Partial<timbre.Mix>) => () => timbre.figures({ ...start, ...change });
    expect(() => timbre.recipe("flute" as timbre.Recipe)).toThrow(/a triangle's, a square's or a sawtooth's/);
    expect(refused({ levels: [1, 0.5] })).toThrow(/ten partials/);
    expect(refused({ levels: start.levels.map(() => Number.NaN) })).toThrow(/ten partials/);
    expect(refused({ phase: "random" as timbre.Phase })).toThrow(/in turn/);
    for (const highest of [0, 11, 2.5]) expect(refused({ highest })).toThrow(/1 to 10/);
    expect(refused({ pitch_hz: 99 })).toThrow(/100 to 880/);
  });
});

describe("the port of the equal areas (areas)", () => {
  const c = cases.areas;

  it("has the engine's constants", () => {
    // The units, the sun's pull and Newton's steps stay inside the port; the earth's half-years are only told.
    const inside = ["GM_AU3_D2", "AU_KM", "DAY_S", "KEPLER_STEPS", "EARTH_PERIHELION_DEG"];
    expectEngineConstants([areas], c.constants, inside);
  });

  it("goes round the sun as the engine does", () => {
    for (const k of c.orbits) {
      const name = JSON.stringify(k.orbit);
      expect(differences(k.figures, areas.figures(k.orbit)), name).toEqual([]);
      for (const { share, moment } of k.moments) {
        expect(differences(moment, areas.at(k.orbit, share)), `${name} ${share}`).toEqual([]);
      }
      expect(differences(k.sweep, areas.sweep(k.orbit, 0.4, 0.93, 7)), name).toEqual([]);
    }
    // Newton's tick: straight on as far again, then along the line to the sun, and the triangle keeps its area.
    const [a, b] = [[3, -1] as const, [2.5, 0.8] as const];
    const [on, moved] = areas.kicked(a, b, 0.36);
    const twice = (p: areas.Point, q: areas.Point) => p[0] * q[1] - q[0] * p[1];
    for (const end of [on, moved]) expect(twice(b, end)).toBeCloseTo(twice(a, b), 12);
    expect(on).toEqual([2, 2.6]);
    expect(moved[0] - on[0]).toBeCloseTo(-0.36 * b[0], 12);
  });

  it("refuses what the engine refuses", () => {
    const page: areas.Orbit = { a_au: 17.94, e: 0.9673, parts: 12 };
    for (const a_au of [0.2, 21, Number.NaN]) expect(() => areas.figures({ ...page, a_au })).toThrow(/0.3 to 20 au/);
    for (const e of [-0.1, 0.99, Number.NaN]) expect(() => areas.figures({ ...page, e })).toThrow(/0 to 0.98/);
    for (const parts of [1, 25, 3.5]) expect(() => areas.at({ ...page, parts }, 0)).toThrow(/2 to 24 pieces/);
    for (const share of [-0.1, 1.1, Number.NaN]) expect(() => areas.at(page, share)).toThrow(/one lap/);
    expect(() => areas.sweep(page, 0.5, 0.4, 10)).toThrow(/a later end/);
  });
});

describe("the port of ten violins, twice as loud (decibel)", () => {
  const c = cases.decibel;

  it("has the engine's constants", () => {
    expectEngineConstants([decibel], c.constants);
  });

  it("gives the engine's levels, steps and loudness for every setting", () => {
    for (const { setting, figures } of c.settings) {
      expect(differences(figures, decibel.figures(setting as decibel.Players)), JSON.stringify(setting)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.settings[0].setting as decibel.Players;
    const refused = (change: Partial<decibel.Players>) => () => decibel.figures({ ...start, ...change });
    expect(refused({ players: 0 })).toThrow(/whole number from 1 to 100/);
    expect(refused({ players: 2.5 })).toThrow(/whole number/);
    expect(refused({ distance_m: 51 })).toThrow(/distance in m is 1 to 50/);
    expect(refused({ distance_m: NaN })).toThrow(/distance in m/);
    expect(refused({ rule: "loud" as decibel.Rule })).toThrow(/Warren's, Stevens' or Poulton's/);
  });
});

describe("the port of the power kept in a wheel (flywheel)", () => {
  const c = cases.flywheel;

  it("has the engine's constants, figures and stops", () => {
    // The disc stands only in the text and its test.
    expectEngineConstants([flywheel], c.constants, ["DISC_SHAPE"]);
    for (const { setup, figures, round_s, moments } of c.setups) {
      const here = setup as flywheel.Setup;
      expect(differences(figures, flywheel.figures(here)), JSON.stringify(setup)).toEqual([]);
      expect(differences(round_s, flywheel.roundSeconds(here)), JSON.stringify(setup)).toEqual([]);
      for (const [share, speed, way, ...energies] of moments) {
        const now = flywheel.moment(here, share * round_s);
        expect(differences([speed, way], [now.speed_m_s, now.way_m]), JSON.stringify(setup)).toEqual([]);
        const whole = figures.train_j;
        const parts = [now.moving_j, now.wheel_j, now.brakes_j, now.lost_j];
        // As shares of the train's energy: what is naught is the rest of a subtraction in both.
        parts.forEach((joules, i) => expect(joules / whole).toBeCloseTo(energies[i] / whole, 10));
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as flywheel.Setup;
    const refused = (change: Partial<flywheel.Setup>) => () => flywheel.figures({ ...page, ...change });
    expect(refused({ material: "lead" as flywheel.Material })).toThrow(/the ring is of one of/);
    for (const ring_kg of [9, 1001, NaN]) expect(refused({ ring_kg })).toThrow(/the ring weighs/);
    for (const radius_m of [0.2, 1.1, NaN]) expect(refused({ radius_m })).toThrow(/the ring's radius/);
    for (const tension of [0.05, 1.1, NaN]) expect(refused({ tension })).toThrow(/the tension may reach/);
    for (const train_t of [19, 401, NaN]) expect(refused({ train_t })).toThrow(/the train weighs/);
    for (const speed_kmh of [9, 101, NaN]) expect(refused({ speed_kmh })).toThrow(/the train runs/);
    for (const t of [-1, NaN]) expect(() => flywheel.moment(page, t)).toThrow(/from naught on/);
  });
});

describe("the port of the boat against the wind (sail)", () => {
  const c = cases.sail;

  it("has the engine's constants, sail, felt wind, courses and figures", () => {
    expectEngineConstants([sail], c.constants);
    const polars = c.polar.map(([craft, a]) => [craft, a, ...sail.polar(craft as sail.Craft, a as number)]);
    expect(differences(c.polar, polars)).toEqual([]);
    const felt = c.apparent.map(([wind, course, speed]) => [
      wind,
      course,
      speed,
      ...sail.apparent(wind, course, speed),
    ]);
    expect(differences(c.apparent, felt)).toEqual([]);
    expect(differences(c.hull_speed, sail.hullSpeedMS())).toEqual([]);
    for (const { craft, wind, found } of c.courses) {
      expect(differences(found, sail.courses(craft as sail.Craft, wind)), `${craft} ${wind}`).toEqual([]);
    }
    for (const { boat, figures } of c.boats) {
      expect(differences(figures, sail.figures(boat as sail.Boat)), JSON.stringify(boat)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: sail.Boat = { craft: "keelboat", wind_m_s: 5, course_deg: 60, boom_deg: 25 };
    const refused = (change: Partial<sail.Boat>) => () => sail.figures({ ...page, ...change });
    expect(refused({ craft: "raft" as sail.Craft })).toThrow(/keelboat or an iceboat/);
    for (const wind_m_s of [0.5, NaN]) expect(refused({ wind_m_s })).toThrow(/the wind is 1 to 12/);
    expect(refused({ course_deg: 181 })).toThrow(/the course is 0 to 180/);
    expect(refused({ boom_deg: -1 })).toThrow(/the sail is 0 to 90/);
  });
});

describe("the port of the star that becomes a top (pulsar)", () => {
  const c = cases.pulsar;

  it("finds the engine's limits and figures", () => {
    expectEngineConstants([pulsar], c.constants);
    const limits = c.limits.map(([km]) => [km, pulsar.breakupPerS(km)]);
    expect(differences(c.limits, limits)).toEqual([]);
    for (const { setup, figures } of c.setups) {
      expect(differences(figures, pulsar.figures(setup)), JSON.stringify(setup)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const refused = (core_s: number, radius_km: number, age_a: number) => () =>
      pulsar.figures({ core_s, radius_km, age_a });
    for (const core of [0.5, 1001, Number.NaN]) expect(refused(core, 1350, 0)).toThrow(/the core turns once in/);
    for (const km of [11, 1351, Number.NaN]) expect(refused(100, km, 0)).toThrow(/the core shrinks from/);
    for (const age of [-1, 5001, Number.NaN]) expect(refused(100, 12, age)).toThrow(/years old/);
    expect(refused(100, 13, 1)).toThrow(/once it has formed/);
  });
});

describe("the port of the muscle (muscle)", () => {
  const c = cases.muscle;

  it("has the engine's constants, speeds, powers, best pulls and figures", () => {
    expectEngineConstants([muscle], c.constants);
    for (const { ratio, best, spans, pulls } of c.curves) {
      expect(differences(best, muscle.bestG(ratio)), `best at ${ratio}`).toEqual([]);
      const found = spans.map(([share]) => [share, ...muscle.spanG(share, ratio)]);
      expect(differences(spans, found), `spans at ${ratio}`).toEqual([]);
      const moved = pulls.map(([pull]) => [pull, muscle.speedCmS(pull, ratio), muscle.powerMw(pull, ratio)]);
      expect(differences(pulls, moved), `pulls at ${ratio}`).toEqual([]);
    }
    for (const { setup, figures } of c.setups) {
      expect(differences(figures, muscle.figures(setup)), JSON.stringify(setup)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const refused = (weight_g: number, gear: number, ratio: number) => () => muscle.figures({ weight_g, gear, ratio });
    for (const weight of [0.4, 1001, Number.NaN]) expect(refused(weight, 1, 0.25)).toThrow(/grams/);
    for (const gear of [0.04, 5.1, Number.NaN]) expect(refused(10, gear, 0.25)).toThrow(/the gear/);
    for (const ratio of [0.04, 101, Number.NaN]) expect(refused(10, 1, ratio)).toThrow(/a\/F0/);
    for (const pull of [-1, Number.NaN]) expect(() => muscle.speedCmS(pull)).toThrow(/a pull/);
    for (const share of [0, 1.1, Number.NaN]) expect(() => muscle.spanG(share)).toThrow(/a share/);
  });
});

describe("the port of the work laid by (bow)", () => {
  const c = cases.bow;

  it("has the engine's constants and bows, shoots and flies as it does", () => {
    expectEngineConstants([bow], c.constants);
    for (const k of c.shots) {
      const setup = k.setup as bow.Setup;
      const name = JSON.stringify(setup);
      expect(differences(k.figures, bow.figures(setup)), name).toEqual([]);
      const way = bow.push(setup);
      expect(
        differences(
          k.way,
          [0, 1, 60, 200].map((i) => way[i]),
        ),
        name,
      ).toEqual([]);
      const drawn = k.drawn.map(([u]) => [u, bow.forceN(setup, u), bow.storedJ(setup, u)]);
      expect(differences(k.drawn, drawn), name).toEqual([]);
      const { places, time_s } = bow.fly(bow.speedMs(setup), setup.arrow_kg);
      expect(differences(k.flight, [places.length, places[Math.floor(places.length / 2)], time_s]), name).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.shots[0].setup as bow.Setup;
    const refused = (change: Partial<bow.Setup>) => () => bow.figures({ ...page, ...change });
    for (const force_n of [9, 1001, NaN]) expect(refused({ force_n })).toThrow(/newtons/);
    for (const draw_m of [0.09, 1.1]) expect(refused({ draw_m })).toThrow(/metre/);
    for (const arrow_kg of [0, 2.1]) expect(refused({ arrow_kg })).toThrow(/gram/);
    for (const drawn of [-0.1, 1.1, NaN]) expect(() => bow.forceN(page, drawn)).toThrow(/between naught/);
    expect(() => bow.fly(0, 0.02)).toThrow(/a speed/);
    expect(() => bow.fly(60, 0)).toThrow(/a mass/);
  });
});

describe("the port of the light that pushes (lightsail)", () => {
  const c = cases.lightsail;

  it("has the engine's constants", () => {
    expectEngineConstants([lightsail], c.constants);
  });

  it("flies as the engine does", () => {
    for (const k of c.sails) {
      const name = JSON.stringify(k.sail);
      const { places, ...flight } = lightsail.fly(k.sail);
      expect(differences(k.flight, flight), name).toEqual([]);
      expect(places, name).toHaveLength(k.kept);
      for (const [i, place] of k.places) expect(differences(place, places[i as number]), `${name} ${i}`).toEqual([]);
      expect(differences(k.figures, lightsail.figures(k.sail)), name).toEqual([]);
    }
  });

  it("parts the push and thins the light out as the engine does", () => {
    const tilts = c.tilts.map(([a]) => [a, lightsail.alongShare(a), lightsail.outShare(a)]);
    expect(differences(c.tilts, tilts)).toEqual([]);
    const pressures = c.pressures.map(([share, au]) => [share, au, lightsail.pressurePa(share, au)]);
    expect(differences(c.pressures, pressures)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: lightsail.Sail = { edge_m: 100, mass_kg: 100, share: 0.9, tilt_deg: 35 };
    expect(() => lightsail.fly({ ...page, edge_m: 9 })).toThrow(/10 to 150 m/);
    expect(() => lightsail.fly({ ...page, mass_kg: 501 })).toThrow(/50 to 500 kg/);
    expect(() => lightsail.figures({ ...page, share: 1.1 })).toThrow(/40 to 100 %/);
    expect(() => lightsail.figures({ ...page, tilt_deg: Number.NaN })).toThrow(/at most 90/);
    expect(() => lightsail.pressurePa(1, 0)).toThrow(/some way from the Sun/);
  });
});

describe("the port of the compass without a magnet (gyrocompass)", () => {
  const c = cases.gyrocompass;

  it("has the engine's constants, figures, runs and paths", () => {
    expectEngineConstants([gyrocompass], c.constants);
    expect(
      differences(
        c.off,
        c.off.map(([angle]) => [angle, gyrocompass.off(angle)]),
      ),
    ).toEqual([]);
    for (const row of c.setups) {
      const s = row.setup as gyrocompass.Setup;
      const from = gyrocompass.begin(s);
      const port = {
        setup: s,
        parts: [...gyrocompass.turnParts(s)],
        figures: gyrocompass.figures(s),
        runs: [0, 0.016, 7.3].map((seconds) => gyrocompass.advance(s, from, seconds)),
        turning: gyrocompass.advance(s, { heading_deg: -20, rate_deg_s: 15 }, 3),
        path: gyrocompass.path(s, from, 12, 6),
      };
      expect(differences(row, port), JSON.stringify(s)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as gyrocompass.Setup;
    const refused = (change: Partial<gyrocompass.Setup>) => () => gyrocompass.figures({ ...page, ...change });
    for (const latitude_deg of [-1, 91, NaN]) expect(refused({ latitude_deg })).toThrow(/the latitude is/);
    for (const spin_rpm of [999, 30_001]) expect(refused({ spin_rpm })).toThrow(/the wheel spins/);
    for (const damping_per_s of [-0.1, 1.1]) expect(refused({ damping_per_s })).toThrow(/the damping is/);
    for (const start_deg of [-176, 176]) expect(refused({ start_deg })).toThrow(/the axle starts/);
    for (const speed_kmh of [-1, 2001]) expect(refused({ speed_kmh })).toThrow(/the stand travels/);
    for (const course_deg of [-1, 361]) expect(refused({ course_deg })).toThrow(/the course is/);
    const from = gyrocompass.begin(page);
    for (const seconds of [-1, 1201, NaN]) expect(() => gyrocompass.advance(page, from, seconds)).toThrow(/a run is/);
  });
});

describe("the port of the beat of the ice ages (iceage)", () => {
  const c = cases.iceage;

  it("finds the engine's path, light, ice and beats, from the same sums and the same mud", () => {
    expectEngineConstants([iceage, iceageSeries], c.constants, ["START_KA"]);
    for (const { setup, figures } of c.setups) {
      const found = iceage.figures(setup as iceage.Setup);
      expect(differences(figures, found), JSON.stringify(setup)).toEqual([]);
    }
    for (const [lat, moves, light] of c.records as [number, iceage.Moves, number[]][]) {
      const record = iceage.lightRecord(lat, moves).filter((_, k) => k % 100 === 0);
      expect(differences(light, record), moves).toEqual([]);
    }
    expect(differences(c.beat, iceage.beat(iceage.lightRecord(65, "shape").slice(0, 801), 1, 95))).toEqual([]);
    const beats = Object.entries(iceage.beats()).map(([name, values]) => [
      name,
      (values as number[]).filter((_, k) => k % 12 === 0),
    ]);
    expect(differences(c.beats, Object.fromEntries(beats))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const refused = (at_ka: number, lat_deg: number, moves: string) => () =>
      iceage.figures({ at_ka, lat_deg, moves: moves as iceage.Moves });
    for (const at of [-801, 101, NaN]) expect(refused(at, 65, "all")).toThrow(/the time runs/);
    for (const lat of [-1, 91, NaN]) expect(refused(0, lat, "all")).toThrow(/the latitude is/);
    expect(refused(0, 65, "moon")).toThrow(/what changes/);
    expect(() => iceage.beat([1, 2], 1, 5)).toThrow(/a beat needs/);
    expect(() => iceage.beat([1, 2, 3], 1, 0)).toThrow(/a beat needs/);
  });
});

describe("the port of the pole star that will not stay (precession)", () => {
  const c = cases.precession;

  it("finds the engine's rates, the nine stars' places and passages, and its figures", () => {
    expectEngineConstants([precession], c.constants);
    expect(differences(c.rates, [precession.rates(), precession.rates(0.5)])).toEqual([]);
    const places = precession.STAR_NAMES.map((star) => [star, precession.ecliptic(precession.STARS[star])]);
    expect(differences(c.places, Object.fromEntries(places))).toEqual([]);
    expect(differences(c.passages, precession.STAR_NAMES.map(precession.passage))).toEqual([]);
    for (const { setup, figures } of c.setups) {
      const found = precession.figures(setup as precession.Setup);
      expect(differences(figures, found), JSON.stringify(setup)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const refused = (year: number, bulge: number, pull: string) => () =>
      precession.figures({ year, bulge, pull: pull as precession.Pull });
    for (const year of [-12_001, 28_001, Number.NaN]) expect(refused(year, 1, "both")).toThrow(/the year runs from/);
    for (const bulge of [-0.1, 2.1, Number.NaN]) expect(refused(2000, bulge, "both")).toThrow(/the bulge is/);
    expect(refused(2000, 1, "mars")).toThrow(/the pull is one of/);
  });
});

describe("the port of the struck rod (sweetspot)", () => {
  const c = cases.sweetspot;

  it("holds the engine's constants, figures, throws, quivers and bends", () => {
    expectEngineConstants([sweetspot], c.constants);
    for (const k of c.rods) {
      const r = k.rod;
      const port = {
        rod: r,
        figures: sweetspot.figures(r),
        places: k.places.map(([x]) => [
          x,
          sweetspot.joltMS(r, x),
          sweetspot.buzzMS(r, x),
          sweetspot.bendM(r, x, 0.0011),
          sweetspot.bendM(r, x, 0.015),
        ]),
      };
      expect(differences(k, port), JSON.stringify(r)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.rods[0].rod;
    const refused = (change: Partial<sweetspot.Rod>) => () => sweetspot.figures({ ...page, ...change });
    for (const length_m of [0.05, 4, NaN]) expect(refused({ length_m })).toThrow(/0.1 to 3 m/);
    expect(refused({ mass_kg: 0 })).toThrow(/0.01 to 10 kg/);
    expect(refused({ weight_kg: -1 })).toThrow(/naught to 1000 kg/);
    for (const hit_m of [-0.01, 0.73, NaN]) expect(refused({ hit_m })).toThrow(/between its ends/);
    expect(() => sweetspot.bendM(page, 0.1, -1)).toThrow(/from the blow on/);
  });
});

describe("the port of the narrower, the wider (uncertainty)", () => {
  const c = cases.uncertainty;

  it("has the engine's constants, waves, beams and figures", () => {
    expectEngineConstants([uncertainty], c.constants);
    for (const { x, found } of c.fresnel) expect(differences(found, uncertainty.fresnel(x)), String(x)).toEqual([]);
    for (const { number, half, bright } of c.waves) {
      expect(differences(half, uncertainty.halfStrip(number)), String(number)).toEqual([]);
      const here = bright.map(([u]) => [u, uncertainty.brightness(number, u)]);
      expect(differences(bright, here), String(number)).toEqual([]);
    }
    for (const { setup, figures, beam, lands } of c.setups) {
      const here = setup as uncertainty.Setup;
      expect(differences(figures, uncertainty.figures(here)), JSON.stringify(setup)).toEqual([]);
      expect(differences(beam, uncertainty.beam(here, beam.length - 1)), JSON.stringify(setup)).toEqual([]);
      const there = lands.map(([x]) => [x, uncertainty.lands(here, x)]);
      expect(differences(lands, there), JSON.stringify(setup)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as uncertainty.Setup;
    const refused = (change: Partial<uncertainty.Setup>) => () => uncertainty.figures({ ...page, ...change });
    expect(refused({ traveller: "football" as uncertainty.Traveller })).toThrow(/through the slit fly/);
    for (const slit_um of [99, 5001, NaN]) expect(refused({ slit_um })).toThrow(/the slit for light is 100 to 5000/);
    expect(refused({ traveller: "c70" })).toThrow(/the slit for c70 is 0.07 to 12/);
    for (const screen_m of [0.4, 3.1, NaN]) expect(refused({ screen_m })).toThrow(/the screen stands/);
    expect(() => uncertainty.beam(page, 0)).toThrow(/one part or more/);
  });
});

describe("the port of the scales for atoms (massspec)", () => {
  const c = cases.massspec;

  it("finds the engine's atoms, places, lines and figures", () => {
    expectEngineConstants([massspec], c.constants);
    const ions = c.ions.map(([name, k]) => [name, k, ...massspec.ion(name as massspec.Element, k as number)]);
    expect(differences(c.ions, ions)).toEqual([]);
    const counts = c.counts.map(([name, n]) => [name, n, massspec.counts(name as massspec.Element, n as number)]);
    expect(differences(c.counts, counts)).toEqual([]);
    for (const stored of c.looks) {
      const look = stored.look as massspec.Look;
      const words = JSON.stringify(look);
      expect(differences(stored.landings, massspec.landingsMm(look)), words).toEqual([]);
      expect(massspec.onPlate(look), words).toBe(stored.on_plate);
      const full = massspec.counts(look.element, massspec.MOST_IONS);
      expect(differences(stored.profile, massspec.profile(look, full)), words).toEqual([]);
      expect(differences(stored.figures, massspec.figures(look)), words).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start = c.looks[0].look as massspec.Look;
    const refused = (change: object) => () => massspec.figures({ ...start, ...change });
    expect(refused({ element: "gold" })).toThrow(/the element is one of/);
    for (const volts of [499, 3001, Number.NaN]) expect(refused({ volts })).toThrow(/the voltage is/);
    for (const tesla of [0.09, 0.61, Number.NaN]) expect(refused({ tesla })).toThrow(/the field is/);
    for (const slit_mm of [0, 15.1, Number.NaN]) expect(refused({ slit_mm })).toThrow(/the slit is/);
    for (const n of [-1, 1001]) expect(() => massspec.counts("neon", n)).toThrow(/naught to 1000/);
  });
});

describe("the port of the rocking chair's battery (lithium)", () => {
  const c = cases.lithium;

  it("holds the engine's constants, courses, moments and what the rounds leave", () => {
    expectEngineConstants([lithium], c.constants, ["C6_G_MOL", "LCO_G_MOL"]);
    for (const k of c.runs) {
      const phone = k.phone as lithium.Phone;
      const way = lithium.course(phone);
      const port = {
        phone,
        figures: lithium.figures(phone, way),
        moments: k.moments.map(([t]) => [t, lithium.moment(phone, way, t as number)]),
      };
      expect(differences(k, port), JSON.stringify(phone)).toEqual([]);
    }
    expect(
      differences(
        c.left,
        c.left.map(([s, n]) => [s, n, lithium.leftAfter(s, n)]),
      ),
    ).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.runs[0].phone as lithium.Phone;
    const refused = (change: Partial<lithium.Phone>) => () => lithium.course({ ...page, ...change });
    expect(refused({ mode: "wait" as lithium.Mode })).toThrow(/charged or used/);
    for (const current_a of [0, 11, NaN]) expect(refused({ current_a })).toThrow(/0.2 to 10 A/);
    expect(refused({ resistance_ohm: 0 })).toThrow(/milliohms/);
    expect(refused({ start: 1.1 })).toThrow(/naught to one/);
    expect(() => lithium.moment(page, lithium.course(page), -1)).toThrow(/a time is/);
    expect(() => lithium.leftAfter(1.5, 3)).toThrow(/a share is/);
    expect(() => lithium.leftAfter(0.1, -1)).toThrow(/the rounds are/);
  });
});

describe("the port of why the Sun does not go out (fusion)", () => {
  const c = cases.fusion;

  it("has the engine's constants and figures", () => {
    expectEngineConstants([fusion], c.constants);
    for (const k of c.cores) expect(differences(k.figures, fusion.figures(k.core)), JSON.stringify(k.core)).toEqual([]);
  });

  it("has the engine's hill, energies and pairs", () => {
    const hill = c.hill.map(([fm]) => [fm, fusion.hillKev(fm)]);
    expect(differences(c.hill, hill)).toEqual([]);
    // A pair turns where the hill is as high as its energy.
    for (const [fm, kev] of c.hill) expect(fusion.turnFm(kev)).toBeCloseTo(fm, 9);
    const warm = fusion.thermalKev(15.7);
    const energies = c.energies.map(([kev]) => [
      kev,
      fusion.through(kev),
      fusion.fast(kev, warm),
      fusion.window(kev, warm),
    ]);
    expect(differences(c.energies, energies)).toEqual([]);
  });

  it("spreads the drawn pairs as the gas does", () => {
    const pairs = Array.from({ length: 5000 }, (_, k) => fusion.pairKev(1, k));
    expect(Math.abs(pairs.reduce((sum, e) => sum + e, 0) / pairs.length - 1.5)).toBeLessThan(0.01);
    // The Maxwell energies' share above 1 and above 3 times kT.
    for (const [energy, share] of [
      [1, 0.5724],
      [3, 0.1116],
    ]) {
      expect(Math.abs(pairs.filter((e) => e > energy).length / pairs.length - share)).toBeLessThan(0.005);
    }
  });

  it("refuses what the engine refuses", () => {
    const sun: fusion.Core = { temp_mk: 15.7, density_g_cm3: 162, hydrogen: 0.34 };
    expect(() => fusion.figures({ ...sun, temp_mk: 4 })).toThrow(/5 to 20 million/);
    expect(() => fusion.figures({ ...sun, density_g_cm3: 201 })).toThrow(/10 to 200 g/);
    expect(() => fusion.figures({ ...sun, hydrogen: Number.NaN })).toThrow(/30 to 75 %/);
    expect(() => fusion.thermalKev(0)).toThrow(/absolute zero/);
    expect(() => fusion.hillKev(0)).toThrow(/some way apart/);
    expect(() => fusion.turnFm(0)).toThrow(/some energy/);
  });
});

describe("the port of two flashes, one place (positron)", () => {
  const c = cases.positron;
  type Setup = positron.Setup;

  it("finds the engine's sources, pairs, pictures and figures", () => {
    expectEngineConstants([positron], c.constants, ["POSITRON_MM", "ACOLLINEAR_DEG"]);
    expect(positron.flashKev()).toBeCloseTo(c.flash_kev, 9);
    for (const { scene, seed, sources, pairs } of c.runs) {
      const name = `${scene} ${seed}`;
      expect(differences(sources, positron.sourcesOf(scene as Setup["scene"], seed)), name).toEqual([]);
      expect(differences(pairs, positron.pairsOf(scene as Setup["scene"], seed, pairs.length)), name).toEqual([]);
    }
    for (const k of c.setups) {
      const setup = k.setup as Setup;
      const run = positron.pairsOf(setup.scene, setup.seed, setup.pairs);
      const { shown, figures } = positron.look(setup, run);
      expect(differences(k.figures, figures), JSON.stringify(setup)).toEqual([]);
      const cells = k.cells.map(([i]) => [i, shown[i]]);
      expect(differences(k.cells, cells), JSON.stringify(setup)).toEqual([]);
    }
  });

  it("draws the engine's pictures without chance", () => {
    for (const { inner, outer, directions, sharp, cells } of c.ideal) {
      const shown = positron.picture(positron.idealShadows(inner, outer, directions), sharp);
      const here = cells.map(([i]) => [i, shown[i]]);
      expect(differences(cells, here), `${directions} ${sharp}`).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start: Setup = { scene: "spot", seed: 1, pairs: 0, way: "lines", clock_ps: 179 };
    const refused = (bad: object) => () => positron.look({ ...start, ...bad } as Setup, []);
    expect(refused({ scene: "square" })).toThrow(/one spot, three or a ring/);
    expect(refused({ way: "guess" })).toThrow(/the picture is made of/);
    for (const seed of [-1, 0.5, 2 ** 32]) expect(refused({ seed })).toThrow(/the seed is/);
    for (const pairs of [-1, 0.5, 20001]) expect(refused({ pairs })).toThrow(/pairs/);
    for (const clock_ps of [19, 601, Number.NaN]) expect(refused({ clock_ps })).toThrow(/the clock is good to/);
  });
});

describe("the port of the tuning fork in the watch (quartz)", () => {
  const c = cases.quartz;

  it("holds the engine's constants, figures, counts and curves", () => {
    expectEngineConstants([quartz], c.constants);
    for (const [thick, long] of c.trimmed) expect(quartz.trimmedLengthM(thick)).toBeCloseTo(long, 12);
    const curves = c.curves.map(([t]) => [t, quartz.shiftPpm(t)]);
    expect(differences(c.curves, curves)).toEqual([]);
    for (const row of c.watches) {
      const watch: quartz.Watch = row.watch;
      expect(differences(row.figures, quartz.figures(watch)), JSON.stringify(watch)).toEqual([]);
      const moments = row.moments.map(([t]) => {
        const count = quartz.swings(watch, t as number);
        const levels = Array.from({ length: watch.stages }, (_, k) => quartz.level(count, k + 1));
        return [t, count, quartz.steps(watch, t as number), levels];
      });
      expect(differences(row.moments, moments), JSON.stringify(watch)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: quartz.Watch = c.watches[0].watch;
    const refused = (change: Partial<quartz.Watch>) => () => quartz.figures({ ...page, ...change });
    expect(refused({ length_m: 0 })).toThrow(/2 to 6 mm long/);
    expect(refused({ thickness_m: 0.001 })).toThrow(/0.2 to 0.6 mm thick/);
    expect(refused({ temperature_c: NaN })).toThrow(/-40 to 85/);
    expect(refused({ stages: 1.5 })).toThrow(/1 to 20 times/);
    expect(() => quartz.swings(page, -1)).toThrow(/time runs on/);
    expect(() => quartz.level(1, 0)).toThrow(/1 to 20 times/);
    expect(() => quartz.trimmedLengthM(0)).toThrow(/0.2 to 0.6 mm thick/);
  });
});

describe("the port of the moon too close to its planet (roche)", () => {
  const c = cases.roche;

  it("finds the engine's limits, shapes, flights and figures", () => {
    // The rubble's limit stands in the page's prose only.
    expectEngineConstants([roche], c.constants, ["RUBBLE"]);
    for (const [thin, wide, tide] of c.balance) {
      expect(differences([wide, tide], roche.balance(thin)), `${thin}`).toEqual([]);
    }
    for (const [at, axes] of c.shapes as [number, number[] | null][]) {
      expect(differences(axes, roche.shape(at)), `${at}`).toEqual([]);
    }
    for (const [planet, away, needed] of c.needed as [roche.Planet, number, number][]) {
      expect(roche.densityAt(planet, away, roche.LOOSE), planet).toBeCloseTo(needed, 8);
    }
    for (const [x, y, rounds, outwards, ahead] of c.drift) {
      expect(differences([outwards, ahead], roche.drift(x, y, rounds)), `${rounds}`).toEqual([]);
    }
    for (const { setup, figures } of c.setups) {
      expect(differences(figures, roche.figures(setup as roche.Setup)), JSON.stringify(setup)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as roche.Setup;
    const refused = (change: Partial<roche.Setup>) => () => roche.figures({ ...page, ...change });
    expect(refused({ planet: "mars" as roche.Planet })).toThrow(/saturn, jupiter or earth/);
    expect(refused({ body: "soft" as roche.Body })).toThrow(/loose or firm/);
    for (const distance of [1, 4.1, Number.NaN]) expect(refused({ distance })).toThrow(/planet's radii away/);
    for (const density of [200, 4100]) expect(refused({ density })).toThrow(/density is/);
    for (const radius_km of [0.5, 600]) expect(refused({ radius_km })).toThrow(/radius is/);
    expect(() => roche.shape(Number.NaN)).toThrow(/more than naught/);
    expect(() => roche.densityAt("saturn", 0, 1)).toThrow(/more than naught/);
  });
});

describe("the port of the last match (nim)", () => {
  const c = cases.nim;

  it("has the engine's constants", () => {
    expectEngineConstants([nim], c.constants);
  });

  it("finds the engine's good moves, plays its games and guesses as often right", () => {
    for (const k of c.games) {
      const heaps = k.heaps as unknown as nim.Heaps;
      const last = k.last as nim.Last;
      const name = `${heaps.join()} ${last}`;
      expect([nim.nimSum(heaps), nim.columns(heaps)], name).toEqual([k.nim_sum, k.columns]);
      expect(nim.goodMoves(heaps, last), name).toEqual(k.good);
      expect(nim.partners(heaps[2], heaps[3], last), name).toEqual(k.partners);
      expect(differences(k.guess, nim.guessChance(heaps, last)), name).toEqual([]);
      let left = heaps;
      for (const move of k.moves) {
        expect(nim.reply(left, last), name).toEqual(move);
        left = nim.after(left, move as unknown as nim.Move);
      }
      expect(left, name).toEqual([0, 0, 0, 0]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: nim.Start = { a: 3, b: 4, c: 5, d: 0, last: "wins" };
    expect(nim.heapsOf(page)).toEqual([3, 4, 5, 0]);
    expect(() => nim.heapsOf({ ...page, last: "draws" as nim.Last })).toThrow(/the last match one of/);
    for (const c of [16, -1, 2.5]) expect(() => nim.heapsOf({ ...page, c })).toThrow(/four heaps of 0 to 15/);
    expect(() => nim.heapsOf({ ...page, a: 0 })).toThrow(/at least one match/);
    for (const move of [
      [0, 0],
      [0, 4],
      [4, 1],
      [3, 1],
      [0, 1.5],
    ] as const) {
      expect(() => nim.after([3, 4, 5, 0], move)).toThrow(/a move takes/);
    }
    expect(() => nim.reply([0, 0, 0, 0], "wins")).toThrow(/no match is left/);
    expect(() => nim.guessChance([0, 0, 0, 0], "wins")).toThrow(/no match is left/);
    expect(() => nim.partners(16, 0, "wins")).toThrow(/four heaps/);
  });
});

describe("the port of three letters, one building block (codon)", () => {
  const c = cases.codon;

  it("has the engine's constants, table and counts", () => {
    expectEngineConstants([codon], c.constants);
    for (const [word, block] of Object.entries(c.meanings)) expect(codon.meaning(word), word).toBe(block);
    for (const [word, near, tally] of c.tallies as [string, string[], codon.Tally][]) {
      expect(differences(near, codon.neighbours(word)), word).toEqual([]);
      expect(differences(tally, codon.tally(word)), word).toEqual([]);
    }
    expect(differences(c.census, codon.census())).toEqual([]);
    expect([1, 2, 3].map(codon.wordsOf)).toEqual([4, 16, 64]);
  });

  it("reads, changes and compares every strand as the engine does", () => {
    for (const { strand, reading, outcome } of c.strands) {
      expect(differences(reading, codon.read(strand)), strand).toEqual([]);
      expect(differences(outcome, codon.compare(strand)), strand).toEqual([]);
    }
    for (const { place, changed, lost, doubled } of c.edits) {
      expect(codon.changed(codon.STRAND, place, "C")).toBe(changed);
      expect(codon.lost(codon.STRAND, place)).toBe(lost);
      expect(codon.doubled(codon.STRAND, place)).toBe(doubled);
    }
  });

  it("deals the same random codes", () => {
    for (const [seed, count, heap] of c.batches as [number, number, codon.Heap][]) {
      expect(differences(heap, codon.batch(seed, count)), String(seed)).toEqual([]);
    }
    expect(differences(c.heap, codon.heap(3))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.start;
    expect(() => codon.checkSetup(page)).not.toThrow();
    expect(() => codon.checkSetup({ ...page, strand: "AUG" })).toThrow(/54 to 66 letters/);
    expect(() => codon.checkSetup({ ...page, strand: `C${page.strand.slice(1)}` })).toThrow(/start word stays/);
    for (const place of [3, 61, 4.5]) {
      expect(() => codon.checkSetup({ ...page, place })).toThrow(/after the start word/);
    }
    for (const rounds of [0, 31, 1.5]) expect(() => codon.checkSetup({ ...page, rounds })).toThrow(/rounds are drawn/);
    expect(() => codon.changed(page.strand, 5, "T")).toThrow(/a letter is one of/);
    expect(() => codon.wordsOf(-1)).toThrow(/no fewer/);
    expect(() => codon.batch(-1)).toThrow(/32 bits/);
    expect(() => codon.batch(1, 0)).toThrow(/codes to a round/);
  });
});

describe("the port of the two coils (transformer)", () => {
  const c = cases.transformer;

  it("has the engine's constants, figures and moments", () => {
    expectEngineConstants([transformer], c.constants);
    const shared = c.shared.map(([gap]) => [gap, transformer.sharedH(gap)]);
    expect(differences(c.shared, shared)).toEqual([]);
    for (const k of c.setups) {
      const name = JSON.stringify(k.setup);
      expect(differences(k.mains, transformer.mains(k.setup)), name).toEqual([]);
      expect(differences(k.battery, transformer.battery(k.setup)), name).toEqual([]);
      for (const [source, t, there] of k.moments as [transformer.Source, number, transformer.Moment][]) {
        expect(differences(there, transformer.moment(k.setup, source, t)), `${name} ${source} ${t}`).toEqual([]);
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup;
    const refused = (change: Partial<transformer.Setup>) => () => transformer.mains({ ...page, ...change });
    for (const n1 of [0, 10_001, NaN]) expect(refused({ n1 })).toThrow(/a coil has/);
    expect(refused({ n2: 0 })).toThrow(/a coil has/);
    for (const gap_mm of [-1, 51]) expect(refused({ gap_mm })).toThrow(/the gap is/);
    for (const load_ohm of [0, 2e6]) expect(refused({ load_ohm })).toThrow(/the lamp has/);
    expect(() => transformer.moment(page, "battery", -1)).toThrow(/naught or later/);
  });
});

describe("the port of the walk down to the valley in fog (descent)", () => {
  const c = cases.descent;

  it("finds the engine's lands, bottoms, walks and figures", () => {
    // AlexNet's weights stand in the page's prose only.
    expectEngineConstants([descent], c.constants, ["ALEXNET_WEIGHTS"]);
    for (const [land, x, y, ...rest] of c.lands as [descent.Land, number, number, ...number[]][]) {
      const here = [
        descent.height(land, 7, x, y),
        ...descent.slope(land, 7, x, y),
        ...descent.curvatures(land, 7, x, y),
      ];
      expect(differences(rest, here), `${land} ${x} ${y}`).toEqual([]);
    }
    for (const [land, places] of Object.entries(c.bottoms)) {
      expect(differences(places, descent.bottoms(land as descent.Land)), land).toEqual([]);
    }
    for (const [start, step, curvature, steps, end] of c.along) {
      expect(descent.along(start, step, curvature, steps)).toBeCloseTo(end, 12);
    }
    for (const { setup, figures, path } of c.setups) {
      const done = descent.walk(setup as descent.Setup);
      expect(differences(path, done.path.slice(0, 12)), JSON.stringify(setup)).toEqual([]);
      expect(differences(figures, descent.figures(setup as descent.Setup, done)), JSON.stringify(setup)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.setups[0].setup as descent.Setup;
    const refused = (change: Partial<descent.Setup>) => () => descent.walk({ ...page, ...change });
    expect(refused({ land: "sea" as descent.Land })).toThrow(/valley, hills or line/);
    for (const step of [0, 3.1, Number.NaN]) expect(refused({ step })).toThrow(/step size/);
    for (const momentum of [-0.1, 1]) expect(refused({ momentum })).toThrow(/momentum/);
    for (const stretch of [0.5, 21]) expect(refused({ stretch })).toThrow(/stretch/);
    expect(refused({ x: 4.1 })).toThrow(/on the map/);
    expect(refused({ y: -2.6 })).toThrow(/on the map/);
  });
});

describe("the port of the red light through the finger (oximeter)", () => {
  const c = cases.oximeter;

  it("has the engine's constants", () => {
    expectEngineConstants([oximeter], c.constants);
  });

  it("dims the light and reads it as the engine does", () => {
    for (const k of c.fingers) {
      const name = JSON.stringify(k.finger);
      expect(differences(k.figures, oximeter.figures(k.finger)), name).toEqual([]);
      const light = k.light.map(([nm, part]) => [nm, part, oximeter.light(k.finger, nm, part)]);
      expect(differences(k.light, light), name).toEqual([]);
    }
  });

  it("beats, mixes the blood's colour and solves the law as the engine does", () => {
    const beats = c.beats.map(([p]) => [p, oximeter.beat(p)]);
    expect(differences(c.beats, beats)).toEqual([]);
    const readings = c.readings.map(([r, paths]) => [r, paths, oximeter.byLaw(r, paths), oximeter.byCalibration(r)]);
    expect(differences(c.readings, readings)).toEqual([]);
    const extinctions = c.extinctions.map(([nm, s]) => [nm, s, oximeter.extinction(nm, s)]);
    expect(differences(c.extinctions, extinctions)).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page: oximeter.Finger = { saturation: 0.98, layer_mm: 0.1, red_through: 0.02, veins: 0 };
    expect(() => oximeter.figures({ ...page, saturation: 0.69 })).toThrow(/70 to 100 %/);
    expect(() => oximeter.figures({ ...page, layer_mm: 0.4 })).toThrow(/0.02 to 0.3 mm/);
    expect(() => oximeter.figures({ ...page, red_through: 0 })).toThrow(/0.01 to 10 %/);
    expect(() => oximeter.figures({ ...page, veins: Number.NaN })).toThrow(/at most half/);
    expect(() => oximeter.light(page, 700, 0)).toThrow(/660 and 940/);
    expect(() => oximeter.light(page, 660, 1.5)).toThrow(/none to all/);
    expect(() => oximeter.extinction(665, 1)).toThrow(/every 20 nm/);
  });
});

describe("the port of the snowflake grown cell by cell (snowflake)", () => {
  const c = cases.snowflake;

  it("has the engine's constants, and gives a plate's side what the engine gives it", () => {
    expectEngineConstants([snowflake], c.constants, ["EXHIBIT_SEED", "IDEAL_PCT", "LARGEST_MM", "FERN_C"]);
    for (const { side, given } of c.uptakes) expect(differences(given, snowflake.uptake(side)), `${side}`).toEqual([]);
  });

  it("grows every flake as the engine does, cell for cell, through every change of the weather", () => {
    for (const k of c.flakes) {
      const flake = new snowflake.Crystal(k.air, k.seed, k.radius);
      for (const go of k.goes) {
        flake.add(go.added);
        flake.grow(go.steps);
        expect(go.look, JSON.stringify(k.air)).toEqual(flake.look());
        expect(go.water).toEqual(go.at.map(([q, r]) => flake.water(q, r)));
        expect(go.done).toBe(flake.done);
        if (go.kind !== null) expect(go.kind).toBe(flake.kind.join(""));
      }
    }
  });

  it("refuses what the engine refuses", () => {
    const page: snowflake.Air = { vapour: 0.4, added: 0.0005, uneven_pct: 0 };
    const refused = (change: Partial<snowflake.Air>) => () => new snowflake.Crystal({ ...page, ...change }, 1);
    for (const vapour of [-0.1, 0.9, NaN]) expect(refused({ vapour })).toThrow(/holds 0 to 0.8/);
    for (const added of [-0.1, 0.2, Infinity]) expect(refused({ added })).toThrow(/adds 0 to 0.1/);
    for (const uneven_pct of [-1, 51, 1.5]) expect(refused({ uneven_pct })).toThrow(/whole per cent/);
    for (const seed of [-1, 2 ** 32]) expect(() => new snowflake.Crystal(page, seed)).toThrow(/a seed/);
    for (const radius of [2, 61, 5.5]) expect(() => new snowflake.Crystal(page, 1, radius)).toThrow(/3 to 60 cells/);
    expect(() => new snowflake.Crystal(page, 1).grow(-1)).toThrow(/steps at a time/);
    expect(() => snowflake.uptake(21)).toThrow(/the plate reaches/);
  });
});

describe("the port of the siphon (siphon)", () => {
  const c = cases.siphon;

  it("has the engine's constants, air, figures, pressures and runs", () => {
    expectEngineConstants([siphon], c.constants);
    for (const [up, air, limit] of c.airs) {
      expect(differences([air, limit], [siphon.airPa(up), siphon.limitM(up)]), String(up)).toEqual([]);
    }
    for (const row of c.hoses) {
      const hose = row.hose as siphon.Hose;
      const port = {
        hose,
        drop: row.drop,
        figures: siphon.figures(hose, row.drop),
        profile: siphon.profile(hose, row.drop),
        later: siphon.later(hose, row.drop, 200),
      };
      expect(differences(row, port), JSON.stringify(hose)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: siphon.Hose = { crest_m: 0.5, fall_m: 0.4, altitude_m: 0 };
    const refused = (change: Partial<siphon.Hose>) => () => siphon.figures({ ...page, ...change }, 0);
    for (const crest_m of [0.1, 13, NaN]) expect(refused({ crest_m })).toThrow(/the crest is/);
    for (const fall_m of [-0.2, 2.1]) expect(refused({ fall_m })).toThrow(/the outlet is/);
    for (const altitude_m of [-1, 12_600]) expect(refused({ altitude_m })).toThrow(/the tank stands/);
    for (const drop of [-0.01, 0.21, NaN]) expect(() => siphon.figures(page, drop)).toThrow(/falls no further/);
    for (const steps of [-1, 1.5]) expect(() => siphon.later(page, 0, steps)).toThrow(/whole steps/);
    expect(() => siphon.airPa(13_000)).toThrow(/the tank stands/);
  });
});

describe("the port of the thermos flask (thermos)", () => {
  const c = cases.thermos;

  it("has the engine's constants, ways through the gap and days", () => {
    expectEngineConstants([thermos], c.constants);
    for (const [pa, passed] of c.airs) expect(differences(passed, thermos.gasPerArea(pa)), String(pa)).toEqual([]);
    for (const [grey, share] of c.walls) expect(differences(share, thermos.effective(grey)), String(grey)).toEqual([]);
    for (const row of c.flasks) {
      const flask = row.flask as thermos.Flask;
      const port = {
        flask,
        figures: thermos.figures(flask),
        four: thermos.four(flask),
        after: thermos.after(flask, 3),
        day: thermos.course(flask).filter((_, i) => i % 12 === 0),
      };
      expect(differences(row, port), JSON.stringify(flask)).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page = c.flasks[0].flask as thermos.Flask;
    const refused = (change: Partial<thermos.Flask>) => () => thermos.figures({ ...page, ...change });
    for (const drink_c of [-1, 96, NaN]) expect(refused({ drink_c })).toThrow(/the drink is/);
    for (const room_c of [-1, 41]) expect(refused({ room_c })).toThrow(/the room is/);
    for (const pressure_pa of [0, 2e5, NaN]) expect(refused({ pressure_pa })).toThrow(/the gap holds/);
    for (const neck_w_k of [-0.01, 0.3]) expect(refused({ neck_w_k })).toThrow(/neck and stopper/);
    for (const hours of [0, 25, NaN]) expect(() => thermos.course(page, hours)).toThrow(/1 to 24/);
    expect(() => thermos.losses(page, 100)).toThrow(/the drink is/);
    for (const grey of [0, 1.1, NaN]) expect(() => thermos.effective(grey)).toThrow(/an emissivity/);
  });
});

describe("the port of the telescope of two lenses (telescope)", () => {
  const c = cases.telescope;

  it("holds the engine's constants, every telescope's figures, its rays and the finest detail", () => {
    expectEngineConstants([telescope], c.constants);
    for (const { telescope: built, figures, rays } of c.telescopes) {
      const t = built as telescope.Telescope;
      expect(differences(figures, telescope.figures(t)), JSON.stringify(built)).toEqual([]);
      for (const { height, angle, ray } of rays) {
        expect(differences(ray, telescope.trace(t, height, angle)), JSON.stringify(built)).toEqual([]);
      }
    }
    for (const { aperture, power, km } of c.finest) {
      expect(differences(km, telescope.finestKm(aperture, power))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const page: telescope.Telescope = {
      kind: "kepler",
      objective_mm: 1000,
      eyepiece_mm: 25,
      aperture_mm: 60,
      pupil_mm: 4,
    };
    const refused = (change: Partial<telescope.Telescope>) => () => telescope.figures({ ...page, ...change });
    expect(refused({ kind: "newton" as telescope.Kind })).toThrow(/Kepler's or Galilei's/);
    for (const objective_mm of [199, 1201, NaN]) expect(refused({ objective_mm })).toThrow(/200 to 1200/);
    for (const eyepiece_mm of [4, 51]) expect(refused({ eyepiece_mm })).toThrow(/5 to 50/);
    for (const aperture_mm of [9, 101]) expect(refused({ aperture_mm })).toThrow(/10 to 100/);
    expect(refused({ pupil_mm: 2 })).toThrow(/2.5 to 8/);
    expect(() => telescope.lensArcsec(0)).toThrow(/wider than naught/);
    expect(() => telescope.finestKm(60, 0)).toThrow(/more than naught/);
    expect(() => telescope.trace(page, Infinity, 0)).toThrow(/height and an angle/);
  });
});

describe("the port of the strip with one side (mobius)", () => {
  const c = cases.mobius;
  // A naught, and what rounding leaves of one: compared a step away from it.
  const placed = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(placed)
      : v !== null && typeof v === "object"
        ? Object.fromEntries(Object.entries(v).map(([key, value]) => [key, placed(value)]))
        : typeof v === "number"
          ? v + 10
          : v;

  it("counts the engine's sides, edges and pieces and draws its surface", () => {
    expectEngineConstants([mobius], c.constants, ["SHORTEST_CM"]);
    for (const k of c.strips) {
      const strip = k.strip as mobius.Strip;
      expect(differences(placed(k.figures), placed(mobius.figures(strip))), JSON.stringify(strip)).toEqual([]);
    }
    for (const k of c.cuts) {
      const cut = k.cut as mobius.Cut;
      expect(differences(placed(k.lines), placed(mobius.cutLines(k.twists, cut)))).toEqual([]);
      expect(mobius.goal(k.twists, cut), `${k.twists} ${cut}`).toBe(k.goal);
    }
    for (const [lane, apart, drawn] of c.lanes) expect(mobius.laneCm(lane, apart)).toBeCloseTo(drawn, 12);
    for (const [twists, rounds, v, point] of c.points as [number, number, number, number[]][]) {
      expect(differences(placed(point), placed([...mobius.at(twists, rounds, v)]))).toEqual([]);
    }
  });

  it("refuses what the engine refuses", () => {
    const start: mobius.Strip = { twists: 1, cut: "none", way: 0, apart: 0 };
    const refused = (change: Partial<mobius.Strip>) => () => mobius.figures({ ...start, ...change });
    for (const twists of [-1, 4, 1.5]) expect(refused({ twists })).toThrow(/a whole number from 0 to 3/);
    expect(refused({ cut: "across" as mobius.Cut })).toThrow(/down the middle/);
    for (const way of [-0.1, 2.1, NaN]) expect(refused({ way })).toThrow(/0 to 2 rounds/);
    expect(refused({ apart: 1.1 })).toThrow(/pulled apart by 0 to 1/);
  });
});

describe("the port of the crowd tested twice (regression)", () => {
  const c = cases.regression;

  it("keeps the engine's constants, Galton's table and both his slopes", () => {
    const words = ["EXHIBIT_SEED", "GALTON_MIDDLE_IN", "GALTON_CHILD", "GALTON_PARENT"];
    expectEngineConstants([regression], c.constants, words);
    expect(differences(c.galton, regression.galton())).toEqual([]);
    // The rows the page draws, as the unit test works them out from the same table.
    const rows = regression.galtonRows();
    expect(rows).toHaveLength(9);
    for (const [parents, children, count] of [
      [71.5, 178.1, 43],
      [64.5, 166.0, 23],
    ]) {
      const row = rows.find(([p]) => p === parents)!;
      expect(row[1] * 2.54).toBeCloseTo(children, 1);
      expect(row[2]).toBe(count);
    }
  });

  it("tests the engine's crowds twice, picks the same people and says the same of them", () => {
    for (const row of c.crowds) {
      const crowd = row.crowd as regression.Crowd;
      const name = JSON.stringify(crowd);
      if (row.tests) expect(differences(row.tests, regression.tests(crowd)), name).toEqual([]);
      expect(differences(row.figures, regression.figures(crowd)), name).toEqual([]);
      expect(differences(row.backwards, regression.backwards(crowd)), name).toEqual([]);
    }
    const scores = c.scores.map(([score, skill]) => [
      score,
      skill,
      regression.foreseen(score, skill),
      regression.less(score, skill),
    ]);
    expect(differences(c.scores, scores)).toEqual([]);
    expect(differences(c.tenth_back, regression.foreseen(100, 0.9, 80))).toEqual([]);
  });

  it("refuses what the engine refuses", () => {
    const page = c.crowds[0].crowd as regression.Crowd;
    const refused = (change: Partial<regression.Crowd>) => () => regression.tests({ ...page, ...change });
    for (const people of [0, 99, NaN]) expect(refused({ people })).toThrow(/a crowd is one of/);
    for (const share of [0, 0.2, NaN]) expect(refused({ share })).toThrow(/the share picked/);
    for (const skill of [-0.1, 1.1, NaN]) expect(refused({ skill })).toThrow(/the skill's share/);
    for (const praise of [5.1, NaN]) expect(refused({ praise })).toThrow(/a word moves/);
    expect(refused({ blame: -5.1 })).toThrow(/a word moves/);
    for (const seed of [-1, 2 ** 32, 1.5]) expect(refused({ seed })).toThrow(/a seed/);
    expect(() => regression.foreseen(NaN, 0.5)).toThrow(/a finite number/);
    expect(() => regression.less(60, 2)).toThrow(/the skill's share/);
    expect(() => regression.doubt({ ...page, share: 0.3 })).toThrow(/the share picked/);
    expect(() => regression.backwards({ ...page, people: 10 })).toThrow(/a crowd is one of/);
  });
});

/**
 * The forearm as a lever, ported from `backend/staunlabor/domain/experiments/lever_arm_muscle.py` and held to it by
 * `engine-cases.json` (`simulate.test.ts`). The engine's docstring says what is modelled, from which sources, and what
 * is left out.
 */

/** Standard gravity, m/s². */
export const G0 = 9.80665;
/** From the elbow up to where the muscle is hung, cm. */
export const ANCHOR_CM = 30.0;
/** From the elbow to the centre of gravity of forearm and hand, cm. */
export const ARM_CENTRE_CM = 16.0;
/** The bend the page goes through, degrees between upper arm and forearm. */
export const ANGLES = [30.0, 150.0] as const;
/** How long the fibres of the biceps' long head are, cm. */
export const FIBRE_CM = 12.8;

export const LOADS_KG = [0.0, 25.0] as const;
export const REACHES_CM = [15.0, 40.0] as const;
export const ATTACHES_CM = [2.0, 20.0] as const;
export const ARMS_KG = [0.0, 4.0] as const;

export interface Setup {
  load_kg: number;
  /** How far from the elbow the load hangs, along the forearm, cm. */
  reach_cm: number;
  /** How far from the elbow the muscle is hooked on, along the forearm, cm. */
  attach_cm: number;
  /** Forearm and hand, kg. */
  arm_kg: number;
  /** The angle between upper arm and forearm, degrees. */
  angle_deg: number;
}

export interface ArmFigures {
  load_lever_cm: number;
  lever_cm: number;
  torque_nm: number;
  muscle_n: number;
  muscle_kg: number;
  /** The bones' push on the forearm at the elbow: outwards, upwards, and altogether. */
  joint_x_n: number;
  joint_y_n: number;
  joint_n: number;
  /** From 150° to 30°: how much shorter the muscle gets, how far the load goes along its arc, and the work. */
  shorten_cm: number;
  path_cm: number;
  work_j: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function check(setup: Setup): void {
  const bounds: [number, readonly [number, number], string][] = [
    [setup.load_kg, LOADS_KG, "the load is 0 to 25 kg"],
    [setup.reach_cm, REACHES_CM, "the load hangs 15 to 40 cm from the elbow"],
    [setup.attach_cm, ATTACHES_CM, "the muscle is hooked on 2 to 20 cm from the elbow"],
    [setup.arm_kg, ARMS_KG, "forearm and hand are 0 to 4 kg"],
    [setup.angle_deg, ANGLES, "the elbow is bent to 30 to 150 degrees"],
  ];
  for (const [value, [low, high], words] of bounds) if (!(value >= low && value <= high)) throw new Error(words);
}

/** The muscle's line from the forearm to the upper arm, by the law of cosines. */
function lengthCm(attachCm: number, angleDeg: number): number {
  const across = 2 * attachCm * ANCHOR_CM * Math.cos(radians(angleDeg));
  return Math.sqrt(attachCm ** 2 + ANCHOR_CM ** 2 - across);
}

/** The pull, the push in the joint and what the way costs, for one arm held still. */
export function figures(setup: Setup): ArmFigures {
  check(setup);
  const a = setup.attach_cm;
  const theta = radians(setup.angle_deg);
  const length = lengthCm(a, setup.angle_deg);
  const lever = (a * ANCHOR_CM * Math.sin(theta)) / length;
  const levelNm = ((setup.load_kg * setup.reach_cm + setup.arm_kg * ARM_CENTRE_CM) * G0) / 100;
  const torque = levelNm * Math.sin(theta);
  const pull = (100 * torque) / lever;
  const jointX = (pull * a * Math.sin(theta)) / length;
  const jointY = (setup.load_kg + setup.arm_kg) * G0 - (pull * (ANCHOR_CM - a * Math.cos(theta))) / length;
  const [bent, straight] = ANGLES;
  return {
    load_lever_cm: setup.reach_cm * Math.sin(theta),
    lever_cm: lever,
    torque_nm: torque,
    muscle_n: pull,
    muscle_kg: pull / G0,
    joint_x_n: jointX,
    joint_y_n: jointY,
    joint_n: Math.hypot(jointX, jointY),
    shorten_cm: lengthCm(a, straight) - lengthCm(a, bent),
    path_cm: setup.reach_cm * radians(straight - bent),
    work_j: levelNm * (Math.cos(radians(bent)) - Math.cos(radians(straight))),
  };
}

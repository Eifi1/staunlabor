/**
 * The picture that keeps looking, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/picture_gaze.py` — a face's places as a visitor sees them on a flat picture and on a
 * solid head, and the gaze his eye reads from both — held to it by `simulate.test.ts`.
 *
 * Why here: the reader walks past at 60 frames a second, and the drawing projects its lines with the same function. Closed
 * forms, no time loop. No route. A change to the model is made in Python first.
 */

export const EYE_X_MM = 31.5;
export const HALF_OPENING_MM = 15;
export const BALL_MM = 12;
export const BALL_DEPTH_MM = 8;
export const NOSE_MM = 35;
export const NOSE_BELOW_MM = 45;
export const CONE_DEG = 5;
export const BREAKS_DEG = 38;
export const LISA_DEG = 15.4;
export const ANGLE_DEG: readonly [number, number] = [-60, 60];
export const GAZE_DEG: readonly [number, number] = [-20, 20];
export const DISTANCE_M: readonly [number, number] = [0.5, 5];

/** A place of the face, millimetres from the middle between the eyes: to the visitor's right, up, out of the wall. */
export type Place = readonly [number, number, number];

/** The engine's `Visit`: where the visitor stands, degrees and metres, and where the eyes were painted to look, degrees. */
export interface Visit {
  angle_deg: number;
  gaze_deg: number;
  distance_m: number;
}

/** The engine's `Figures`. */
export interface GazeFigures {
  width_pct: number;
  picture_deg: number;
  head_deg: number;
  picture_iris_pct: number;
  head_iris_pct: number;
  picture_past_cm: number;
  head_past_cm: number;
  reach_cm: number;
}

/** The engine's `Face`: each eye's left corner, iris and right corner, and the nose's tip. */
interface Face {
  left: readonly Place[];
  right: readonly Place[];
  nose: Place;
}

/** The engine's `Visit.__post_init__`: the same bounds, the same refusals. */
function checkVisit({ angle_deg, gaze_deg, distance_m }: Visit): void {
  if (!(angle_deg >= ANGLE_DEG[0] && angle_deg <= ANGLE_DEG[1]))
    throw new Error("the visitor stands at -60 to 60 degrees");
  if (!(gaze_deg >= GAZE_DEG[0] && gaze_deg <= GAZE_DEG[1]))
    throw new Error("the eyes are turned by -20 to 20 degrees");
  if (!(distance_m >= DISTANCE_M[0] && distance_m <= DISTANCE_M[1]))
    throw new Error("the visitor stands 0.5 to 5 m away");
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function solid(gazeDeg: number): Face {
  const turn = radians(gazeDeg);
  const iris = [BALL_MM * Math.sin(turn), BALL_MM * Math.cos(turn) - BALL_DEPTH_MM] as const;
  const eye = (x: number): Place[] => [
    [x - HALF_OPENING_MM, 0, 0],
    [x + iris[0], 0, iris[1]],
    [x + HALF_OPENING_MM, 0, 0],
  ];
  return { left: eye(-EYE_X_MM), right: eye(EYE_X_MM), nose: [0, -NOSE_BELOW_MM, NOSE_MM] };
}

/** A place as the painter put it down: its view from straight ahead and far away. */
export function flat([x, y]: Place): Place {
  return [x, y, 0];
}

function painted(face: Face): Face {
  return { left: face.left.map(flat), right: face.right.map(flat), nose: flat(face.nose) };
}

/** Where the visitor sees a place, across and up, in millimetres at the distance of the wall's middle. */
export function project([x, y, z]: Place, visit: Visit): readonly [number, number] {
  const turn = radians(visit.angle_deg);
  const nearer = x * Math.sin(turn) + z * Math.cos(turn);
  const scale = 1 / (1 - nearer / (1000 * visit.distance_m));
  return [(x * Math.cos(turn) - z * Math.sin(turn)) * scale, y * scale];
}

/** The gaze from the line of sight, degrees, and the irises' mean place, from −1 at the left corner to 1 at the right. */
function readDeg(face: Face, visit: Visit): readonly [number, number] {
  const eyes = [face.left, face.right].map((eye) => {
    const [left, iris, right] = eye.map((place) => project(place, visit)[0]);
    return { middle: (left + right) / 2, share: (2 * iris - left - right) / (right - left) };
  });
  const share = (eyes[0].share + eyes[1].share) / 2;
  const [low, high] = [eyes[0].middle, eyes[1].middle];
  const nose = (2 * project(face.nose, visit)[0] - low - high) / (high - low);
  const head = Math.atan((nose * EYE_X_MM) / NOSE_MM);
  const side = (share * HALF_OPENING_MM * Math.cos(head) + BALL_DEPTH_MM * Math.sin(head)) / BALL_MM;
  return [degrees(Math.asin(Math.max(-1, Math.min(1, side)))), share];
}

/** The page's numbers for one place of the visitor. */
export function figures(visit: Visit): GazeFigures {
  checkVisit(visit);
  const head = solid(visit.gaze_deg);
  const [pictureDeg, pictureShare] = readDeg(painted(head), visit);
  const [headDeg, headShare] = readDeg(head, visit);
  const awayCm = 100 * visit.distance_m;
  return {
    width_pct: 100 * Math.cos(radians(visit.angle_deg)),
    picture_deg: pictureDeg,
    head_deg: headDeg,
    picture_iris_pct: 50 * (1 + pictureShare),
    head_iris_pct: 50 * (1 + headShare),
    picture_past_cm: awayCm * Math.abs(Math.sin(radians(pictureDeg))),
    head_past_cm: awayCm * Math.abs(Math.sin(radians(headDeg))),
    reach_cm: awayCm * Math.sin(radians(CONE_DEG)),
  };
}

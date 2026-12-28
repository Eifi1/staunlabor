"""A crowd at a door (the page ``exitcrowd``): 120 people, one door a metre wide, and how long it takes until all are out,
the harder they press; and a pillar put before the door.

**The model** is D. Helbing, I. Farkas and T. Vicsek's (*Nature* 407, 487, 2000; read as arXiv:cond-mat/0009448), with their numbers.
Every person is a disc that wants to go at the pace ``v₀`` towards the door and gets up to it within ``τ``; each keeps away from the
others and from the walls with a push ``A·exp((r − d)/B)``, which stands for the wish for room and not for a touch. Where two discs
do touch, two forces join in, which the paper took from grains: the bodies are squeezed, ``k·(r − d)``, and they rub,
``κ·(r − d)·Δv``. The rubbing is what lets a ring of people wedge fast before the door.

**What is this site's own.** The paper has 200 people in a room of 15 m and gives no program: how its people aim, how they stand at
the start and how it takes its steps is not in it. Here 120 start in rows in a room 10 m wide; each heads for the nearest point of the
door his shoulders fit through, and round the pillar where it stands in his way (:func:`_aim`). The door is a gap in a wall
without thickness. With this the crowd is out soonest at
2 m/s, where the paper has 1.5 for its 200.

**The clock.** Steps of 2 ms, speeds first, then places. A crowd is chaotic: one last bit rounded the other way and other people go
first. So the exponential is worked out by :func:`_exp` from products alone, which a browser repeats bit for bit; the port follows
every crowd exactly, and a crowd has one time, not two.

**The surveys** (:data:`PACE_TIMES_S`, :data:`PILLAR_TIMES_S`) are ten crowds for each setting, run once with this module; the tests
run some of them again, the port's a whole set. With steps half as long the curve is the same within its scatter; only the pillar
1 m before the door, which shuts it twice in ten, then lets all ten crowds through, slowly.

**What it leaves out.** Falling, and the injured, who in the paper stay in the way above 1600 N on a metre of girth: this crowd passes
that at a walking pace already, so its loads are drawn as more or less and never given in newtons. Talking, waiting, letting someone
go first; people of other sizes and strengths; the depth of a door frame. What drills with real people found stands in
:data:`DRILLS_S`, and that a pillar did nothing noticeable in them stands in the page's text and in ``checks/exitcrowd.py``.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass, field

#: The paper's people: 80 kg, and 0.5 s until they are at their pace.
MASS_KG = 80.0
SETTLE_S = 0.5
#: The paper's A and B: the push at the moment of touching, and over what distance it falls to 1/e.
PUSH_N = 2000.0
REACH_M = 0.08
#: The paper's k and κ, for bodies that touch.
SQUEEZE_N_M = 1.2e5
RUB_KG_M_S = 2.4e5
#: The paper's diameters, 0.5 to 0.7 m, as radii.
RADIUS_M = (0.25, 0.35)

PEOPLE = 120
ROOM_M = 10.0
DOOR_M = 1.0
#: The pillar's radius, and how far to the side of the door's middle it stands, by the way chosen.
PILLAR_RADIUS_M = 0.3
ASIDE_M = {"none": 0.0, "middle": 0.0, "aside": 0.4}
PILLARS = tuple(ASIDE_M)
#: The bounds: the pace, and the free space between the pillar and the door.
PACE_M_S = (1.0, 5.0)
GAP_M = (0.8, 1.5)

STEP_S = 0.002
#: Nobody out for this long, and the run is over: the door is shut.
SHUT_S = 60.0
#: Further apart than this, skin to skin, two do not feel each other (13 N are left of 2000).
FEEL_M = 0.4
#: Who is near whom is looked up every so many steps, with this much to spare.
LOOK_STEPS = 20
SPARE_M = 0.2
#: The rows at the start: how far apart, how far each is moved by chance, and how far the first is from the door.
ROW_M = 0.75
JITTER_M = 0.1
FIRST_M = 2.5
#: Who is this far behind the door is gone.
GONE_M = 1.5

#: The settings surveyed, and the seconds until the last of ten crowds (seeds 1 to 10) was out; ``None`` where the door shut.
PACES = (1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 5.0)
GAPS = (0.8, 1.0, 1.2, 1.5)
#: The pace of the pillars' survey.
RUSH_M_S = 4.0
PACE_TIMES_S: tuple[tuple[float | None, ...], ...] = (
    (148.534, 141.512, 159.318, 164.678, 148.542, 159.356, 152.944, 154.268, 149.922, 139.21),
    (105.8, 99.812, 107.382, 107.34, 97.214, 106.298, 104.024, 103.254, 101.188, 104.292),
    (81.894, 84.574, 85.726, 86.69, 87.986, 90.784, 87.322, 77.094, 84.108, 83.136),
    (85.424, 83.346, 85.826, 85.018, 97.578, 81.744, 86.166, 81.536, 86.752, 96.02),
    (90.186, 88.622, 86.492, 99.456, 89.034, 85.914, 84.134, 86.532, 89.792, 89.702),
    (84.982, 90.998, 92.494, 94.486, 88.226, 90.212, 99.408, 83.68, 95.436, 91.944),
    (91.246, 93.676, 99.344, 90.154, 90.546, 93.81, 107.938, 79.146, 99.704, 93.552),
    (95.014, 95.474, 103.916, 90.868, 106.138, 107.012, 90.074, 107.206, 106.964, 98.336),
)
PILLAR_TIMES_S: dict[str, tuple[tuple[float | None, ...], ...]] = {
    "middle": (
        (78.878, 87.706, 83.226, 86.58, 74.176, 82.896, 78.954, 83.75, 91.322, 95.998),
        (109.944, 139.346, 113.468, None, 115.778, 137.086, None, 120.03, 113.148, 132.766),
        (86.656, 97.868, 94.054, 94.418, 92.242, 96.658, 96.426, 87.32, 94.538, 88.674),
        (86.912, 89.584, 102.208, 90.052, 91.65, 101.956, 94.116, 92.29, 94.88, 102.252),
    ),
    "aside": (
        (101.682, None, 111.994, 79.68, 90.366, 90.698, 109.272, 105.742, 110.896, 100.232),
        (85.812, 97.236, 102.936, 80.19, 98.026, 93.298, 102.202, 106.706, 87.754, 80.728),
        (84.082, 101.634, 100.422, 98.312, 85.598, 83.828, 101.094, 77.71, 91.464, 89.44),
        (93.138, 87.946, 101.098, 89.548, 92.916, 102.888, 105.518, 92.48, 92.238, 93.992),
    ),
}

#: The drill of 2014 (85 students, a door 75 cm wide): seconds a person, and the authors' 95 % interval.
DRILL_PEOPLE = 85
DRILLS_S = {"calm": (0.32, 0.05), "pushing": (0.38, 0.04)}


@dataclass(frozen=True)
class Setup:
    #: v₀: how fast everyone wants to go.
    pace_m_s: float = 1.5
    #: No pillar, one before the middle of the door, or one 40 cm to the side.
    pillar: str = "none"
    #: The free space between the pillar and the door's line.
    gap_m: float = 1.0
    #: How the crowd stands and how broad each is.
    seed: int = 1

    def __post_init__(self) -> None:
        if not PACE_M_S[0] <= self.pace_m_s <= PACE_M_S[1]:
            raise ValueError("the pace is 1 to 5 m/s")
        if self.pillar not in PILLARS:
            raise ValueError(f"the pillar is one of {', '.join(PILLARS)}")
        if not GAP_M[0] <= self.gap_m <= GAP_M[1]:
            raise ValueError("the pillar stands 0.8 to 1.5 m before the door")
        if not 0 <= self.seed < 2**32:
            raise ValueError("the seed is 0 to 2^32 - 1")


@dataclass
class Crowd:
    """Everyone's place, speed and radius, metres and m/s: the door's middle is at 0, 0, the room where x < 0.
    :func:`advance` changes it in place."""

    x: list[float]
    y: list[float]
    vx: list[float]
    vy: list[float]
    r: list[float]
    #: The load on each now, newtons on a metre of girth.
    load: list[float]
    steps: int = 0
    #: When each one who is out went through the door, s, in that order; and whether person i is out.
    out_s: list[float] = field(default_factory=list)
    out: list[bool] = field(default_factory=list)
    #: Who is still drawn, and the pairs near each other.
    here: list[int] = field(default_factory=list)
    pairs: list[tuple[int, int]] = field(default_factory=list)


def _draws(seed: int, count: int) -> list[float]:
    """Mulberry32's first ``count`` numbers from ``seed``, in [0, 1)."""
    found = []
    state = seed
    for _ in range(count):
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        found.append((t ^ (t >> 14)) / 4294967296)
    return found


def start(setup: Setup) -> Crowd:
    """The crowd before anyone moves: in rows, each a little out of line."""
    draws = _draws(setup.seed, 3 * PEOPLE)
    across = math.floor(ROOM_M / ROW_M)
    x, y, r = [], [], []
    for i in range(PEOPLE):
        a, b, c = draws[3 * i : 3 * i + 3]
        x.append(-FIRST_M - (i // across) * ROW_M + (a - 0.5) * JITTER_M)
        y.append((i % across - (across - 1) / 2) * ROW_M + (b - 0.5) * JITTER_M)
        r.append(RADIUS_M[0] + (RADIUS_M[1] - RADIUS_M[0]) * c)
    still = [0.0] * PEOPLE
    return Crowd(x, y, [*still], [*still], r, [*still], out=[False] * PEOPLE, here=list(range(PEOPLE)))


def _exp(u: float) -> float:
    """e^u to six digits for the u of this model, from products alone: ``(e^(u/64))^64``."""
    t = u / 64
    p = 1 + t * (1 + t / 2 * (1 + t / 3 * (1 + t / 4)))
    p *= p
    p *= p
    p *= p
    p *= p
    p *= p
    return p * p


def push_n(overlap_m: float) -> float:
    """The push apart, newtons, of two whose bodies overlap by so much; below naught they stand apart."""
    push = PUSH_N * _exp(overlap_m / REACH_M)
    return push + SQUEEZE_N_M * overlap_m if overlap_m > 0 else push


def pillar_at(setup: Setup) -> tuple[float, float] | None:
    """The pillar's middle, or ``None`` without one."""
    if setup.pillar == "none":
        return None
    return -setup.gap_m - PILLAR_RADIUS_M, ASIDE_M[setup.pillar]


def _aim(x: float, y: float, r: float, pillar: tuple[float, float] | None) -> tuple[float, float]:
    """Which way someone wants to go, as a vector of length one: to the nearest point of the door his shoulders fit through, past the
    pillar on the nearer side where it is in the way, and straight on behind the door."""
    if x >= 0:
        return 1.0, 0.0
    room = DOOR_M / 2 - r
    dx, dy = -x, min(room, max(-room, y)) - y
    d = math.sqrt(dx * dx + dy * dy)
    dx, dy = dx / d, dy / d
    if pillar is None:
        return dx, dy
    px, py = pillar[0] - x, pillar[1] - y
    ahead, side, need = px * dx + py * dy, dx * py - dy * px, PILLAR_RADIUS_M + r
    if not (0 < ahead < d and -need < side < need):
        return dx, dy
    past = -need if side >= 0 else need
    gx, gy = px - past * dy, py + past * dx
    d = math.sqrt(gx * gx + gy * gy)
    return gx / d, gy / d


def _things(x: float, y: float, r: float, pillar: tuple[float, float] | None) -> list[tuple[float, float, float]]:
    """The nearest points of the walls someone can feel, and the pillar: x, y and radius."""
    feel = r + FEEL_M
    near = []
    if -feel < x < feel:
        near.append((0.0, max(DOOR_M / 2, y), 0.0))
        near.append((0.0, min(-DOOR_M / 2, y), 0.0))
    if x < 0 and y > ROOM_M / 2 - feel:
        near.append((x, ROOM_M / 2, 0.0))
    if x < 0 and y < feel - ROOM_M / 2:
        near.append((x, -ROOM_M / 2, 0.0))
    if pillar is not None:
        near.append((pillar[0], pillar[1], PILLAR_RADIUS_M))
    return near


def _alone(crowd: Crowd, setup: Setup, i: int, pillar: tuple[float, float] | None) -> tuple[float, float, float]:
    """The force on person i from his own wish, the walls and the pillar, and the sum of the pushes among it."""
    x, y, vx, vy, r = crowd.x[i], crowd.y[i], crowd.vx[i], crowd.vy[i], crowd.r[i]
    gx, gy = _aim(x, y, r, pillar)
    fx = MASS_KG * (setup.pace_m_s * gx - vx) / SETTLE_S
    fy = MASS_KG * (setup.pace_m_s * gy - vy) / SETTLE_S
    load = 0.0
    for tx, ty, size in _things(x, y, r, pillar):
        dx, dy = x - tx, y - ty
        d = math.sqrt(dx * dx + dy * dy)
        over = r + size - d
        if over < -FEEL_M:
            continue
        dx, dy = dx / d, dy / d
        push = push_n(over)
        load += push
        rub = RUB_KG_M_S * over * (vy * dx - vx * dy) if over > 0 else 0.0
        fx += push * dx + rub * dy
        fy += push * dy - rub * dx
    return fx, fy, load


def _look(crowd: Crowd) -> None:
    """Who is still here, and who is near whom."""
    x, y, r = crowd.x, crowd.y, crowd.r
    crowd.here = [i for i in crowd.here if x[i] < GONE_M]
    crowd.pairs = []
    for at, i in enumerate(crowd.here):
        for j in crowd.here[at + 1 :]:
            dx, dy, reach = x[i] - x[j], y[i] - y[j], r[i] + r[j] + FEEL_M + SPARE_M
            if dx * dx + dy * dy < reach * reach:
                crowd.pairs.append((i, j))


def _step(crowd: Crowd, setup: Setup, pillar: tuple[float, float] | None) -> None:
    """Two milliseconds: every force, then the speeds, then the places."""
    if crowd.steps % LOOK_STEPS == 0:
        _look(crowd)
    x, y, vx, vy, r = crowd.x, crowd.y, crowd.vx, crowd.vy, crowd.r
    fx, fy, load = [0.0] * PEOPLE, [0.0] * PEOPLE, [0.0] * PEOPLE
    for i in crowd.here:
        fx[i], fy[i], load[i] = _alone(crowd, setup, i, pillar)
    for i, j in crowd.pairs:
        dx, dy = x[i] - x[j], y[i] - y[j]
        d = math.sqrt(dx * dx + dy * dy)
        over = r[i] + r[j] - d
        if over < -FEEL_M:
            continue
        dx, dy = dx / d, dy / d
        push = push_n(over)
        rub = RUB_KG_M_S * over * ((vy[j] - vy[i]) * dx - (vx[j] - vx[i]) * dy) if over > 0 else 0.0
        ax, ay = push * dx - rub * dy, push * dy + rub * dx
        fx[i] += ax
        fy[i] += ay
        fx[j] -= ax
        fy[j] -= ay
        load[i] += push
        load[j] += push
    crowd.steps += 1
    for i in crowd.here:
        vx[i] += fx[i] / MASS_KG * STEP_S
        vy[i] += fy[i] / MASS_KG * STEP_S
        x[i] += vx[i] * STEP_S
        y[i] += vy[i] * STEP_S
        crowd.load[i] = load[i] / (2 * math.pi * r[i])
        if x[i] > 0 and not crowd.out[i]:
            crowd.out[i] = True
            crowd.out_s.append(crowd.steps * STEP_S)


def over(crowd: Crowd) -> str | None:
    """Whether the run has ended: everyone ``out``, or the door ``shut``, nobody through for a minute."""
    if len(crowd.out_s) == PEOPLE:
        return "out"
    last = crowd.out_s[-1] if crowd.out_s else 0.0
    return "shut" if crowd.steps * STEP_S - last >= SHUT_S else None


def advance(crowd: Crowd, setup: Setup, steps: int) -> None:
    """``steps`` steps on, or fewer if the run ends."""
    pillar = pillar_at(setup)
    for _ in range(steps):
        if over(crowd):
            return
        _step(crowd, setup, pillar)


def longest_s(out_s: list[float], now_s: float) -> float:
    """The longest time nobody went out since the first one did, s; the wait still running at ``now_s`` counts, or a shut door would
    show a shorter one than the minute it has been shut."""
    return max((b - a for a, b in itertools.pairwise([*out_s, now_s])), default=0.0)


@dataclass(frozen=True)
class Figures:
    """What a pace alone settles: one person's drive, and when two who are pressed together touch."""

    #: m·v₀/τ: how hard one presses who wants to go on and cannot, N.
    drive_n: float
    #: The space that is left between two when one presses like that and the other does not give way, m.
    space_m: float
    #: How many must press from behind, one behind the other, until someone who stands still is touched.
    row: int


def figures(pace_m_s: float) -> Figures:
    drive = MASS_KG * pace_m_s / SETTLE_S
    return Figures(drive, REACH_M * math.log(PUSH_N / drive), math.ceil(PUSH_N / drive))


@dataclass(frozen=True)
class Survey:
    """Ten crowds at one setting: how many got out, and their times' mean and scatter (with n − 1), s."""

    out: int
    mean_s: float | None
    scatter_s: float | None


def survey(times: tuple[float | None, ...]) -> Survey:
    done = [t for t in times if t is not None]
    if len(done) < 2:
        return Survey(len(done), None, None)
    mean = sum(done) / len(done)
    return Survey(len(done), mean, math.sqrt(sum((t - mean) ** 2 for t in done) / (len(done) - 1)))


def drill_s(way: str) -> tuple[float, float]:
    """How long the drill's 85 students take at its mean, and the half-width of the interval, s."""
    each, half = DRILLS_S[way]
    return DRILL_PEOPLE * each, DRILL_PEOPLE * half

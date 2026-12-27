"""Three moons in step (the page ``moonresonance``): Io, Europa and Ganymede round Jupiter, and what keeps them together.

While Ganymede goes round once, Europa goes twice and Io four times, nearly. Exactly it is not so: the place where Io overtakes
Europa and the place where Europa overtakes Ganymede both wander backwards, once round in some 487 days. What never changes is
that these two places lie opposite one another.

**The angle** (:func:`sky`). With the mean longitudes ``λ₁, λ₂, λ₃`` (how far a moon is round, evened out over its ellipse) Io and
Europa meet at ``2λ₂ − λ₁``: at a meeting both equal it, and in between it hardly moves, for Io is twice as fast. Europa and
Ganymede meet at ``2λ₃ − λ₂``. The second less the first is Laplace's angle ``φ = λ₁ − 3λ₂ + 2λ₃`` (Wikipedia, "Orbital resonance";
that it is the angle between the meeting places is derived), about 180°.

**The run** (:func:`run`). Nothing of this is put in. The moons feel Jupiter, its flattening (``J₂``) and one another, in one plane:
the Cartesian model of Paita, Celletti and Pucacco (Astronomy & Astrophysics 617, A35, 2018; arXiv:1807.02516), less Callisto, the
tilts and Jupiter's axis. They found that the flattening is needed: without it the angle swings by 70°. The step is a
splitting in the manner of Wisdom and Holman's: half a step along each moon's Kepler ellipse, a kick from everything else, half a
step along the ellipse. With half the step the meeting places' pace changes by a hundredth of a percent.

**The start** (:data:`START`). The half long axes and eccentricities were searched so that the run's mean laps are the measured ones
(NASA's Jovian Satellite Fact Sheet) and the angle rests. So the laps are no finding of the model; that the moons stay in step, the
time of the swing and how much disturbance they bear are.

**The disturbance**. Io stands :attr:`Setup.ahead_deg` further on, its whole ellipse turned with it, or its lap at the start, by
Kepler's third law, is :attr:`Setup.longer_percent` longer. With :attr:`Setup.pull` off the moons no longer feel one another.

**Left out**: Callisto, the sun, the tilts, and the tides, which over millions of years brought the moons together or damped their
swing, and which heat Io.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Pulls in km³/s²: Jupiter alone (the system's 126 712 764.1 less its four great moons'), Io, Europa, Ganymede (JPL).
GM_JUPITER = 126_686_534.4
GM_MOONS = (5959.91547, 3202.71210, 9887.83275)
#: Jupiter's flattening (Paita and others, table 2) and its radius at the equator, km (JPL).
J2 = 0.01478
RADIUS_KM = 71_492.0
DAY_S = 86_400.0

#: Io, Europa, Ganymede at the start: half the long axis, km; the eccentricity; the mean longitude and the direction of the
#: nearest point, degrees. Io overtakes Europa, Io at its nearest point, Europa at its farthest.
START = (
    (422_053.5, 0.00482, 0.0, 0.0),
    (671_290.5, 0.009, 0.0, 180.0),
    (1_070_653.1, 0.00109, 90.0, 0.0),
)
#: The measured laps in days (NASA), by which full turns are counted from one sample to the next.
LAPS_DAYS = (1.769138, 3.551181, 7.154553)

#: The run: twelve years of 365 days, steps of a tenth of a day, a sample every five days.
RUN_DAYS = 4380
STEPS_DAY = 10
SAMPLE_DAYS = 5

#: The bounds of the page's two disturbances, and below how many degrees of swing the moons count as in step.
MOST_AHEAD_DEG = 150.0
MOST_LONGER_PERCENT = 0.3
IN_STEP_DEG = 1.0


@dataclass(frozen=True)
class Setup:
    """Io at the start: how far ahead of its place, degrees, and how much longer its lap, percent; and whether the moons pull at
    one another."""

    ahead_deg: float = 0.0
    longer_percent: float = 0.0
    pull: bool = True

    def __post_init__(self) -> None:
        if not (math.isfinite(self.ahead_deg) and abs(self.ahead_deg) <= MOST_AHEAD_DEG):
            raise ValueError("Io starts at most 150 degrees ahead or behind")
        if not (math.isfinite(self.longer_percent) and abs(self.longer_percent) <= MOST_LONGER_PERCENT):
            raise ValueError("Io's lap is at most 0.3 percent longer or shorter")


@dataclass(frozen=True)
class Track:
    """The mean longitudes every :data:`SAMPLE_DAYS` days, degrees, full turns counted on."""

    pull: bool
    io: tuple[float, ...]
    europa: tuple[float, ...]
    ganymede: tuple[float, ...]


@dataclass(frozen=True)
class Sky:
    """One moment, degrees: the three moons, where Io last met or next meets Europa and Europa Ganymede, the angle from the first
    of these places to the second, and where Ganymede stands while Io and Europa meet."""

    io: float
    europa: float
    ganymede: float
    inner: float
    outer: float
    angle: float
    onlooker: float


@dataclass(frozen=True)
class MoonFigures:
    """The mean laps, days; the least and the greatest angle, degrees; how fast the two meeting places wander, degrees a day; one
    swing to and fro, days, ``None`` if there is none; the day the step was lost, ``None`` if it was not; and ``outcome``:
    ``alone`` without the pull, ``kept``, ``swings`` or ``lost``."""

    io_days: float
    europa_days: float
    ganymede_days: float
    lowest: float
    highest: float
    inner_rate: float
    outer_rate: float
    swing_days: float | None
    lost_day: int | None
    outcome: str


#: Place, km, and velocity, km a day, of one moon as seen from Jupiter.
State = list[float]


def _place(axis: float, e: float, lam_deg: float, near_deg: float, mu: float) -> State:
    """Where a moon with these elements is and how it moves."""
    mean, near = math.radians(lam_deg - near_deg), math.radians(near_deg)
    angle = mean
    for _ in range(20):
        angle -= (angle - e * math.sin(angle) - mean) / (1 - e * math.cos(angle))
    flat, c, s = math.sqrt(1 - e * e), math.cos(angle), math.sin(angle)
    x, y = axis * (c - e), axis * flat * s
    speed = math.sqrt(mu / axis) / (1 - e * c)
    u, v = -speed * s, speed * flat * c
    cn, sn = math.cos(near), math.sin(near)
    return [x * cn - y * sn, x * sn + y * cn, u * cn - v * sn, u * sn + v * cn]


def _drift(moon: State, mu: float, days: float) -> None:
    """The moon ``days`` on along its Kepler ellipse, by Gauss's f and g."""
    x, y, u, v = moon
    r = math.sqrt(x * x + y * y)
    axis = 1 / (2 / r - (u * u + v * v) / mu)
    root = math.sqrt(mu * axis)
    pace = root / (axis * axis)
    ec, es = 1 - r / axis, (x * u + y * v) / root
    turn = pace * days
    c, s = math.cos(turn), math.sin(turn)
    for _ in range(12):
        miss = (turn - ec * s + es * (1 - c) - pace * days) / (1 - ec * c + es * s)
        turn -= miss
        c, s = math.cos(turn), math.sin(turn)
        if abs(miss) < 1e-13:
            break
    there = axis * (1 - ec * c + es * s)
    f, g = 1 - axis / r * (1 - c), days - (turn - s) / pace
    fd, gd = -root * s / (there * r), 1 - axis / there * (1 - c)
    moon[0], moon[1] = f * x + g * u, f * y + g * v
    moon[2], moon[3] = fd * x + gd * u, fd * y + gd * v


def _kick(moons: list[State], jupiter: float, pulls: tuple[float, ...], days: float) -> None:
    """What the ellipses leave out, for ``days``: Jupiter's flattening, the other moons, and that they pull at Jupiter too."""
    cubes = []
    falls_x = falls_y = 0.0
    for (x, y, _, _), pull in zip(moons, pulls, strict=True):
        square = x * x + y * y
        cube = square * math.sqrt(square)
        cubes.append((square, cube))
        falls_x += pull * x / cube
        falls_y += pull * y / cube
    pushes = []
    for i, (x, y, _, _) in enumerate(moons):
        square, cube = cubes[i]
        # Its own share of Jupiter's fall is in the ellipse already.
        own = pulls[i] / cube - 1.5 * J2 * jupiter * RADIUS_KM * RADIUS_KM / (square * cube)
        ax, ay = own * x - falls_x, own * y - falls_y
        for j, (ox, oy, _, _) in enumerate(moons):
            if j != i:
                dx, dy = ox - x, oy - y
                gap = dx * dx + dy * dy
                pull = pulls[j] / (gap * math.sqrt(gap))
                ax += pull * dx
                ay += pull * dy
        pushes.append((ax, ay))
    for moon, (ax, ay) in zip(moons, pushes, strict=True):
        moon[2] += days * ax
        moon[3] += days * ay


def _longitude(moon: State, mu: float) -> float:
    """The mean longitude, degrees, up to full turns."""
    x, y, u, v = moon
    r = math.sqrt(x * x + y * y)
    axis = 1 / (2 / r - (u * u + v * v) / mu)
    spin = x * v - y * u
    near = math.atan2(-u * spin / mu - y / r, v * spin / mu - x / r)
    ec, es = 1 - r / axis, (x * u + y * v) / math.sqrt(mu * axis)
    return math.degrees(near + math.atan2(es, ec) - es)


def run(setup: Setup) -> Track:
    """Twelve years from the start the setup asks for."""
    scale = DAY_S * DAY_S
    jupiter = GM_JUPITER * scale
    weights = [jupiter + gm * scale for gm in GM_MOONS]
    pulls = tuple(gm * scale if setup.pull else 0.0 for gm in GM_MOONS)
    starts = [list(start) for start in START]
    starts[0][0] *= (1 + setup.longer_percent / 100) ** (2 / 3)
    starts[0][2] += setup.ahead_deg
    starts[0][3] += setup.ahead_deg
    moons = [_place(a, e, lam, near, mu) for (a, e, lam, near), mu in zip(starts, weights, strict=True)]
    rows = [[start[2]] for start in starts]
    step = 1 / STEPS_DAY
    for _ in range(RUN_DAYS // SAMPLE_DAYS):
        for k in range(SAMPLE_DAYS * STEPS_DAY):
            for moon, mu in zip(moons, weights, strict=True):
                _drift(moon, mu, step if k else step / 2)
            _kick(moons, jupiter, pulls, step)
        for moon, mu, lap, row in zip(moons, weights, LAPS_DAYS, rows, strict=True):
            _drift(moon, mu, step / 2)
            due = row[-1] + 360 * SAMPLE_DAYS / lap
            off = _longitude(moon, mu) - due
            row.append(due + off - 360 * math.floor((off + 180) / 360))
    return Track(setup.pull, *(tuple(row) for row in rows))


def sky(track: Track, day: float) -> Sky:
    """The moons on a day of the run, between two samples in proportion."""
    if not (math.isfinite(day) and 0 <= day <= RUN_DAYS):
        raise ValueError("the run has the days 0 to 4380")
    k = min(math.floor(day / SAMPLE_DAYS), len(track.io) - 2)
    part = day / SAMPLE_DAYS - k
    io, europa, ganymede = (row[k] + part * (row[k + 1] - row[k]) for row in (track.io, track.europa, track.ganymede))
    inner, outer = 2 * europa - io, 2 * ganymede - europa
    angle = outer - inner
    return Sky(io, europa, ganymede, inner, outer, angle, inner + angle / 2)


def _angles(track: Track) -> list[float]:
    return [a - 3 * b + 2 * c for a, b, c in zip(track.io, track.europa, track.ganymede, strict=True)]


def _swing(offs: list[float]) -> float | None:
    """One swing to and fro, days: twice the mean time between passages through the middle, each counted only once the angle has
    gone half as far as it ever goes, so that the small wobble at every meeting is not taken for a swing."""
    half = max(abs(off) for off in offs) / 2
    side, crossed = 0, 0.0
    passages = []
    for k in range(1, len(offs)):
        before, now = offs[k - 1], offs[k]
        if (before < 0) != (now < 0):
            crossed = SAMPLE_DAYS * (k - 1 + before / (before - now))
        if abs(now) >= half:
            here = 1 if now > 0 else -1
            if side and here != side:
                passages.append(crossed)
            side = here
    if len(passages) < 2:
        return None
    return 2 * (passages[-1] - passages[0]) / (len(passages) - 1)


def figures(track: Track) -> MoonFigures:
    """The page's numbers for a whole run."""
    angles = _angles(track)
    lowest, highest = min(angles), max(angles)
    paces = [(row[-1] - row[0]) / RUN_DAYS for row in (track.io, track.europa, track.ganymede)]
    lost = next((k * SAMPLE_DAYS for k, angle in enumerate(angles) if not 0 < angle < 360), None)
    if not track.pull:
        outcome = "alone"
    elif lost is not None:
        outcome = "lost"
    else:
        outcome = "kept" if max(highest - 180, 180 - lowest) < IN_STEP_DEG else "swings"
    return MoonFigures(
        io_days=360 / paces[0],
        europa_days=360 / paces[1],
        ganymede_days=360 / paces[2],
        lowest=lowest,
        highest=highest,
        inner_rate=2 * paces[1] - paces[0],
        outer_rate=2 * paces[2] - paces[1],
        swing_days=_swing([angle - 180 for angle in angles]) if outcome == "swings" else None,
        lost_day=lost if outcome == "lost" else None,
        outcome=outcome,
    )

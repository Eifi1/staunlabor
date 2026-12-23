"""The shadow of the earth's core (the page ``core``): the waves of one quake run
through a round earth, are bent by its layers, and leave a ring of its surface
where none of them comes up.

**The earth** (:func:`globe_of`). Four of them, each a stack of shells round one
centre. ``inner`` is the IASPEI 1991 model (B. L. N. Kennett and E. R. Engdahl,
1991) as it stands: mantle, liquid outer core, inner core, its two speeds given in
each layer as a polynomial in ``x = r/6371``. The polynomials reproduce every one of
the 138 rows of ObsPy's table of the model (``iasp91.tvel``) to its last printed
digit; the tests hold some twenty of them. ``liquid`` lets the outer core go on to
the centre at the speed it has over the inner one, ``none`` lets the mantle go on at
the speed it has over the core: two made earths, to see what each core does.
``sketch`` is Inge Lehmann's own: 10 km/s in the mantle, 8 km/s in a core of five
ninths of the radius, longitudinal waves only.

**The ray** (:func:`leg`). In a round earth ``p = r·sin i / v`` stays the same along
a ray (Snell's law). Each layer is cut into shells of at most 100 km, in each of
which the speed is taken as a power of the radius, ``v = a·rᵇ`` (Bullen's law). With
``u = r/v`` the angle a ray covers and the time it takes between two radii are then
closed: ``(arccos(p/u₁) − arccos(p/u₂))/(1 − b)`` and ``(√(u₁² − p²) − √(u₂² −
p²))/(1 − b)``. It turns where ``u = p``, or bounces off a layer whose ``u`` is
smaller than its ``p`` already.

**The station** (:func:`arrivals`) takes every ray that comes up there, found
between sampled rays by halving. :func:`shadow` is the widest stretch of the surface
where no ray comes up.

**Left out**: every wave that changes its kind or bounces at a layer it could pass
(PcP, SKS, PP; the weak echo off the inner core nearer than 114°); waves along the
surface; the waves diffracted round the core, which blur the shadow's edge; how
strong a wave is; the quake's depth (it sits at the surface); the earth's flattening
and all that differs from place to place. That a shear wave ends at the liquid core
is put in: its speed there is naught.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass
from functools import lru_cache
from itertools import pairwise

EARTH_KM = 6371.0
CORE_KM = 3482.0
INNER_KM = 1217.1
#: The IASPEI 1991 model, from the surface down: each layer's top and bottom, km from the centre, and
#: the two speeds, km/s, as polynomials in r/6371, the constant first.
LAYERS: tuple[tuple[float, float, tuple[float, ...], tuple[float, ...]], ...] = (
    (6371.0, 6351.0, (5.8,), (3.36,)),
    (6351.0, 6336.0, (6.5,), (3.75,)),
    (6336.0, 6251.0, (8.78541, -0.74953), (6.706231, -2.248585)),
    (6251.0, 6161.0, (25.41389, -17.69722), (5.75020, -1.27420)),
    (6161.0, 5961.0, (30.78765, -23.25415), (15.24213, -11.08552)),
    (5961.0, 5711.0, (29.38896, -21.40656), (17.70732, -13.50652)),
    (5711.0, 5611.0, (25.96984, -16.93412), (20.76890, -16.53147)),
    (5611.0, 3631.0, (25.1486, -41.1538, 51.9932, -26.6083), (12.9303, -21.2590, 27.8988, -14.1080)),
    (3631.0, CORE_KM, (14.49470, -1.47089), (8.16616, -1.58206)),
    (CORE_KM, INNER_KM, (10.03904, 3.75665, -13.67046), (0.0,)),
    (INNER_KM, 0.0, (11.24094, 0.0, -4.09689), (3.56454, 0.0, -3.45241)),
)
#: The thickest shell the speed's power law is laid through, km.
SHELL_KM = 100.0
#: Lehmann's sketch: the speeds in her mantle and core, km/s, and her core's share of the radius.
SKETCH_MANTLE = 10.0
SKETCH_CORE = 8.0
SKETCH_SHARE = 5 / 9
#: Rays sampled between two breaks of the speed.
SAMPLES = 16
HALVINGS = 45
#: The rays drawn, that meet the core and that do not.
CORE_RAYS = 14
MANTLE_RAYS = 16
LEAST_DEG = 1.0
MOST_DEG = 180.0

EARTHS = ("none", "liquid", "inner", "sketch")
WAVES = ("p", "s")


@dataclass(frozen=True)
class Listening:
    """What the visitor sets: which earth, which wave, and how far round the
    earth the station lies from the quake, degrees."""

    earth: str = "liquid"
    wave: str = "p"
    station_deg: float = 120.0

    def __post_init__(self) -> None:
        if self.earth not in EARTHS:
            raise ValueError(f"an earth is one of {', '.join(EARTHS)}")
        if self.wave not in WAVES:
            raise ValueError("a wave is p or s")
        if self.earth == "sketch" and self.wave == "s":
            raise ValueError("Lehmann's sketch gives no speed for shear waves")
        if not (math.isfinite(self.station_deg) and LEAST_DEG <= self.station_deg <= MOST_DEG):
            raise ValueError(f"a station lies {LEAST_DEG:g} to {MOST_DEG:g} degrees away")


@dataclass(frozen=True)
class Shell:
    """From ``top_km`` to ``bottom_km`` the speed is ``a·rᵇ``; naught where a wave cannot go."""

    top_km: float
    bottom_km: float
    a: float
    b: float


@dataclass(frozen=True)
class Globe:
    """An earth for one wave: its shells from the surface down, and the radii of its
    core and inner core, naught where it has none."""

    shells: tuple[Shell, ...]
    core_km: float
    inner_km: float


@dataclass(frozen=True)
class Knee:
    """A point of a ray: how far round the earth, how far from the centre, how long after the quake."""

    angle: float
    r_km: float
    t_s: float


@dataclass(frozen=True)
class Arrival:
    """A ray where it comes up: its parameter, how far round the earth (over 180°: past the
    far side), after how long, the least distance from the centre, and what turned it."""

    p: float
    angle_deg: float
    t_s: float
    least_km: float
    kind: str


@dataclass(frozen=True)
class CoreFigures:
    """What the page shows; the first wave's figures are naught where none comes up,
    the shadow's ends where there is none."""

    waves: int
    first_s: float
    depth_km: float
    surface_km: float
    shadow_from: float
    shadow_to: float


def speed(layer: int, r_km: float, wave: str) -> float:
    """The IASPEI 1991 model's speed at ``r_km`` in its layer, km/s."""
    powers = LAYERS[layer][2 if wave == "p" else 3]
    x = r_km / EARTH_KM
    return sum(c * x**k for k, c in enumerate(powers))


def _shell(top: float, bottom: float, v_top: float, v_bottom: float) -> Shell:
    """The power law through a shell's two speeds; the innermost shell keeps one speed."""
    if bottom <= 0 or v_top <= 0:
        return Shell(top, bottom, v_top, 0.0)
    b = math.log(v_top / v_bottom) / math.log(top / bottom)
    return Shell(top, bottom, v_top / top**b, b)


def _cut(layer: int, wave: str) -> Iterator[Shell]:
    """One layer of the IASPEI 1991 model in shells of equal thickness, at most ``SHELL_KM``."""
    top, bottom = LAYERS[layer][:2]
    count = math.ceil((top - bottom) / SHELL_KM)
    radii = [top + (bottom - top) * k / count for k in range(count + 1)]
    for upper, lower in pairwise(radii):
        yield _shell(upper, lower, speed(layer, upper, wave), speed(layer, lower, wave))


@lru_cache(maxsize=16)
def globe_of(earth: str, wave: str) -> Globe:
    """The shells of one earth for one wave."""
    if earth == "sketch":
        edge = SKETCH_SHARE * EARTH_KM
        shells = (_shell(EARTH_KM, edge, SKETCH_MANTLE, SKETCH_MANTLE), _shell(edge, 0.0, SKETCH_CORE, SKETCH_CORE))
        return Globe(shells, edge, 0.0)
    mantle = [shell for i in range(len(LAYERS) - 2) for shell in _cut(i, wave)]
    if earth == "none":
        base = speed(len(LAYERS) - 3, CORE_KM, wave)
        return Globe((*mantle, _shell(CORE_KM, 0.0, base, base)), 0.0, 0.0)
    outer = _cut(len(LAYERS) - 2, wave)
    if earth == "liquid":
        last = speed(len(LAYERS) - 2, INNER_KM, wave)
        return Globe((*mantle, *outer, _shell(INNER_KM, 0.0, last, last)), CORE_KM, 0.0)
    return Globe((*mantle, *outer, *_cut(len(LAYERS) - 1, wave)), CORE_KM, INNER_KM)


def _slowness(shell: Shell, r_km: float) -> float:
    """``u = r/v``, the largest ray parameter that still gets to ``r_km``."""
    return r_km / (shell.a * r_km**shell.b)


def leg(globe: Globe, p: float) -> tuple[list[Knee], bool]:
    """A ray's way down, from the surface to where it turns, bounces or, at a shell its
    wave cannot enter, ends; and whether it comes up again (its way up is the same)."""
    angle = t = 0.0
    knees = [Knee(0.0, EARTH_KM, 0.0)]
    for shell in globe.shells:
        if shell.a <= 0:
            return knees, False
        above = _slowness(shell, shell.top_km)
        if above <= p:
            return knees, True
        k = 1 - shell.b
        turn, rise = math.acos(p / above) / k, math.sqrt(above * above - p * p) / k
        below = _slowness(shell, shell.bottom_km) if shell.bottom_km > 0 else 0.0
        if below <= p:
            deepest = 0.0 if p <= 0 else (p * shell.a) ** (1 / k)
            knees.append(Knee(angle + turn, deepest, t + rise))
            return knees, True
        angle += turn - math.acos(p / below) / k
        t += rise - math.sqrt(below * below - p * p) / k
        knees.append(Knee(angle, shell.bottom_km, t))
    return knees, True


def ray(globe: Globe, p: float) -> tuple[Knee, ...]:
    """A whole ray, down and up again, or down to where it ends."""
    down, rises = leg(globe, p)
    if not rises:
        return tuple(down)
    last = down[-1]
    up = [Knee(2 * last.angle - k.angle, k.r_km, 2 * last.t_s - k.t_s) for k in reversed(down[:-1])]
    return (*down, *up)


def _kind(globe: Globe, least_km: float) -> str:
    if least_km >= globe.core_km:
        return "mantle"
    if globe.inner_km <= 0 or least_km > globe.inner_km:
        return "core"
    return "bounce" if least_km == globe.inner_km else "inner"


def land(globe: Globe, p: float) -> Arrival | None:
    """Where the ray comes up and when, or nothing if it ends below."""
    down, rises = leg(globe, p)
    if not rises:
        return None
    last = down[-1]
    kind = _kind(globe, last.r_km)
    return Arrival(p=p, angle_deg=math.degrees(2 * last.angle), t_s=2 * last.t_s, least_km=last.r_km, kind=kind)


def _breaks(globe: Globe) -> list[float]:
    """The ray parameters at which a ray meets a jump of the speed at its deepest."""
    found = {0.0, _slowness(globe.shells[0], globe.shells[0].top_km)}
    for upper, lower in pairwise(globe.shells):
        if upper.a <= 0:
            break
        above = _slowness(upper, upper.bottom_km)
        below = _slowness(lower, lower.top_km) if lower.a > 0 else 0.0
        if abs(above - below) > 1e-6 * above:
            found |= {above, below}
    return sorted(found)


@lru_cache(maxsize=16)
def branches(globe: Globe) -> tuple[tuple[Arrival, ...], ...]:
    """The rays that come up, sampled from the steepest on, in runs of one kind each.
    Close to a break the samples stand closest, as the angle turns fastest there."""
    runs: list[list[Arrival]] = []
    for lo, hi in pairwise(_breaks(globe)):
        for k in range(SAMPLES + 1):
            share = (1 - math.cos(math.pi * k / SAMPLES)) / 2
            # A hair inside the interval: at the break itself a ray belongs to both sides.
            p = lo + (hi - lo) * min(max(share, 1e-9 if lo > 0 else 0.0), 1 - 1e-9)
            up = land(globe, p)
            if up is None:
                continue
            if not runs or runs[-1][-1].kind != up.kind:
                runs.append([])
            runs[-1].append(up)
    return tuple(tuple(run) for run in runs)


def _between(globe: Globe, a: Arrival, b: Arrival, target: float) -> Arrival:
    """The ray between two sampled ones that comes up at ``target``, by halving."""
    lo, hi, rising = a.p, b.p, b.angle_deg > a.angle_deg
    found = a
    for _ in range(HALVINGS):
        middle = land(globe, (lo + hi) / 2)
        if middle is None:
            break
        found = middle
        if (found.angle_deg < target) == rising:
            lo = found.p
        else:
            hi = found.p
    return found


def arrivals(globe: Globe, station_deg: float) -> tuple[Arrival, ...]:
    """Every ray that comes up at the station, the first to arrive first. Rays that go
    round past the far side come up at the station's mirror image, 360° less."""
    found: list[Arrival] = []
    for target in {station_deg, 360 - station_deg}:
        for run in branches(globe):
            for a, b in pairwise(run):
                if min(a.angle_deg, b.angle_deg) <= target < max(a.angle_deg, b.angle_deg):
                    found.append(_between(globe, a, b, target))
                elif a.angle_deg == target:
                    found.append(a)
    return tuple(sorted(found, key=lambda up: up.t_s))


def _nearest(globe: Globe, run: tuple[Arrival, ...]) -> float:
    """The nearest a run of rays comes up to the quake: the least of its samples, or the
    turn between two of them, found by thirds."""
    k = min(range(len(run)), key=lambda i: run[i].angle_deg)
    if k in (0, len(run) - 1):
        return run[k].angle_deg
    lo, hi = run[k - 1].p, run[k + 1].p
    least = run[k].angle_deg
    for _ in range(HALVINGS):
        a, b = land(globe, lo + (hi - lo) / 3), land(globe, hi - (hi - lo) / 3)
        if a is None or b is None:
            break
        least = min(least, a.angle_deg, b.angle_deg)
        if a.angle_deg < b.angle_deg:
            hi = b.p
        else:
            lo = a.p
    return least


def shadow(globe: Globe) -> tuple[float, float] | None:
    """The stretch of the surface, in degrees from the quake, where no ray comes up."""
    reached = 0.0
    for nearest, farthest in sorted((_nearest(globe, r), max(up.angle_deg for up in r)) for r in branches(globe)):
        if nearest > reached + 1:
            return reached, min(nearest, 180.0)
        reached = max(reached, farthest)
    return (reached, 180.0) if reached < 179 else None


def fan(globe: Globe) -> tuple[float, ...]:
    """The ray parameters of the rays drawn, evenly spaced on either side of the one that
    grazes the core; the same for an earth without one, so that the two compare."""
    grazing = next(_slowness(s, s.bottom_km) for s in globe.shells if s.bottom_km <= (globe.core_km or CORE_KM))
    under_crust = next(
        (_slowness(s, s.top_km) for s in globe.shells if s.top_km == LAYERS[2][0]),
        _slowness(globe.shells[0], EARTH_KM),
    )
    steep = [grazing * (k + 0.5) / CORE_RAYS for k in range(CORE_RAYS)]
    flat = [grazing + (under_crust - grazing) * (k + 0.5) / MANTLE_RAYS for k in range(MANTLE_RAYS)]
    return (*steep, *flat)


def figures(listening: Listening) -> CoreFigures:
    globe = globe_of(listening.earth, listening.wave)
    found = arrivals(globe, listening.station_deg)
    dark = shadow(globe)
    return CoreFigures(
        waves=len(found),
        first_s=found[0].t_s if found else 0.0,
        depth_km=EARTH_KM - found[0].least_km if found else 0.0,
        surface_km=EARTH_KM * math.radians(listening.station_deg),
        shadow_from=dark[0] if dark else 0.0,
        shadow_to=dark[1] if dark else 0.0,
    )

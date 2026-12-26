"""The discus against the wind: one throw, the wind on it from ahead or from behind, and how far it goes.

A discus is a thin wing as well as a weight. The air carries it the harder the faster it streams past, and against the wind it
streams faster. It brakes harder too; but a disc held flat to the stream is carried several times as hard as it is braked. So a
throw into the wind goes farther, if it is thrown flat enough: C. Frohlich ("Aerodynamic effects on discus flight", Am. J. Phys.
49, 1125, 1981, https://doi.org/10.1119/1.12560) reckons 8.2 m between a wind of 10 m/s from ahead and one from behind.

**The forces** (:func:`coefficients`). With ``u`` the disc's velocity through the air, ``D = ½ρu²A·C_D(α)`` against ``u`` and
``L = ½ρu²A·C_L(α)`` across it; ``α`` is the angle between the disc's plane and ``u``. The coefficients are read off figures 5 and
6 of K. Seo, K. Shimoyama, K. Ohta and Y. Ohgi (JSME Symposium on Sports and Human Dynamics 2011, paper C22,
https://www.jstage.jst.go.jp/article/jsmeshd/2011/0/2011_542/_article/-char/en): a competition discus in a wind tunnel at 30 m/s,
0° to 90° in steps of 5°, the open circles at three turns a second; read to about 0.01. Straight lines join them. A disc is alike
above and below, so ``C_L(−α) = −C_L(α)`` and everything repeats after 180°. **Theirs is the women's discus, 1 kg**; here it
stands for the men's too. F. Hildebrand (ISBS 2001) draws the men's lift somewhat higher.

**The flight** (:func:`flight`). In the upright plane of the throw, the disc's tilt held as the hand left it: what a very fast spin
would do. The wind is level, steady and the same at every height. Runge and Kutta's step, 0.02 s, the landing on a straight line
within the last. The disc is the men's, 2 kg and 22.1 cm (F. Hildebrand, A. Schüler
and J. Waldmann, ISBS 2009, table 1).

**The best throw** (:func:`best_throw`). In whole degrees of direction and tilt, by walking uphill in steps of 8, 4, 2 and 1
degrees; compared with a search of every pair at 84 settings, it found the same throw each time.

**What it leaves out**: the disc's slow roll to the side. The air pushes ahead of the middle, and a spinning disc yields to that
sideways, the slower the faster it spins. It is not small: M. Hubbard and K. B. Cheng (2007, as A. V. Maheras quotes them, 2016)
let the best throw leave the hand tilted 54° to the side and land at 15°, and F. Hildebrand (ISBS 2001) saw discuses land nearly
upright. The coefficients of the moment in the paper's figure 7 are not used: with them a held throw in still air would roll by
some 87°, twice Hubbard and Cheng's. Left out too are the wind's growth with height and wind from the side; Hildebrand's
three-dimensional model finds wind from ahead and the right best of all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The men's discus: mass and diameter (Hildebrand et al. 2009, table 1).
MASS_KG = 2.0
DIAMETER_M = 0.221
#: Air at some 20 °C near sea level, and gravity.
AIR_KG_M3 = 1.2
G_M_S2 = 9.81
#: How high the hand lets go: the highest release Seo et al. allow (their table 1).
HAND_M = 1.6

#: Seo et al. 2011, figures 5 and 6, three turns a second: every 5° from 0° to 90°. The lift is set to naught at both ends, for
#: the disc is alike above and below.
ANGLE_STEP_DEG = 5.0
DRAG = (0.05, 0.05, 0.07, 0.12, 0.22, 0.35, 0.45, 0.48, 0.56, 0.67, 0.74, 0.8, 0.88, 0.91, 0.9, 0.89, 0.88, 0.9, 0.92)
LIFT = (0.0, 0.12, 0.27, 0.43, 0.61, 0.79, 0.65, 0.56, 0.53, 0.52, 0.48, 0.44, 0.36, 0.29, 0.23, 0.15, 0.1, 0.07, 0.0)

#: What the page lets one set: the wind (plus from ahead, minus from behind), the speed, the direction and the disc's tilt.
WIND_M_S = (-10.0, 10.0)
SPEED_M_S = (18.0, 28.0)
RELEASE_DEG = (15.0, 60.0)
TILT_DEG = (0.0, 60.0)

STEP_S = 0.02
#: Where the search for the best throw begins, and its strides.
SEARCH_FROM = (38.0, 26.0)
STRIDES_DEG = (8.0, 4.0, 2.0, 1.0)
NEIGHBOURS = ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1))


@dataclass(frozen=True)
class Throw:
    """A throw: the wind, minus from behind; how fast, how steeply up, and how far the disc's front stands above the level."""

    wind_m_s: float = 5.0
    speed_m_s: float = 25.0
    release_deg: float = 35.0
    tilt_deg: float = 25.0


@dataclass(frozen=True)
class Moment:
    """The disc at a time: place, speed over the ground, and the air on it, lift and drag as shares of its weight."""

    t_s: float
    x_m: float
    y_m: float
    vx_m_s: float
    vy_m_s: float
    attack_deg: float
    lift: float
    drag: float


@dataclass(frozen=True)
class Flight:
    moments: tuple[Moment, ...]
    range_m: float
    time_s: float
    top_m: float


@dataclass(frozen=True)
class Best:
    """The farthest throw at a speed in a wind, in whole degrees."""

    release_deg: float
    tilt_deg: float
    range_m: float


@dataclass(frozen=True)
class Figures:
    range_m: float
    still_m: float
    gain_m: float
    turned_m: float
    vacuum_m: float
    time_s: float
    top_m: float
    airspeed_m_s: float
    attack_deg: float
    most_lift: float


def _within(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(f"{says} {bounds[0]:g} to {bounds[1]:g}")


def _check(thrown: Throw) -> None:
    _within(thrown.wind_m_s, WIND_M_S, "the wind in m/s is")
    _within(thrown.speed_m_s, SPEED_M_S, "the speed in m/s is")
    _within(thrown.release_deg, RELEASE_DEG, "the direction in degrees is")
    _within(thrown.tilt_deg, TILT_DEG, "the tilt in degrees is")


def coefficients(attack_deg: float) -> tuple[float, float]:
    """Lift and drag coefficient at an angle between disc and stream, any angle: they repeat after 180°."""
    angle = attack_deg - 180 * math.floor((attack_deg + 90) / 180)
    sign = -1.0 if angle < 0 else 1.0
    place = abs(angle) / ANGLE_STEP_DEG
    i = min(int(place), len(LIFT) - 2)
    part = place - i
    lift, drag = (table[i] + part * (table[i + 1] - table[i]) for table in (LIFT, DRAG))
    return sign * lift, drag


def _air(thrown: Throw, vx: float, vy: float) -> tuple[float, float, float]:
    """The air on the disc: the angle, and lift and drag as accelerations."""
    ux = vx + thrown.wind_m_s
    attack = thrown.tilt_deg - math.degrees(math.atan2(vy, ux))
    lift, drag = coefficients(attack)
    push = AIR_KG_M3 * math.pi * DIAMETER_M**2 / 8 / MASS_KG * (ux * ux + vy * vy)
    return attack, push * lift, push * drag


def _pull(thrown: Throw, vx: float, vy: float) -> tuple[float, float]:
    _, lift, drag = _air(thrown, vx, vy)
    ux = vx + thrown.wind_m_s
    u = math.hypot(ux, vy) or 1.0
    return -(drag * ux + lift * vy) / u, -G_M_S2 - (drag * vy - lift * ux) / u


def flight(thrown: Throw) -> Flight:
    """The whole way, a moment every 0.02 s and the landing."""
    _check(thrown)
    x, y, t = 0.0, HAND_M, 0.0
    vx = thrown.speed_m_s * math.cos(math.radians(thrown.release_deg))
    vy = thrown.speed_m_s * math.sin(math.radians(thrown.release_deg))
    h = STEP_S

    def moment() -> Moment:
        attack, lift, drag = _air(thrown, vx, vy)
        return Moment(t, x, y, vx, vy, attack, lift / G_M_S2, drag / G_M_S2)

    moments = [moment()]
    while True:
        ax, ay = _pull(thrown, vx, vy)
        bx, by = _pull(thrown, vx + h / 2 * ax, vy + h / 2 * ay)
        cx, cy = _pull(thrown, vx + h / 2 * bx, vy + h / 2 * by)
        dx, dy = _pull(thrown, vx + h * cx, vy + h * cy)
        x1 = x + h * vx + h * h / 6 * (ax + bx + cx)
        y1 = y + h * vy + h * h / 6 * (ay + by + cy)
        share = 1.0 if y1 > 0 else y / (y - y1)
        x, y, t = x + share * (x1 - x), y + share * (y1 - y) if y1 > 0 else 0.0, t + share * h
        vx += share * h / 6 * (ax + 2 * bx + 2 * cx + dx)
        vy += share * h / 6 * (ay + 2 * by + 2 * cy + dy)
        moments.append(moment())
        if y1 <= 0:
            return Flight(tuple(moments), x, t, max(m.y_m for m in moments))


def vacuum_range(thrown: Throw) -> float:
    """The same throw without any air: the parabola from the hand to the ground."""
    _check(thrown)
    up = thrown.speed_m_s * math.sin(math.radians(thrown.release_deg))
    along = thrown.speed_m_s * math.cos(math.radians(thrown.release_deg))
    return along * (up + math.sqrt(up * up + 2 * G_M_S2 * HAND_M)) / G_M_S2


def best_throw(speed_m_s: float, wind_m_s: float) -> Best:
    """The direction and tilt that carry farthest, uphill from a usual throw in ever smaller strides."""

    def far(release: float, tilt: float) -> float:
        return flight(Throw(wind_m_s, speed_m_s, release, tilt)).range_m

    release, tilt = SEARCH_FROM
    best = far(release, tilt)
    for stride in STRIDES_DEG:
        climbing = True
        while climbing:
            climbing = False
            for i, j in NEIGHBOURS:
                r, s = release + i * stride, tilt + j * stride
                if not (RELEASE_DEG[0] <= r <= RELEASE_DEG[1] and TILT_DEG[0] <= s <= TILT_DEG[1]):
                    continue
                reached = far(r, s)
                if reached > best:
                    release, tilt, best, climbing = r, s, reached, True
                    break
    return Best(release, tilt, best)


def winds() -> tuple[float, ...]:
    """The winds of the page's chart: every metre a second."""
    return tuple(float(w) for w in range(int(WIND_M_S[0]), int(WIND_M_S[1]) + 1))


def best_by_wind(speed_m_s: float) -> tuple[Best, ...]:
    """The best throw in each of the chart's winds."""
    return tuple(best_throw(speed_m_s, wind) for wind in winds())


def range_by_wind(thrown: Throw) -> tuple[float, ...]:
    """The reader's own throw, unchanged, in each of the chart's winds."""
    return tuple(flight(Throw(w, thrown.speed_m_s, thrown.release_deg, thrown.tilt_deg)).range_m for w in winds())


def figures(thrown: Throw) -> Figures:
    """The page's numbers for a throw: in its wind, in still air, in the same wind turned round, and without air."""

    def in_wind(wind: float) -> float:
        return flight(Throw(wind, thrown.speed_m_s, thrown.release_deg, thrown.tilt_deg)).range_m

    flown = flight(thrown)
    first = flown.moments[0]
    still = in_wind(0.0)
    return Figures(
        range_m=flown.range_m,
        still_m=still,
        gain_m=flown.range_m - still,
        turned_m=in_wind(-thrown.wind_m_s),
        vacuum_m=vacuum_range(thrown),
        time_s=flown.time_s,
        top_m=flown.top_m,
        airspeed_m_s=math.hypot(first.vx_m_s + thrown.wind_m_s, first.vy_m_s),
        attack_deg=first.attack_deg,
        most_lift=max(m.lift for m in flown.moments),
    )

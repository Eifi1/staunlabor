"""Which way do the stripes go? (the page ``barberpole``): striped paper slides behind a window, and what of its motion shows.

A barber's pole turns about its upright axis, and its stripes seem to climb. Here the pole's front is a flat sheet of
straight stripes behind a window cut into a screen.

**Across the stripes** (:func:`figures`). A push along the stripes changes nothing in the picture, so of the sheet's velocity
``V`` only the part along the stripes' normal ``n`` shows, ``s = V·n`` ("only motion orthogonal to its bars is visible, as
motion parallel to the bars causes no change in the stimulus", E. H. Adelson and J. A. Movshon, *Nature* 300, 523, 1982).
Every velocity with that part looks the same: a straight line in the plane of velocities. The page keeps ``s`` and gives the
sheet one of three velocities on that line, to the side, upwards or straight across.

**The ends** (:func:`ends`). Where a stripe meets the window's edge it has an end, and an end can only run along the edge:
upwards at ``s/cos θ`` on an upright one, sideways at ``s/sin θ`` on a level one, ``θ`` being the stripes' slope. That the
eye goes by the ends is Wallach's account (1935); C. C. Pack, A. J. Gartland and R. T. Born (*J. Neurosci.* 24, 3268, 2004)
average them: ``arctan((A − 1)/(A + 1))`` off the normal for stripes at 45° in a window ``A`` times as long as wide.

**For any slope and window** (derived). A length ``h`` of upright edge is met by ``h·cos θ/λ`` stripes, a length ``w`` of
level edge by ``w·sin θ/λ``. Number times speed is ``h·s/λ`` and ``w·s/λ``: the slope drops out, and the ends' mean
velocity points along the window's diagonal, from the corner where the stripes come in to the one where they leave. A round
window has these two points at the ends of the diameter along ``n``. In both, the mean velocity is ``s·D/(D·n)`` with ``D``
from the one point to the other, and it lies on the line of velocities above.

**Two sets of stripes** (:func:`figures`, ``shared``). A second set, sloping the other way, shows a second part ``V·m``. Only one
velocity has both parts, where the two lines cross ("Their intersection is the only shared motion", Adelson and Movshon).

**What it leaves out**: the eye and the brain. The ends' mean is no law of what is seen: people differ, and so does one person
from one moment to the next; the stripes' slope matters to them (Fisher and Zanker 2001), though it drops out here; edges that look like a frame in front, or notched ones, weaken the effect. Also the
pole's roundness: its stripes run closer together towards its sides, though its ends climb there exactly as fast.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Which way the sheet moves: to the right (as a pole turns), upwards, or straight across its stripes.
WAYS = ("side", "up", "across")
WINDOWS = ("slit", "round")
#: What is printed on the sheet: stripes alone, dots as well, or a second set of stripes sloping the other way.
PATTERNS = ("stripes", "dots", "crossed")
SLOPE_DEG = (20.0, 70.0)
#: At most 4 cm/s over 1.5 cm: under three stripes a second pass any point.
PERIOD_CM = (1.5, 5.0)
ACROSS_CM_S = (0.5, 4.0)
SIDE_CM = (2.0, 20.0)


@dataclass(frozen=True)
class Setup:
    #: θ: how steeply the stripes fall to the right, degrees against the level.
    slope_deg: float = 45.0
    #: λ: from stripe to stripe, straight across them, cm.
    period_cm: float = 3.0
    #: s: how fast the stripes move straight across themselves, cm/s.
    across_cm_s: float = 2.0
    #: The window, cm; a round one is ``width_cm`` across.
    width_cm: float = 6.0
    height_cm: float = 18.0
    window: str = "slit"
    way: str = "side"
    pattern: str = "stripes"

    def __post_init__(self) -> None:
        _between(self.slope_deg, SLOPE_DEG, "the stripes slope by 20 to 70 degrees")
        _between(self.period_cm, PERIOD_CM, "the stripes stand 1.5 to 5 cm apart")
        _between(self.across_cm_s, ACROSS_CM_S, "the stripes move 0.5 to 4 cm/s across themselves")
        _between(self.width_cm, SIDE_CM, "the window is 2 to 20 cm wide")
        _between(self.height_cm, SIDE_CM, "the window is 2 to 20 cm high")
        _one_of(self.window, WINDOWS, "a window")
        _one_of(self.way, WAYS, "a way")
        _one_of(self.pattern, PATTERNS, "a pattern")


@dataclass(frozen=True)
class Motion:
    """A velocity: how fast, and which way, degrees above the right."""

    cm_s: float
    deg: float


@dataclass(frozen=True)
class BarberpoleFigures:
    #: What shows of the stripes themselves; the sheet's true motion; the ends' mean.
    across: Motion
    sheet: Motion
    ends: Motion
    #: The one motion both sets of stripes allow.
    shared: Motion
    #: An end's speed up an upright edge and along a level one.
    climb_cm_s: float
    slide_cm_s: float
    #: How many ends there are on average: on the upright edges, on the level ones, in all.
    upright: float
    level: float
    number: float


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def _one_of(value: str, choices: tuple[str, ...], what: str) -> None:
    if value not in choices:
        raise ValueError(f"{what} is one of {', '.join(choices)}")


def _normal(setup: Setup, second: bool) -> tuple[float, float]:
    """The unit vector across the stripes, to the right and up; the second set's to the right and down."""
    slope = math.radians(setup.slope_deg)
    return math.sin(slope), -math.cos(slope) if second else math.cos(slope)


def _motion(x: float, y: float) -> Motion:
    return Motion(cm_s=math.hypot(x, y), deg=math.degrees(math.atan2(y, x)))


def _velocity(setup: Setup) -> tuple[float, float]:
    """The sheet's velocity: whichever way it goes, the same ``s`` across its stripes."""
    nx, ny = _normal(setup, False)
    if setup.way == "side":
        return setup.across_cm_s / nx, 0.0
    if setup.way == "up":
        return 0.0, setup.across_cm_s / ny
    return setup.across_cm_s * nx, setup.across_cm_s * ny


def figures(setup: Setup) -> BarberpoleFigures:
    """The page's numbers."""
    s, wavelength = setup.across_cm_s, setup.period_cm
    nx, ny = _normal(setup, False)
    vx, vy = _velocity(setup)
    if setup.window == "slit":
        way_x, way_y = setup.width_cm, setup.height_cm
        upright, level = 2 * way_y * ny / wavelength, 2 * way_x * nx / wavelength
    else:
        way_x, way_y = setup.width_cm * nx, setup.width_cm * ny
        upright = level = 0.0
    through = way_x * nx + way_y * ny
    # The two sets' lines, x·nx + y·ny = s and x·nx − y·ny = r, cross where the sum and the difference say.
    r = vx * nx - vy * ny
    return BarberpoleFigures(
        across=_motion(s * nx, s * ny),
        sheet=_motion(vx, vy),
        ends=_motion(s * way_x / through, s * way_y / through),
        shared=_motion((s + r) / (2 * nx), (s - r) / (2 * ny)),
        climb_cm_s=s / ny,
        slide_cm_s=s / nx,
        upright=upright,
        level=level,
        number=2 * through / wavelength,
    )


def lines(setup: Setup, x_cm: float, y_cm: float, second: bool = False) -> list[float]:
    """The stripes' middle lines behind the window once the sheet has moved by ``(x, y)``: how far each lies from the
    window's middle, across the stripes, cm."""
    if not (math.isfinite(x_cm) and math.isfinite(y_cm)):
        raise ValueError("the sheet has moved by a finite way")
    nx, ny = _normal(setup, second)
    reach = setup.width_cm / 2 if setup.window == "round" else math.hypot(setup.width_cm, setup.height_cm) / 2
    # Half a stripe more: its middle may be out of sight while its rim is not.
    reach += setup.period_cm / 4
    first = (x_cm * nx + y_cm * ny) % setup.period_cm
    least = math.ceil((-reach - first) / setup.period_cm)
    most = math.floor((reach - first) / setup.period_cm)
    return [first + k * setup.period_cm for k in range(least, most + 1)]


def ends(setup: Setup, x_cm: float, y_cm: float) -> list[tuple[float, float]]:
    """Where the middle lines of the first set meet the window's edge, cm from its middle, to the right and up."""
    nx, ny = _normal(setup, False)
    found = []
    for off in lines(setup, x_cm, y_cm):
        if setup.window == "round":
            half2 = (setup.width_cm / 2) ** 2 - off**2
            if half2 > 0:
                half = math.sqrt(half2)
                found += [(off * nx + k * half * ny, off * ny - k * half * nx) for k in (-1, 1)]
            continue
        w, h = setup.width_cm / 2, setup.height_cm / 2
        found += [(x, (off - x * nx) / ny) for x in (-w, w) if abs((off - x * nx) / ny) < h]
        found += [((off - y * ny) / nx, y) for y in (-h, h) if abs((off - y * ny) / nx) < w]
    return found

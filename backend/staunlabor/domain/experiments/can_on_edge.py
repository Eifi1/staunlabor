"""The can on its edge (the page ``canedge``): why a drinks can stands slanting on the step round its bottom with some water
in it, and falls onto its side when empty or full.

**The step.** Seen from the side, a can's bottom ends in a narrow rounded ring, the nose, on which it stands upright; further
out and higher the wall comes round in a wider curve, the shoulder; between the two the metal draws back. Tilted, the can
rests on nose and shoulder at once: "the outside corners of the step touch the surface beneath, providing an effective contact
about 1 cm wide" (S. Shakerin, "Physics Trick – Balanced can", Phys. Teach. 51, 566, 2013). The line that touches both rounded
corners from below gives the tilt, ``β = arctan(Δz/Δr) − arcsin((R − ϱ)/√(Δr² + Δz²))``, and their distance apart. No source
read gives the tilt; it follows from the corners' places and radii in Table 1 of US patent 7,472,800 (Rexam, a 12-oz. can).

**The centre of mass.** The can stands as long as the common centre of can and water is above the stretch between the two
feet (Wikipedia, "Center of mass"; Shakerin). Beyond the shoulder it falls onto its side. The water's surface stays level: at
a given height of the surface each slice of the can across its axis is a disc cut by a straight line, whose area and centre
are closed formulas; 400 slices are added up, and the height is found by halving.

**The can's shape.** Nose, chime, 30° profile and shoulder as in the patent's Table 1, the dome that bulges in from below as a
flat ball's cap with an upright wall; the side straight; the neck a straight cone, 0.720 in long down to 2.063 in inside
(American Canning's sheet for 211 cans). Heights: 115.2 mm for 330 ml and 168 mm for 500 ml (Crown's product pages), 4.812 in
for 355 ml (American Canning). The same bottom for all three is assumed. The wall's thickness, a tenth of a millimetre, is
left out.

**Assumed.** 14 g for the empty can (Wikipedia, "Drink can", for the U.S. size) and its own centre at half its height; a
gram per millilitre.

**What it leaves out.** Every movement: the water's sloshing, the push with which the can is let go, how it falls; dents, a
table that gives; opening and tab, which put the centre a little to one side; that an open can which has fallen over
spills. In the model the can may roll round on its edge and is as steady in every direction.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache

#: The sources are in inches.
INCH_MM = 25.4
#: Table 1 of US 7,472,800: half the punch diameter, half the stand diameter, the outer nose radius, the punch (shoulder)
#: radius, the profile's height, the dome's depth and central radius, inches; the outer chime and profile angles.
SIDE_IN = 1.300
STAND_IN = 0.932
NOSE_IN = 0.050
SHOULDER_IN = 0.200
PROFILE_IN = 0.378
DOME_IN = 0.433
DOME_RADIUS_IN = 1.905
CHIME_DEG = 25.0
PROFILE_DEG = 30.0
#: American Canning's 211 can: the neck's length and half its inside diameter, inches.
NECK_IN = 0.720
NECK_RADIUS_IN = 1.0315

#: The three cans: what is printed on them, ml, and their height, mm.
CANS = {"330": (330.0, 115.2), "355": (355.0, 122.2248), "500": (500.0, 168.0)}
#: Slices of the can along its axis, and halvings of an interval.
SLICES = 400
HALVINGS = 48
#: The most a can may weigh here, g.
SHELL_G = (10.0, 60.0)

_SIDE = SIDE_IN * INCH_MM
_STAND = STAND_IN * INCH_MM
_NOSE = NOSE_IN * INCH_MM
_SHOULDER = SHOULDER_IN * INCH_MM
_PROFILE = PROFILE_IN * INCH_MM
_DOME = DOME_IN * INCH_MM
_BALL = DOME_RADIUS_IN * INCH_MM
_NECK = NECK_IN * INCH_MM
_MOUTH = NECK_RADIUS_IN * INCH_MM
_CHIME = math.radians(CHIME_DEG)
_SLOPE = math.radians(PROFILE_DEG)
#: How far the shoulder's middle is outside and above the nose's, mm.
_OUT = _SIDE - _SHOULDER - _STAND
_UP = _PROFILE - _NOSE
#: The tilt at which nose and shoulder both touch the table, and how far apart they do.
_TILT = math.atan2(_UP, _OUT) - math.asin((_SHOULDER - _NOSE) / math.hypot(_OUT, _UP))
_APART = math.sqrt(_OUT**2 + _UP**2 - (_SHOULDER - _NOSE) ** 2)
#: Where nose and shoulder pass into the straight pieces between them (radius, height), and where these meet.
_LEAVES = (_STAND + _NOSE * math.cos(_CHIME), _NOSE - _NOSE * math.sin(_CHIME))
_ARRIVES = (_SIDE - _SHOULDER + _SHOULDER * math.sin(_SLOPE), _PROFILE - _SHOULDER * math.cos(_SLOPE))
_MEET = (_LEAVES[0] - _LEAVES[1] * math.tan(_CHIME) - _ARRIVES[0] + _ARRIVES[1] / math.tan(_SLOPE)) / (
    1 / math.tan(_SLOPE) - math.tan(_CHIME)
)


@dataclass(frozen=True)
class Setup:
    """The can (what is printed on it, ml), the water in it, ml, and what the can weighs empty, g."""

    can: str = "330"
    water_ml: float = 330.0
    shell_g: float = 14.0

    def __post_init__(self) -> None:
        if self.can not in CANS:
            raise ValueError("the can is one of 330, 355 or 500")
        if not 0 <= self.water_ml <= CANS[self.can][0]:
            raise ValueError("the water is from none to what is printed on the can")
        if not SHELL_G[0] <= self.shell_g <= SHELL_G[1]:
            raise ValueError("the empty can weighs from 10 to 60 g")


@dataclass(frozen=True)
class Pose:
    """The water's level and the common centre in a can at rest at some tilt, mm: the level over the middle of the can's
    foot, upwards; the centre from the can's axis towards the low side, and up the axis from its foot."""

    level_mm: float
    aside_mm: float
    along_mm: float


@dataclass(frozen=True)
class EdgeFigures:
    """The tilt on the edge; how far apart the two feet are, mm; the common centre along the table from the inner foot, mm;
    whether the can stands; the least and the most water it stands with, ml, and their distance as a share of what is printed
    on the can (``None``, ``None`` and naught where it never stands); the can filled to the brim, ml."""

    lean_deg: float
    contact_mm: float
    centre_mm: float
    stands: bool
    lowest_ml: float | None
    highest_ml: float | None
    share: float
    brim_ml: float


def _outer(z: float, height: float) -> float:
    """The can's radius ``z`` above its foot, mm."""
    if z < _LEAVES[1]:
        return _STAND + math.sqrt(_NOSE**2 - (z - _NOSE) ** 2)
    if z < _MEET:
        return _LEAVES[0] + (z - _LEAVES[1]) * math.tan(_CHIME)
    if z < _ARRIVES[1]:
        return _ARRIVES[0] - (_ARRIVES[1] - z) / math.tan(_SLOPE)
    if z < _PROFILE:
        return _SIDE - _SHOULDER + math.sqrt(_SHOULDER**2 - (z - _PROFILE) ** 2)
    if z < height - _NECK:
        return _SIDE
    return _SIDE - (_SIDE - _MOUTH) * (z - height + _NECK) / _NECK


def _inner(z: float) -> float:
    """The radius of the dome that bulges in from below, ``z`` above the can's foot, mm; naught above it."""
    if z >= _DOME:
        return 0.0
    if z < _NOSE:
        return _STAND - math.sqrt(_NOSE**2 - (z - _NOSE) ** 2)
    return min(_STAND - _NOSE, math.sqrt(_BALL**2 - (z - _DOME + _BALL) ** 2))


def _cut(radius: float, off: float) -> tuple[float, float]:
    """The part of a disc more than ``off`` to one side of its middle: its area and its area times its centre."""
    if off >= radius:
        return 0.0, 0.0
    if off <= -radius:
        return math.pi * radius**2, 0.0
    half = math.sqrt(radius**2 - off**2)
    return radius**2 * math.acos(off / radius) - off * half, 2 / 3 * half**3


def _water(height: float, lean: float, level: float) -> tuple[float, float, float]:
    """The water below ``level`` in the can tilted by ``lean``: its volume, ml, and that times its centre aside and along, mm."""
    step = height / SLICES
    volume = aside = along = 0.0
    for i in range(SLICES):
        z = (i + 0.5) * step
        off = (z * math.cos(lean) - level) / math.sin(lean)
        whole, moment = _cut(_outer(z, height), off)
        dome, less = _cut(_inner(z), off)
        volume += whole - dome
        aside += moment - less
        along += (whole - dome) * z
    ml = step / 1000
    return volume * ml, aside * ml, along * ml


def _halve(below: Callable[[float], bool], low: float, high: float) -> float:
    """Where ``below`` turns from true to false between ``low`` and ``high``."""
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if below(middle):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _ends(height: float, lean: float) -> tuple[float, float]:
    """A level below all of the tilted can and one above it."""
    reach = _SIDE * math.sin(lean)
    return -reach, height * math.cos(lean) + reach


def _centre(height: float, shell_g: float, lean: float, level: float) -> tuple[float, float]:
    """The common centre of can and water, aside and along, mm."""
    water, aside, along = _water(height, lean, level)
    whole = shell_g + water
    return aside / whole, (shell_g * height / 2 + along) / whole


def pose(setup: Setup, lean_deg: float) -> Pose:
    """The can at rest at a tilt from its edge's to lying on its side."""
    if not math.degrees(_TILT) - 1e-9 <= lean_deg <= 90:
        raise ValueError("the tilt is from the edge's to 90 degrees")
    height = CANS[setup.can][1]
    lean = math.radians(lean_deg)
    level = _halve(lambda at: _water(height, lean, at)[0] < setup.water_ml, *_ends(height, lean))
    aside, along = _centre(height, setup.shell_g, lean, level)
    return Pose(level, aside, along)


def _from_foot(aside: float, along: float) -> float:
    """How far along the table a point of the can on its edge is from the inner foot, mm."""
    return (aside - _STAND) * math.cos(_TILT) + (along - _NOSE) * math.sin(_TILT)


@lru_cache(maxsize=64)
def _range(can: str, shell_g: float) -> tuple[float, float] | None:
    """The least and the most water with which the centre is above the edge. With more and more water the centre first
    comes nearer to the inner foot, then goes off again: the turning point by the golden section, both ends by halving."""
    printed, height = CANS[can]

    def centre(level: float) -> float:
        return _from_foot(*_centre(height, shell_g, _TILT, level))

    low, high = _ends(height, _TILT)
    golden = (math.sqrt(5) - 1) / 2
    left, right = low, high
    for _ in range(HALVINGS):
        a, b = right - golden * (right - left), left + golden * (right - left)
        if centre(a) < centre(b):
            right = b
        else:
            left = a
    nearest = (left + right) / 2
    if centre(nearest) >= _APART:
        return None
    first = _halve(lambda at: centre(at) >= _APART, low, nearest)
    last = _halve(lambda at: centre(at) < _APART, nearest, high)
    return _water(height, _TILT, first)[0], min(printed, _water(height, _TILT, last)[0])


def figures(setup: Setup) -> EdgeFigures:
    """The page's numbers: the can on its edge with this much water in it."""
    printed, height = CANS[setup.can]
    now = pose(setup, math.degrees(_TILT))
    centre = _from_foot(now.aside_mm, now.along_mm)
    window = _range(setup.can, setup.shell_g)
    return EdgeFigures(
        lean_deg=math.degrees(_TILT),
        contact_mm=_APART,
        centre_mm=centre,
        stands=0 < centre < _APART,
        lowest_ml=window[0] if window else None,
        highest_ml=window[1] if window else None,
        share=(window[1] - window[0]) / printed if window else 0.0,
        brim_ml=_water(height, _TILT, _ends(height, _TILT)[1])[0],
    )

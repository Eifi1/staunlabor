"""The gears, checked: 21 teeth driving 42, against the ratio of English
Wikipedia's worked gear train; 17 driving 51, against its torque ratio; the
contact ratio of 18 and 36 teeth, against tec-science's formula; 18 and 37 teeth,
stepped tooth by tooth until the same two meet again, against its condition for
even wear; the fastest the curved flanks of 18 and 36 teeth rub, from the two
wheels' velocities at the end of contact (derived); and the second wheel's speed
with pegs a quarter tooth on, from two rods held one thickness apart (derived).

The plan's row said that the teeth "roll instead of scraping". They do not:
tec-science has them slide everywhere but at the pitch point, and the fifth case
measures it. No source gives the pegs' unevenness in figures, only that it is
there; the rods' thickness is this site's assumption.

There is no time loop: the page draws the browser port (``simulate/gears.ts``),
held to this engine by ``engine-cases.json``. The expected values are worked here
from the sources' formulas, never taken from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gear_teeth as engine

_URL_GEAR = "https://en.wikipedia.org/wiki/Gear"
_URL_TRAIN = "https://en.wikipedia.org/wiki/Gear_train"
_URL_TEC = "https://www.tec-science.com/mechanical-power-transmission/involute-gear/"

_TRAIN = Source(
    cite="Wikipedia, “Gear train”, §Gear or speed ratio",
    url=_URL_TRAIN,
    quote="Since the angular speed ratio RAB depends on the ratio of pitch circle radii, it is equivalently determined "
    "by the ratio of the number of teeth: RAB ≡ |ωA|/|ωB| = rB/rA = NB/NA",
)
_IDLER = Source(
    cite="Wikipedia, “Gear train”, §Idler gears",
    url=_URL_TRAIN,
    quote="the idler gear I has 21 teeth (NI). … The third gear in the picture (B) has NB = 42 teeth. Now consider the "
    "gear ratio for the subset consisting of gears I and B, with the idler gear I serving as the input and third gear "
    "B serving as the output.",
)
_TORQUE = Source(
    cite="Wikipedia, “Gear”, introduction",
    url=_URL_GEAR,
    quote="When a small gear drives a larger one, the mechanical advantage of this ideal lever causes the torque T to "
    "increase but the rotational speed ω to decrease. … The changes are proportional to the gear ratio r, the ratio of "
    "the tooth counts: namely, T2/T1 = r = N2/N1, and ω2/ω1 = 1/r = N1/N2.",
)
_CONTACT = Source(
    cite="tec-science, “Calculation of involute gears”, §Calculation of the contact ratio",
    url=f"{_URL_TEC}calculation-of-involute-gears/",
    quote="The ratio of the line of contact l to the base pitch pb (distance between two adjacent contact points) is "
    "called contact ratio ε. … ε = l/pb … pb = π·m·cos(α0) … l = ½[√(da1*² – db1²) + √(da2*² – db2²) – "
    "√(4a² – (db1 + db2)²)]",
)
_HUNTING = Source(
    cite="Wikipedia, “Gear train”, §Hunting and non-hunting gear sets",
    url=_URL_TRAIN,
    quote="Since the number of teeth on each gear have no common factors, then any tooth on one of the gears will come "
    "into contact with every tooth on the other gear before encountering the same tooth again.",
)
_SLIDE = Source(
    cite="tec-science, “Meshing of involute gears”, §Pitch point and operating pitch circle",
    url=f"{_URL_TEC}meshing-line-action-contact-pitch-circle-law/",
    quote="The tooth flanks of the gears generally slide onto each other; pure rolling occurs only at the pitch point!",
)
_END = Source(
    cite="Wikipedia, “Involute gear”, §Line of action and contact",
    url="https://en.wikipedia.org/wiki/Involute_gear",
    quote="The line of contact begins at the intersection between the line of action and the addendum circle of the "
    "driven gear and ends at the intersection between the line of action and the addendum circle of the driving gear.",
)
_PEGS = Source(
    cite="Wikipedia, “Gear”, §Artisanal",
    url=_URL_GEAR,
    quote="The teeth of larger gears — such as used in windmills — were usually pegs with simple shapes like cylinders "
    "… Because of their sub-optimal profile, the effective gear ratio of such artisanal matching gears was not "
    "constant, but fluctuated over each tooth cycle, resulting in vibrations, noise, and accelerated wear.",
)

#: The page's wheels, written out by hand: module 4 mm, 20°, tips one module high, 4 turns a minute.
_M = 4.0
_ALPHA = math.radians(20)
_OMEGA = 2 * math.pi * 4 / 60
_THICK = 1.4 * _M


def _contact_ratio(z1: int, z2: int) -> float:
    """The source's formula, with its diameters."""
    a = _M * (z1 + z2) / 2
    db1, db2 = _M * z1 * math.cos(_ALPHA), _M * z2 * math.cos(_ALPHA)
    da1, da2 = _M * (z1 + 2), _M * (z2 + 2)
    path = math.sqrt(da1**2 - db1**2) + math.sqrt(da2**2 - db2**2) - math.sqrt(4 * a**2 - (db1 + db2) ** 2)
    return path / 2 / (math.pi * _M * math.cos(_ALPHA))


def _teeth_met(z1: int, z2: int) -> float:
    """Tooth 0 of the first wheel, turn after turn, until it meets tooth 0 of the second again."""
    met, at = 1, z1 % z2
    while at != 0:
        met, at = met + 1, (at + z1) % z2
    return float(met)


def _rubbing(z1: int, z2: int) -> float:
    """The two wheels' velocities where the contact begins, on the driven wheel's
    tip circle, subtracted: that point is found by halving along the line of action."""
    r1, r2 = _M * z1 / 2, _M * z2 / 2
    low, high = -r2 * math.sin(_ALPHA), 0.0
    for _ in range(80):
        s = (low + high) / 2
        inside = math.hypot(r2 - s * math.sin(_ALPHA), s * math.cos(_ALPHA)) < r2 + _M
        low, high = (low, s) if inside else (s, high)
    x, y = r1 + low * math.sin(_ALPHA), low * math.cos(_ALPHA)
    omega_2 = -_OMEGA * z1 / z2
    first = (-_OMEGA * y, _OMEGA * x)
    second = (-omega_2 * y, omega_2 * (x - r1 - r2))
    return math.hypot(first[0] - second[0], first[1] - second[1])


def _peg_pace(z1: int, z2: int, passed: float) -> float:
    """The driven peg pushed until the two centres are one thickness apart, by
    halving, a little before and a little after: the turn gained, over the average."""
    r1, r2 = _M * z1 / 2, _M * z2 / 2
    start = -2 * math.asin(_THICK / (2 * (r1 + r2)))

    def driven(turned: float) -> float:
        x1, y1 = r1 * math.cos(start + turned), r1 * math.sin(start + turned)
        low, high = math.atan2(y1, r1 + r2 - x1), math.pi / 2
        for _ in range(80):
            w = (low + high) / 2
            apart = math.hypot(r1 + r2 - r2 * math.cos(w) - x1, r2 * math.sin(w) - y1) >= _THICK
            low, high = (low, w) if apart else (w, high)
        return high

    at, step = passed * 2 * math.pi / z1, 1e-5
    return (driven(at + step) - driven(at - step)) / (2 * step) * z2 / z1


def _setting(z1: int, z2: int, flank: str = "involute", passed: float = 0.0) -> dict[str, float | str]:
    return {"teeth_1": float(z1), "teeth_2": float(z2), "flank": flank, "passed": passed}


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="",
        # 21 teeth drive 42: 21/42 = 0.5 turns for each turn.
        expected=lambda: 21 / 42,
        measured=lambda: engine.figures(engine.Pair(21, 42)).speed_ratio,
        tolerance=1e-12,
        sources=(_TRAIN, _IDLER),
        setting=_setting(21, 42),
    ),
    Case(
        key="torque",
        unit="",
        # 17 teeth drive 51: three times the torque.
        expected=lambda: 51 / 17,
        measured=lambda: engine.figures(engine.Pair(17, 51)).torque_ratio,
        tolerance=1e-12,
        sources=(_TORQUE,),
        setting=_setting(17, 51),
    ),
    Case(
        key="contact",
        unit="",
        # l = 19.02 mm over p_b = 11.81 mm: 1.611 pairs of teeth.
        expected=lambda: _contact_ratio(18, 36),
        measured=lambda: engine.figures(engine.Pair(18, 36)).contact_ratio,
        # The same lengths by another road: rounding only.
        tolerance=1e-9,
        sources=(_CONTACT,),
        setting=_setting(18, 36),
    ),
    Case(
        key="hunting",
        unit="",
        # 18 and 37 share no divisor: all 37 teeth, then the first again.
        expected=lambda: _teeth_met(18, 37),
        measured=lambda: float(engine.figures(engine.Pair(18, 37)).partners),
        tolerance=1e-12,
        sources=(_HUNTING,),
        setting=_setting(18, 37),
    ),
    Case(
        key="rubbing",
        unit="mm/s",
        # 9.993 mm from the pitch point, 0.6283 rad/s between the wheels: 6.28 mm/s.
        expected=lambda: _rubbing(18, 36),
        measured=lambda: engine.figures(engine.Pair(18, 36)).most_slide_mm_s,
        tolerance=1e-9,
        sources=(_SLIDE, _END),
        derived=True,
        setting=_setting(18, 36),
    ),
    Case(
        key="pegs",
        unit="",
        # A quarter tooth on, the second wheel turns at 0.9957 of its average.
        expected=lambda: _peg_pace(18, 36, 0.25),
        measured=lambda: engine.figures(engine.Pair(18, 36, "pegs", 0.25)).pace,
        # A difference quotient over 2·10⁻⁵ rad.
        tolerance=1e-7,
        sources=(_PEGS,),
        derived=True,
        setting=_setting(18, 36, "pegs", 0.25),
    ),
)

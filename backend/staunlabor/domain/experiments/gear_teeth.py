"""Two toothed wheels, one driving the other (the page ``gears``): curved teeth
turn the second wheel evenly, round pegs jerk it a little at every tooth.

**The pair** (:class:`Pair`). Spur wheels of module ``m`` = 4 mm (a tooth's size:
the pitch circle's diameter divided by the teeth) with ``z₁`` and ``z₂`` teeth,
their axes ``a = m(z₁ + z₂)/2`` apart. Over a whole turn the wheels pass the same
number of teeth, so ``ω₂/ω₁ = z₁/z₂``, and with no loss ``T₂/T₁ = z₂/z₁``
(English Wikipedia, "Gear" and "Gear train").

**What decides the ratio at each instant.** The teeth push one another along the
normal at their contact. Where that line crosses the line between the axes, at
``x`` from the first, both wheels move equally fast, so ``ω₂/ω₁ = x/(a − x)``
(derived: along the normal the two bodies must move alike).

**The curved flank** is an involute, the path of the end of a string unwound
from the base circle ``r_b = r·cos 20°``. Its normal is that string, always
tangent to both base circles: one line for good, crossing the axes' line always
at the pitch point. The contact runs along it by ``s = r_b1·φ``, from the second
wheel's tip circle to the first's; that path over the base pitch ``π·m·cos 20°``
is the contact ratio (tec-science, "Calculation of involute gears"). The tests
turn the two curves against each other point by point and find the ratio constant.

**The pegs** are round rods, ``1.4·m`` thick, their centres on the pitch circles,
as the "pegs with simple shapes like cylinders" of windmills ("Gear"). Two rods
touch when their centres are one thickness apart, and the push runs through both
centres, so the second wheel's angle is a triangle's. Of all pairs of rods the one
that has pushed the second wheel furthest carries it: from one pair to the next
its speed jumps. The thickness is assumed (it leaves the rods some play), and
so are the figures that follow from it.

**The rubbing.** At a contact ``C`` the flanks slide by ``(ω₁ + ω₂)·|CX|``, ``X``
where the normal crosses the axes' line. Curved teeth rub too: only at the pitch
point do they roll without sliding (tec-science, "Meshing of involute gears").

**What it leaves out.** Friction and every other loss, the teeth's give, their
errors, wear, the oil, inertia: the second wheel is held against the first at
every moment, where a real one would knock and rattle. Teeth of a height ``m``
and 17 or more, since below that a rack-shaped cutter undercuts the flank
(``2/sin² 20°`` = 17.1). Other curves that keep the ratio, the cycloid above all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The module, mm; the pressure angle; the tooth's height above and below the pitch circle, in modules.
MODULE_MM = 4.0
PRESSURE_DEG = 20.0
PRESSURE = math.radians(PRESSURE_DEG)
ADDENDUM = 1.0
DEDENDUM = 1.25
#: A peg's thickness, in modules (assumed), and how much of half a pitch a drawn curved tooth fills.
PEG = 1.4
FILL = 0.96
#: How often the first wheel turns a minute.
RPM = 4.0
FEWEST = 17
MOST = 60
#: The most teeth the engine turns the first wheel by.
MOST_PASSED = 1e6
FLANKS = ("involute", "pegs")
#: Points on each flank of a drawn tooth.
FLANK_POINTS = 8


@dataclass(frozen=True)
class Pair:
    #: Teeth of the wheel that drives and of the one that is driven.
    teeth_1: int = 18
    teeth_2: int = 36
    #: The teeth's shape: ``involute`` (curved) or ``pegs`` (round).
    flank: str = "involute"
    #: How far the first wheel has turned, in teeth; naught: the contact at the pitch point.
    passed: float = 0.0

    def __post_init__(self) -> None:
        for teeth in (self.teeth_1, self.teeth_2):
            if isinstance(teeth, bool) or not isinstance(teeth, int) or not FEWEST <= teeth <= MOST:
                raise ValueError(f"a wheel has {FEWEST} to {MOST} whole teeth")
        if self.flank not in FLANKS:
            raise ValueError("the teeth are involute or pegs")
        if not (math.isfinite(self.passed) and 0 <= self.passed <= MOST_PASSED):
            raise ValueError("the first wheel has turned by naught to a million teeth")


@dataclass(frozen=True)
class Contact:
    #: Where the teeth touch, mm from the first axis: towards the second, and across.
    x_mm: float
    y_mm: float


@dataclass(frozen=True)
class GearFigures:
    #: On average: turns of the second wheel per turn of the first, and the torque's gain without loss.
    speed_ratio: float
    torque_ratio: float
    #: Now: the second wheel's speed over its average, and where the push crosses the axes' line.
    pace: float
    crossing_mm: float
    #: Its slowest and fastest over a tooth.
    slowest: float
    fastest: float
    #: How far the second wheel has turned, in its own teeth.
    driven: float
    #: Where teeth touch now; the first is the one the rubbing is given for.
    contacts: tuple[Contact, ...]
    #: Pairs of teeth in touch on average.
    contact_ratio: float
    #: How fast the flanks rub at the first contact, and at most.
    slide_mm_s: float
    most_slide_mm_s: float
    #: The teeth of the second wheel one tooth of the first ever meets; also the turns until it meets the same again.
    partners: int


def pitch_mm(teeth: int) -> float:
    """``r = m·z/2``: the circle on which the wheel seems to roll."""
    return MODULE_MM * teeth / 2


def base_mm(teeth: int) -> float:
    """``r_b = r·cos α``: the circle the string is unwound from."""
    return pitch_mm(teeth) * math.cos(PRESSURE)


def tip_mm(teeth: int) -> float:
    return pitch_mm(teeth) + ADDENDUM * MODULE_MM


def base_pitch_mm() -> float:
    """``p_b = π·m·cos α``: from one flank to the next along the line of action."""
    return math.pi * MODULE_MM * math.cos(PRESSURE)


def reach_mm(teeth: int) -> float:
    """How far beyond the pitch point, along the line of action, this wheel's tips reach."""
    return math.sqrt(tip_mm(teeth) ** 2 - base_mm(teeth) ** 2) - pitch_mm(teeth) * math.sin(PRESSURE)


def tooth(teeth: int) -> tuple[tuple[float, float], ...]:
    """A curved tooth as (radius in mm, angle in rad), root to tip to root: the
    pushing flank crosses the pitch circle at angle naught, the body lies behind."""
    r, base, tip = pitch_mm(teeth), base_mm(teeth), tip_mm(teeth)
    low = max(base, r - DEDENDUM * MODULE_MM)
    front = []
    for i in range(FLANK_POINTS):
        radius = low + (tip - low) * i / (FLANK_POINTS - 1)
        a = math.acos(min(1.0, base / radius))
        front.append((radius, (math.tan(PRESSURE) - PRESSURE) - (math.tan(a) - a)))
    root = r - DEDENDUM * MODULE_MM
    front.insert(0, (root, front[0][1]))
    width = FILL * math.pi / teeth
    return (*front, *((radius, -width - angle) for radius, angle in reversed(front)))


@dataclass(frozen=True)
class _Pegs:
    """The two wheels' pegs: their pitch radii, one thickness, and the angles of
    the pair whose push runs through the pitch point, from the axes' line."""

    r1: float
    r2: float
    thick: float
    lean: float


def peg_lean(pair: Pair) -> float:
    """``2·arcsin(D/2a)``: how far below (the driver's) and above (the driven's)
    the axes' line two touching pegs stand when their push runs through the pitch point."""
    return 2 * math.asin(PEG * MODULE_MM / (2 * (pitch_mm(pair.teeth_1) + pitch_mm(pair.teeth_2))))


def _pegs(pair: Pair) -> _Pegs:
    return _Pegs(pitch_mm(pair.teeth_1), pitch_mm(pair.teeth_2), PEG * MODULE_MM, peg_lean(pair))


def _pushed(p: _Pegs, turned: float) -> float:
    """How far one peg, turned by ``turned`` from the pitch point's place, has
    pushed the one before it: the triangle axis, peg, peg. Minus infinity out of reach."""
    x = p.r1 + p.r2 - p.r1 * math.cos(turned - p.lean)
    y = p.r1 * math.sin(turned - p.lean)
    d = math.hypot(x, y)
    c = (d * d + p.r2 * p.r2 - p.thick * p.thick) / (2 * d * p.r2)
    return -math.inf if c > 1 else math.atan2(y, x) + math.acos(c) - p.lean


def _peg_contact(p: _Pegs, turned: float) -> tuple[Contact, float]:
    """Where that peg touches the one it pushes, and where their push crosses the axes' line."""
    u, w = turned - p.lean, _pushed(p, turned) + p.lean
    x1, y1 = p.r1 * math.cos(u), p.r1 * math.sin(u)
    x2, y2 = p.r1 + p.r2 - p.r2 * math.cos(w), p.r2 * math.sin(w)
    return Contact((x1 + x2) / 2, (y1 + y2) / 2), x1 - y1 * (x2 - x1) / (y2 - y1)


def _handover(p: _Pegs, step_1: float, step_2: float) -> float:
    """The angle at which the next peg takes over, by halving: up to there the
    one before it has pushed the second wheel further."""
    low, high = 0.0, step_1
    for _ in range(60):
        middle = (low + high) / 2
        if _pushed(p, middle) > _pushed(p, middle - step_1) + step_2:
            low = middle
        else:
            high = middle
    return low


def _pace(pair: Pair, crossing: float) -> float:
    """``x/(a − x)`` over ``z₁/z₂``: the second wheel's speed now over its average."""
    a = pitch_mm(pair.teeth_1) + pitch_mm(pair.teeth_2)
    return crossing / (a - crossing) * pair.teeth_2 / pair.teeth_1


def _slide(pair: Pair, contact: Contact, crossing: float) -> float:
    """``(ω₁ + ω₂)·|CX|``: how fast the flanks rub where they touch."""
    omega = 2 * math.pi * RPM / 60
    both = omega * (1 + _pace(pair, crossing) * pair.teeth_1 / pair.teeth_2)
    return both * math.hypot(contact.x_mm - crossing, contact.y_mm)


@dataclass(frozen=True)
class _Mesh:
    driven: float
    crossing: float
    contacts: tuple[Contact, ...]
    slowest: float
    fastest: float
    contact_ratio: float
    most_slide: float


def _mesh_involute(pair: Pair) -> _Mesh:
    r1 = pitch_mm(pair.teeth_1)
    before, after, pitch = reach_mm(pair.teeth_2), reach_mm(pair.teeth_1), base_pitch_mm()

    def at(s: float) -> Contact:
        return Contact(r1 + s * math.sin(PRESSURE), s * math.cos(PRESSURE))

    first = (pair.passed - math.floor(pair.passed)) * pitch
    places = sorted((first + k * pitch for k in range(-3, 3) if -before <= first + k * pitch <= after), key=abs)
    ends = (_slide(pair, at(-before), r1), _slide(pair, at(after), r1))
    ratio = (before + after) / pitch
    return _Mesh(pair.passed, r1, tuple(at(s) for s in places), 1.0, 1.0, ratio, max(ends))


def _mesh_pegs(pair: Pair) -> _Mesh:
    p = _pegs(pair)
    step_1, step_2 = 2 * math.pi / pair.teeth_1, 2 * math.pi / pair.teeth_2
    last = _handover(p, step_1, step_2)
    whole = math.floor(pair.passed)
    turned = (pair.passed - whole) * step_1
    if turned > last:
        whole, turned = whole + 1, turned - step_1
    contact, crossing = _peg_contact(p, turned)
    ends = [_peg_contact(p, t) for t in (last - step_1, last)]
    paces = [_pace(pair, x) for _, x in ends]
    slides = [_slide(pair, c, x) for c, x in ends]
    driven = whole + _pushed(p, turned) / step_2
    return _Mesh(driven, crossing, (contact,), min(paces), max(paces), 1.0, max(slides))


def figures(pair: Pair) -> GearFigures:
    """The page's numbers for ``pair`` where it stands."""
    mesh = _mesh_involute(pair) if pair.flank == "involute" else _mesh_pegs(pair)
    return GearFigures(
        speed_ratio=pair.teeth_1 / pair.teeth_2,
        torque_ratio=pair.teeth_2 / pair.teeth_1,
        pace=1.0 if pair.flank == "involute" else _pace(pair, mesh.crossing),
        crossing_mm=mesh.crossing,
        slowest=mesh.slowest,
        fastest=mesh.fastest,
        driven=mesh.driven,
        contacts=mesh.contacts,
        contact_ratio=mesh.contact_ratio,
        slide_mm_s=_slide(pair, mesh.contacts[0], mesh.crossing),
        most_slide_mm_s=mesh.most_slide,
        partners=pair.teeth_2 // math.gcd(pair.teeth_1, pair.teeth_2),
    )

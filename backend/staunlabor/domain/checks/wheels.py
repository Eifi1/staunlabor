"""Square wheels, checked: the road against the catenary the literature gives
for a square wheel, a bump's arc against the side it carries, the axle's
height against the square's own corners, the bob on flat ground, the
hexagon's road, and the triangle that sticks.

What is measured is what the page draws through its port
(``simulate/wheels.ts``): the road's height, the wheel's pose, the bump's
length and the deepest cut. The expected values are worked here from the
sources' formulas: the square's road cut at ``±sinh⁻¹ 1``, a catenary's arc
``a·sinh(x/a)``, the square's inradius and circumradius, and for the triangle
the path of its corner against the next bump, scanned by hand; never from
the engine's own ``asinh(tan(π/n))``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wheels as engine

_SQUARE_WHEEL = Source(
    cite="Wikipedia, “Square wheel”, lead",
    url="https://en.wikipedia.org/wiki/Square_wheel",
    quote="A square wheel can roll smoothly if the ground consists of evenly shaped inverted catenaries of the "
    "right size and curvature.",
)
_ROULETTE_SQUARE = Source(
    cite="E. W. Weisstein, “Roulette”, MathWorld (citing S. Wagon, Mathematica in Action, 2000)",
    url="https://mathworld.wolfram.com/Roulette.html",
    quote='For the rolling square (a "square wheel"), the shape of the road is the catenary y = −cosh x truncated '
    "at x = ±sinh⁻¹ 1 (Wagon 2000).",
)
_ROULETTE_POLYGON = Source(
    cite="E. W. Weisstein, “Roulette”, MathWorld, Eqs. (1) and (2) and after",
    url="https://mathworld.wolfram.com/Roulette.html",
    quote="For a regular n-gon, the Cartesian equation of the corresponding catenary is y = −A cosh(x/A), (1) with "
    "A = r = R cot(π/n), (2) where r is the polygon's inradius and each side has length 2R. … When ρ is piecewise "
    "continuously differentiable, the arc lengths of wheel and road between corresponding contact points are "
    "equal as a consequence of no slipping.",
)
_ROULETTE_TRIANGLE = Source(
    cite="E. W. Weisstein, “Roulette”, MathWorld (citing S. Wagon, Mathematica in Action, 2000)",
    url="https://mathworld.wolfram.com/Roulette.html",
    quote="This motion is smooth in the sense that the geometric centroid follows a straight line, although in the "
    "case of the rolling equilateral triangle, a physical model would be impossible to construct because the "
    'vertices of the triangles would get "stuck" in the ruts (Wagon 2000).',
)
_CATENARY_POLYGONS = Source(
    cite="Wikipedia, “Catenary”, §Relation to other curves (citing L. Hall, S. Wagon, “Roads and Wheels”, "
    "Mathematics Magazine 65 (1992) 283–301)",
    url="https://en.wikipedia.org/wiki/Catenary",
    quote="Another roulette, formed by rolling a line on a catenary, is another line. This implies that square "
    "wheels can roll perfectly smoothly on a road made of a series of bumps in the shape of an inverted catenary "
    "curve. The wheels can be any regular polygon except a triangle, but the catenary must have parameters "
    "corresponding to the shape and dimensions of the wheels.",
)
_CATENARY_ARC = Source(
    cite="Wikipedia, “Catenary”, §Alternative derivation",
    url="https://en.wikipedia.org/wiki/Catenary",
    quote="Adding and subtracting the last two equations then gives the solution y = a sec φ = a cosh(x/a), and "
    "s = a tan φ = a sinh(x/a).",
)
_NEW_TRIER = Source(
    cite="New Trier High School, Winnetka, Illinois, Connections Project, “A Catenary Road and Square Wheels” "
    "(archived 2006-09-30; cited by Wikipedia, “Square wheel”)",
    url="https://web.archive.org/web/20060930172827/http://nths.newtrier.k12.il.us/academics/math/Connections/"
    "curves/sqwheels.htm",
    quote="Since the length of each catenary curved section of the road exactly equals the length of one side of "
    "the square, the corners of the square always end up rolling over the low points of the road and the "
    "midpoints of the sides always roll over the high points of the road. No matter where the wheel is along the "
    "road, the center of the wheel is always a constant distance above the table.",
)
_SQUARE_RADII = Source(
    cite="Wikipedia, “Square”, §Inscribed and circumscribed circles",
    url="https://en.wikipedia.org/wiki/Square",
    quote="Its center is the center point of the square, and its radius (the inradius of the square) is r = ℓ/2. … "
    "The circumscribed circle of a square passes through all four vertices, making the square a cyclic "
    "quadrilateral. Its radius, the circumradius, is R = ℓ/√2.",
)

#: The page's wheel: a square of side 40 cm, its axle 20 cm from each side.
_SQUARE = engine.Wheel()
_HEXAGON = engine.Wheel(sides=6)
_TRIANGLE = engine.Wheel(sides=3)

#: Places along the road the axle is read at: two bumps' worth, a thousand.
_PLACES = 1000
#: Chords the bump's arc is measured with, and places the triangle's corner is followed through.
_CHORDS = 20000
_TRIANGLE_PLACES = 200000

_M_TO_CM = 100.0


def _square_bump_cm() -> float:
    """MathWorld's square of side 2 has its road cut at x = ±sinh⁻¹ 1 = ±ln(1 + √2);
    every catenary is the same curve scaled, so the page's square, half-side
    ``a``, has its bump from −a·ln(1 + √2) to +a·ln(1 + √2)."""
    return 2 * _SQUARE.inradius_m * math.log(1 + math.sqrt(2)) * _M_TO_CM


def _arc_engine_cm(w: engine.Wheel) -> float:
    """The length of the road the page draws over one bump, from valley to
    valley, summed over short chords: no arc formula, only the heights."""
    half = engine.bump_m(w, "catenary") / 2
    xs = [-half + 2 * half * i / _CHORDS for i in range(_CHORDS + 1)]
    ys = [engine.road_m(w, "catenary", x) for x in xs]
    return sum(math.hypot(xs[i + 1] - xs[i], ys[i + 1] - ys[i]) for i in range(_CHORDS)) * _M_TO_CM


def _side_cm(w: engine.Wheel) -> float:
    """The square's side, ℓ = 2a."""
    return 2 * w.inradius_m * _M_TO_CM


def _axle_furthest_cm(w: engine.Wheel, expected_cm: float) -> float:
    """The axle's height over two bumps as the page sets the wheel down, at
    the place where it strays furthest from ``expected_cm``."""
    bump = engine.bump_m(w, "catenary")
    heights = [engine.pose(w, "catenary", 2 * bump * i / _PLACES).axle_m * _M_TO_CM for i in range(_PLACES + 1)]
    return max(heights, key=lambda h: abs(h - expected_cm))


def _corner_cm(w: engine.Wheel) -> float:
    """The circumradius ℓ/√2: with a corner in a valley, straight under the axle."""
    return _side_cm(w) / math.sqrt(2)


def _flat_bob_engine_cm(w: engine.Wheel) -> float:
    """The axle on flat ground while one side rolls, highest less lowest."""
    side = engine.side_m(w)
    heights = [engine.pose(w, "flat", side * i / _PLACES).axle_m for i in range(_PLACES + 1)]
    return (max(heights) - min(heights)) * _M_TO_CM


def _flat_bob_hand_cm(w: engine.Wheel) -> float:
    """From a side lying flat (the inradius, ℓ/2) to the corner on top (the circumradius, ℓ/√2)."""
    side = _side_cm(w)
    return side / math.sqrt(2) - side / 2


def _hexagon_bump_hand_cm(w: engine.Wheel) -> float:
    """A side of 2R with R = r·tan 30° = r/√3; half of it rolls over half a
    bump, r·sinh(x₁/r) = r/√3, so x₁ = r·sinh⁻¹(1/√3) = r·ln(1/√3 + 2/√3) =
    (r/2)·ln 3, and the bump is r·ln 3 long."""
    return w.inradius_m * math.log(3) * _M_TO_CM


def _triangle_cut_hand_cm(w: engine.Wheel) -> float:
    """The leading corner of a triangle (inradius ``a``, corners 2a from the
    axle) followed along half a bump, its axle 2a above the valleys: turned by
    φ with tan φ = sinh(x/a), the side lying along the road, the corner stands
    at −30° − φ from the axle. The next bump's top lies a whole bump on, at
    2x₁ with a·sinh(x₁/a) = a·√3 (half a side), x₁ = a·ln(√3 + 2); its
    height above the valleys is 2a − a·cosh((x − 2x₁)/a). The deepest the
    corner goes below it, scanned."""
    a = w.inradius_m
    top = 2 * a
    half = a * math.log(math.sqrt(3) + 2)
    deepest = 0.0
    for i in range(_TRIANGLE_PLACES + 1):
        x = half * i / _TRIANGLE_PLACES
        phi = math.atan(math.sinh(x / a))
        angle = -math.pi / 6 - phi
        cx, cy = x + top * math.cos(angle), top + top * math.sin(angle)
        if cx > half:
            deepest = max(deepest, (top - a * math.cosh((cx - 2 * half) / a)) - cy)
    return deepest * _M_TO_CM


def _setting(w: engine.Wheel, road: str = "catenary", at_m: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the wheel, the road, and where the
    tricycle's front axle stands, if the case names a place."""
    out: dict[str, float | str] = {"sides": float(w.sides), "inradius_m": w.inradius_m, "road": road}
    if at_m is not None:
        out["at_m"] = at_m
    return out


def _cut_at_m() -> float:
    at = engine.deepest_cut(_TRIANGLE).at_m
    return round(at, 4) if at is not None else 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="road",
        unit="cm",
        expected=_square_bump_cm,
        measured=lambda: engine.bump_m(_SQUARE, "catenary") * _M_TO_CM,
        # asinh(tan 45°) against ln(1 + √2): a last bit apart.
        tolerance=1e-12,
        sources=(_SQUARE_WHEEL, _ROULETTE_SQUARE, _ROULETTE_POLYGON),
        derived=True,
        setting=_setting(_SQUARE),
    ),
    Case(
        key="arc",
        unit="cm",
        expected=lambda: _side_cm(_SQUARE),
        measured=lambda: _arc_engine_cm(_SQUARE),
        # Chords short of the arc by about (h/ρ)²/24 each: 10⁻¹¹ of the length.
        tolerance=1e-9,
        sources=(_NEW_TRIER,),
        setting=_setting(_SQUARE),
    ),
    Case(
        key="level",
        unit="cm",
        expected=lambda: _corner_cm(_SQUARE),
        measured=lambda: _axle_furthest_cm(_SQUARE, _corner_cm(_SQUARE)),
        # Each height is a sum of four terms that cancel to a few last bits.
        tolerance=1e-12,
        sources=(_NEW_TRIER, _SQUARE_RADII),
        derived=True,
        setting=_setting(_SQUARE),
    ),
    Case(
        key="flat",
        unit="cm",
        expected=lambda: _flat_bob_hand_cm(_SQUARE),
        measured=lambda: _flat_bob_engine_cm(_SQUARE),
        # The places include a side flat and the corner on top, exactly or to a last bit.
        tolerance=1e-12,
        sources=(_SQUARE_RADII,),
        derived=True,
        setting=_setting(_SQUARE, road="flat"),
    ),
    Case(
        key="hexagon",
        unit="cm",
        expected=lambda: _hexagon_bump_hand_cm(_HEXAGON),
        measured=lambda: engine.bump_m(_HEXAGON, "catenary") * _M_TO_CM,
        # asinh(tan 30°) against ½·ln 3: a last bit apart.
        tolerance=1e-12,
        sources=(_ROULETTE_POLYGON, _CATENARY_POLYGONS, _CATENARY_ARC),
        derived=True,
        setting=_setting(_HEXAGON),
    ),
    Case(
        key="triangle",
        unit="cm",
        expected=lambda: _triangle_cut_hand_cm(_TRIANGLE),
        measured=lambda: engine.deepest_cut(_TRIANGLE).depth_m * _M_TO_CM,
        # The scan's places lie 6.6·10⁻⁶ of the inradius apart, and the depth is
        # flat at its deepest: some 10⁻¹⁰ of it missed.
        tolerance=1e-8,
        sources=(_ROULETTE_TRIANGLE, _CATENARY_POLYGONS, _CATENARY_ARC),
        derived=True,
        setting=_setting(_TRIANGLE, at_m=_cut_at_m()),
    ),
)

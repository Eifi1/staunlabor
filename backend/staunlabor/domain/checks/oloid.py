"""The oloid, checked: the skin it lays on the floor against the sphere's
``4πr²``, its volume against the elliptic integrals', the segment it lies on
against ``√3·r``, its centre's rise and fall against Dirnböck & Stachel's
height, its way in a round against their developed circle, and the
two-circle roller's level centre.

What is measured is what the page draws through its port
(``simulate/oloid.ts``): the traces on the floor, summed by the shoelace
formula, the segment between them, the centre over a round, and the volume
the engine adds up strip by strip. The expected values are worked here from
the sources' formulas and figures, never from the engine's own: the area by
the sphere's, the volume by the complete elliptic integrals (the
arithmetic–geometric mean), the heights by the paper's ``h(t)`` at its ends
and middle.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import oloid as engine

_WIKI = "https://en.wikipedia.org/wiki/Oloid"
_PAPER = "https://www.heldermann-verlag.de/jgg/jgg01_05/jgg0113.pdf"
_PAPER_CITE = "H. Dirnböck, H. Stachel, “The development of the oloid”, J. Geom. Graph. 1, 105–118 (1997)"

_AREA = Source(
    cite="Wikipedia, “Oloid”, §Surface area and volume",
    url=_WIKI,
    quote="The surface area of an oloid is given by A = 4πr², exactly the same as the surface area of a sphere "
    "with the same radius.",
)
_AREA_PAPER = Source(
    cite=f"{_PAPER_CITE}, Theorem 5",
    url=_PAPER,
    quote="Theorem 5: The surface area of the Oloid equals that of the unit sphere.",
)
_DEVELOPS = Source(
    cite="Wikipedia, “Oloid”, §Kinetics",
    url=_WIKI,
    quote="While rolling, it develops its entire surface: every point of the surface of the oloid touches the "
    "plane on which it is rolling, at some point during the rolling movement, making it a developable roller.",
)
_VOLUME = Source(
    cite="Wikipedia, “Oloid”, §Surface area and volume",
    url=_WIKI,
    quote="In closed form, the enclosed volume is V = (2/3)(2E(3/4) + K(3/4))r³, where K and E denote the "
    "complete elliptic integrals of the first and second kind respectively. A numerical calculation gives "
    "V ≈ 3.0524184684 r³.",
)
_VOLUME_PAPER = Source(
    cite=f"{_PAPER_CITE}, §4, Eqs. (32)–(33)",
    url=_PAPER,
    quote="Each surface element of Ψ is the base of a volume element forming a pyramid with apex O. Its altitude "
    "r has already been computed in (25) as it equals the distance between O and the corresponding tangent "
    "plane. […] A numerical integration gives V_Ψ = 8[V(π/2) − V(0)] ≈ 3.05241.",
)
_LINE = Source(
    cite="Wikipedia, “Oloid”, §Kinetics",
    url=_WIKI,
    quote="At each point during this rolling motion, the oloid touches the plane in a line segment. The length "
    "of this segment stays unchanged throughout the motion, and is given by: l = √3 r.",
)
_LINE_PAPER = Source(
    cite=f"{_PAPER_CITE}, Theorem 1",
    url=_PAPER,
    quote="Theorem 1: All line segments AB of the torse Ψ are of equal length AB = √3.",
)
_HEIGHT = Source(
    cite="Wikipedia, “Oloid”, §Kinetics",
    url=_WIKI,
    quote="The distance h between the oloid's center of mass and the rolling surface is given by "
    "h = r(2 + cos t)/(2√(2(1 + cos t))), where t ∈ (−2π/3; 2π/3) is the arc-length of one of the circles and r "
    "is the radius of the circle. This distance has two minima and two maxima in each rolling cycle. The "
    "difference between maxima and minima is Δh = r(3/4 − √2/2) ≈ 0.0429r.",
)
_HEIGHT_PAPER = Source(
    cite=f"{_PAPER_CITE}, Eq. (25)",
    url=_PAPER,
    quote="In particular, the third coordinate of this vector gives the oriented distance "
    "r := (2 + c)/(2√(2(1 + c))) between O and the tangent plane for each t.",
)
_CUSP = Source(
    cite=f"{_PAPER_CITE}, §2, after Eq. (13)",
    url=_PAPER,
    quote="The first quarter of the developed curve k_A^d ends at (I_A(2π/3), II_A(2π/3)) = "
    "(2π√3/9, 2√3/9 (3 + ln 2)) ≈ (1.2092, 1.4215).",
)
_GENERATOR = Source(
    cite=f"{_PAPER_CITE}, Eqs. (14)–(17)",
    url=_PAPER,
    quote="Here the angle e_AB = α + γ (see Fig. 4) defines the direction of the developed generator A^dB^d. "
    "[…] sin e_AB = (7 + 7 cos t + 4 cos² t)/(9(1 + cos t))",
)
_TWO_CIRCLE = Source(
    cite="Wikipedia, “Oloid”, §Related shapes",
    url=_WIKI,
    quote="A more general object called the two-circle roller was described in 1966. It was defined from joined "
    "two perpendicular circular discs. If the distance between their centers is √2 times their radius, then its "
    "center of gravity stays at a constant distance from the floor, so it rolls more smoothly than the oloid.",
)
_TDR = Source(
    cite="Wikipedia, “Developable roller”, §Rolling motion",
    url="https://en.wikipedia.org/wiki/Developable_roller",
    quote="For example, in the case where the skeletal structure of the convex hull TDR consists of two circular "
    "segments with radius r, for the center of mass to be kept at constant height, the distance between the "
    "sectors' centers should be equal to √2r.",
)

#: The page's oloid, circles of 10 cm; and its two-circle roller.
_OLOID = engine.Body()
_TWO_CIRCLE_ROLLER = engine.Body(shape="two_circle")

#: Steps per half quarter for the traces the shoelace runs round: 8192 places
#: on each trace in a round.
_FINE = 1024

_M_TO_CM = 100.0
_M_TO_MM = 1000.0


def _poses(b: engine.Body, steps: int = engine.STEPS) -> list[engine.Pose]:
    """The body at every node of its track over a round."""
    t = engine.track(b, steps)
    h = engine.QUARTER / 2 / steps
    return [engine.pose(t, k * h) for k in range(8 * steps + 1)]


def _traced_cm2(b: engine.Body) -> float:
    """The floor's traces over a round, as one outline: where the segment met
    circle A, on, then where it met circle B, back; its area by the shoelace
    formula. No strip areas, only the points."""
    poses = _poses(b, _FINE)
    outline = [(p.a_x_m, p.a_y_m) for p in poses] + [(p.b_x_m, p.b_y_m) for p in reversed(poses)]
    count = len(outline)
    twice = sum(
        outline[i][0] * outline[(i + 1) % count][1] - outline[(i + 1) % count][0] * outline[i][1] for i in range(count)
    )
    return abs(twice) / 2 * _M_TO_CM**2


def _elliptic(m: float) -> tuple[float, float]:
    """``K(m)`` and ``E(m)``, the complete elliptic integrals of parameter
    ``m``, by the arithmetic–geometric mean."""
    a, b, c = 1.0, math.sqrt(1 - m), math.sqrt(m)
    weight, total = 0.5, 0.5 * c * c
    while c > 1e-17:
        a, b, c = (a + b) / 2, math.sqrt(a * b), (a - b) / 2
        weight *= 2
        total += weight * c * c
    k = math.pi / (2 * a)
    return k, k * (1 - total)


def _volume_cm3() -> float:
    k, e = _elliptic(0.75)
    return 2 / 3 * (2 * e + k) * (_OLOID.radius_m * _M_TO_CM) ** 3


def _line_furthest_cm(b: engine.Body) -> float:
    """The segment between the two traces over a round, where it strays
    furthest from ``√3·r``."""
    expected = math.sqrt(3) * b.radius_m * _M_TO_CM
    lengths = [math.hypot(p.b_x_m - p.a_x_m, p.b_y_m - p.a_y_m) * _M_TO_CM for p in _poses(b)]
    return max(lengths, key=lambda x: abs(x - expected))


def _bob_mm(b: engine.Body) -> float:
    """The centre's height over a round, highest less lowest."""
    heights = [p.centre_m for p in _poses(b)]
    return (max(heights) - min(heights)) * _M_TO_MM


def _advance_cm() -> float:
    """How far the centre comes forward over a round."""
    poses = _poses(_OLOID)
    return (poses[-1].centre_x_m - poses[0].centre_x_m) * _M_TO_CM


def _setting(b: engine.Body) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the body and its circles' radius."""
    return {"shape": b.shape, "radius_m": b.radius_m}


CASES: tuple[Case, ...] = (
    Case(
        key="area",
        unit="cm²",
        expected=lambda: 4 * math.pi * (_OLOID.radius_m * _M_TO_CM) ** 2,
        measured=lambda: _traced_cm2(_OLOID),
        # The outline's chords cut the traces' curves short, by a share of
        # order (π/2048)²: 1.8·10⁻⁷ of the area, measured.
        tolerance=1e-6,
        sources=(_AREA, _AREA_PAPER, _DEVELOPS),
        setting=_setting(_OLOID),
    ),
    Case(
        key="volume",
        unit="cm³",
        expected=_volume_cm3,
        measured=lambda: engine.figures(_OLOID).volume_m3 * _M_TO_CM**3,
        # Runge–Kutta's error at 64 steps an eighth of a round: 1.9·10⁻⁹, measured.
        tolerance=1e-8,
        sources=(_VOLUME, _VOLUME_PAPER),
        setting=_setting(_OLOID),
    ),
    Case(
        key="line",
        unit="cm",
        expected=lambda: math.sqrt(3) * _OLOID.radius_m * _M_TO_CM,
        measured=lambda: _line_furthest_cm(_OLOID),
        # The segment's two ends, each a last bit off.
        tolerance=1e-12,
        sources=(_LINE, _LINE_PAPER),
        setting=_setting(_OLOID),
    ),
    Case(
        key="bob",
        unit="mm",
        expected=lambda: (0.75 - math.sqrt(2) / 2) * _OLOID.radius_m * _M_TO_MM,
        measured=lambda: _bob_mm(_OLOID),
        # Two heights some seventeen times the difference, each a last bit off.
        tolerance=1e-12,
        sources=(_HEIGHT, _HEIGHT_PAPER),
        setting=_setting(_OLOID),
    ),
    Case(
        key="advance",
        unit="cm",
        expected=lambda: 4 * 2 * math.pi * math.sqrt(3) / 9 * _OLOID.radius_m * _M_TO_CM,
        measured=_advance_cm,
        # Runge–Kutta's error, carried over a round: 1.4·10⁻⁹, measured.
        tolerance=1e-8,
        sources=(_CUSP, _GENERATOR),
        derived=True,
        setting=_setting(_OLOID),
    ),
    Case(
        key="level",
        unit="mm",
        expected=lambda: 0.0,
        measured=lambda: _bob_mm(_TWO_CIRCLE_ROLLER),
        # Naught to the last bits of a height of 71 mm: compared in mm itself.
        tolerance=1e-12,
        sources=(_TWO_CIRCLE, _TDR),
        setting=_setting(_TWO_CIRCLE_ROLLER),
    ),
)

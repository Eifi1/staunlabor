"""The cat that turns as it falls, checked: Iwai's cylinders and their ``α``
against the solid cylinder's two moments; the bend for a half turn against
Montgomery's closed form; how far the bend goes round in space in one round,
Montgomery's Rademaker–ter Braak meridian; the turn of halves with ``α = 1``,
the solid angle of their cone (derived: Montgomery gives the connection, the
turn is a full turn less); the two halves' angular momenta from the page's
motion, by hand, adding up to naught; and Gerathewohl and Stallings' drop of
about 20 inches against the time of a free fall.

The task's references were written from memory. Kane and Scher's paper (*Int.
J. Solids Struct.* 5, 663–670, 1969) is behind the publisher's wall and was not
read; its model is taken from Montgomery's account, read from the scan of his
chapter. "A cat needs about 30 cm" did not hold: English Wikipedia's "Cat
righting reflex" has that sentence commented out as controversial, its "Cat"
says at least 90 cm; the page uses Gerathewohl and Stallings' measured drop.

What is measured is what the page shows: the engine's round stepped by
Runge–Kutta every millisecond, its halving for the bend, its pose of the two
halves. The expected values are the sources' formulas worked by hand, never the
engine's closed forms; the angular momentum is differentiated here from the
pose, with the cylinders' moments written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import falling_cat as engine

_URL_MONTGOMERY = "https://web.mit.edu/shawest/Public/Papers/cat_gauge_theory.PDF"
_CITE_MONTGOMERY = (
    "R. Montgomery, “Gauge Theory of the Falling Cat”, in M. J. Enos (ed.), Dynamics and Control of Mechanical "
    "Systems: The Falling Cat and Related Problems, Fields Institute Communications 1, 193–218 (1993)"
)
_URL_IWAI = (
    "https://repository.kulib.kyoto-u.ac.jp/server/api/core/bitstreams/ed7259b9-8f13-42bd-a446-4b88207ef600/content"
)
_CITE_IWAI = "T. Iwai, “The falling cat as a port-controlled Hamiltonian system”, RIMS Kôkyûroku 1692, 192–201 (2010)"

_CONNECTION = Source(
    cite=f"{_CITE_MONTGOMERY}, §5.2 and §5.3, eq. (11)",
    url=_URL_MONTGOMERY,
    quote="The angle between the two symmetry axes, 3f and 3b, will be denoted by ψ. 3f and 3b are oriented so that "
    "they each point out of the common joint. … Here I3 is the moment of inertia of either body held about its "
    "symmetry axes and s = sin(ψ/2), c = cos(ψ/2) … Define dimensionless parameters, α, β, by using I1 as a unit of "
    "measure I3 = αI1 ; ml² = βI1 … Kane and Scher introduced the no-twist constraint: ω3,f = −ω3,b as a way of "
    "modelling the cat's joint. … It follows that the model cat can only rotate about the z-axis! … Γ = Γ(ψ)e3dθ; "
    "Γ(ψ) = αs/(c² + αs²) e3. (11)",
)
_MERIDIANS = Source(
    cite=f"{_CITE_MONTGOMERY}, §6.3, “The Rademaker-terBraak Meridians”",
    url=_URL_MONTGOMERY,
    quote="A special class of motions, apparently first studied by Rademaker and ter Braak [25] (see also [18]) are "
    "those along the meridians ψ= const, 0 ≤ θ ≤ 2π (see figure). The resulting reorientation is χ(ψ0) = "
    "∫₀^{2π} φ(ψ0)dθ = αs/(c² + αs²) 2π If we set χ = π corresponding to the cat flipping we obtain 1/2 = "
    "αs/(c² + αs²) or ψ0 = 2sin⁻¹((α ± √(1 − α + α²))/(α − 1))",
)
_SPHERES = Source(
    cite=f"{_CITE_MONTGOMERY}, §6.5, “The Maximally Symmetric Case”",
    url=_URL_MONTGOMERY,
    quote="Here α = 1 so that both bodies have a spherical inertial ellipsoid and Γ = sin(ψ/2)dθ. Set φ = ψ/2 and "
    "interpret (φ, θ) as the standard coordinates for the upper hemisphere of the unit sphere. Then Γ is the "
    "connection form for the Levi-Civita connection on the round sphere.",
)
_ZERO = Source(
    cite=f"{_CITE_MONTGOMERY}, §3.1",
    url=_URL_MONTGOMERY,
    quote="We assume that the body's total angular momentum is constant. This will be true if the body is in "
    "free-fall and air friction is negligible. The control system can then be written down once the value of the "
    "initial angular momentum is known. We will assume that the angular momentum is zero.",
)
_GUYOU = Source(
    cite="É. Guyou, “Note relative à la Communication de M. Marey”, Comptes rendus de l’Académie des sciences 119, "
    "717–718 (1894)",
    url="https://archive.org/details/comptesrendusheb11918271894acad/page/717",
    quote="On constate, en effet, en comparant la position initiale et la position finale, que chacun des points du "
    "corps a décrit une rotation de 180° autour d'un axe longitudinal, et ce résultat semble incompatible avec le "
    "théorème des aires. Mais cette incompatibilité n'existe pas. … Et, dans le cas considéré, cette somme reste "
    "constamment nulle, bien que la somme algébrique des rotations soit positive.",
)
_IWAI = Source(
    cite=f"{_CITE_IWAI}, §2 and §5, (41)",
    url=_URL_IWAI,
    quote="Two identical axial symmetric cylinders are jointed together by a special type of joint … We take "
    "parameters for axial symmetric cylinders as m := m1 = m2, A1 = A2 = diag (I1, I1, αI1) … We here choose the "
    "parameter values as follows: I1 = 19/12, α = 6/19, β = 48/19, k1 = k2 = k3 = 1. (41)",
)
_CYLINDER = Source(
    cite="English Wikipedia, “List of moments of inertia”, the solid cylinder",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid cylinder of radius r, height h and mass m. … I_z = ½mr² … I_x = I_y = (1/12)m(3r²+h²)",
)
_DROP = Source(
    cite="S. J. Gerathewohl, H. D. Stallings, “The Labyrinthine Posture Reflex (Righting Reflex) in the Cat during "
    "Weightlessness”, The Journal of Aviation Medicine 28, 345–355 (1957), pp. 346 and 354",
    url="https://web.archive.org/web/20201003155151/https://spacemedicineassociation.org/download/history/"
    "history_files_1957/28040345-1.pdf",
    quote="The animals were then lifted up individually and held upside-down in a long stretched position. They were "
    "released unexpectedly and dropped from an altitude of about 20 inches. … On the ground, the younger animals fell "
    "straight down; the older ones turned upright immediately after release without exception.",
)
_FALL = Source(
    cite="English Wikipedia, “Equations for a falling body”, Equations",
    url="https://en.wikipedia.org/wiki/Equations_for_a_falling_body",
    quote="Time t taken for an object to fall distance d: t = √(2d/g)",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
#: Iwai's cylinder: radius 1, height 4, unit mass.
_IWAI_R = 1.0
_IWAI_H = 4.0
#: The page's cat: halves twice as long as thick, 4 kg and 46 cm in all.
_SLENDER = 2.0
_CAT_KG = 4.0
_CAT_M = 0.46
#: The page's bend and round, ° and s.
_BEND = 60.0
_ROUND = 0.3
#: Spheres' inertia: a cylinder √3/2 as long as thick has A = C.
_ROUND_SLENDER = math.sqrt(3) / 2
#: Gerathewohl and Stallings' drop, 20 inches of 25.4 mm.
_DROP_M = 20 * 0.0254
#: The moments the angular momentum is summed at, s into the page's round, and
#: the central difference's half step.
_MOMENTS = (0.03, 0.09, 0.15, 0.21, 0.27)
_EPS = 1e-6


def _alpha_by_hand(radius: float, height: float) -> float:
    """``I_z/I_x`` of a solid cylinder, Wikipedia's two moments."""
    return (radius * radius / 2) / ((3 * radius * radius + height * height) / 12)


def _flip_by_montgomery(alpha: float) -> float:
    """``180° − ψ₀``: the bend whose meridian turns the cat by π,
    ``ψ₀ = 2·sin⁻¹((α − √(1 − α + α²))/(α − 1))`` (the root below one)."""
    s = (alpha - math.sqrt(1 - alpha + alpha * alpha)) / (alpha - 1)
    return 180 - 2 * math.degrees(math.asin(s))


def _meridian_deg(alpha: float, bend_deg: float) -> float:
    """``χ = 2π·α·s/(c² + α·s²)`` in degrees, ``ψ = 180° − δ``."""
    psi = math.radians(180 - bend_deg)
    s, c = math.sin(psi / 2), math.cos(psi / 2)
    return 360 * alpha * s / (c * c + alpha * s * s)


def _solid_angle_deg(bend_deg: float) -> float:
    """``2π·(1 − sin(ψ/2))``, ``ψ = 180° − δ``, in degrees: α = 1's turn."""
    return 360 * (1 - math.sin(math.radians(180 - bend_deg) / 2))


def _cross(a: tuple[float, ...], b: tuple[float, ...]) -> tuple[float, float, float]:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _frame(axis: tuple[float, ...], legs: tuple[float, ...]) -> list[list[float]]:
    """A half's orientation: its columns its axis, its side and its legs."""
    side = _cross(legs, axis)
    return [[axis[i], side[i], legs[i]] for i in range(3)]


def _half_momentum(frames: list[list[list[float]]], centres: list[tuple[float, ...]]) -> list[float]:
    """``R·diag(A, C, C)·Rᵀ·ω + m·r × v`` for one half, ``ω`` from ``Ṙ·Rᵀ`` by
    central differences, the cylinder's moments by hand."""
    m, h = _CAT_KG / 2, _CAT_M / 2
    r = h / (2 * _SLENDER)
    big_a, big_c = m * r * r / 2, m * (3 * r * r + h * h) / 12
    before, now, after = frames
    rate = [[(after[i][j] - before[i][j]) / (2 * _EPS) for j in range(3)] for i in range(3)]
    w = [[sum(rate[i][k] * now[j][k] for k in range(3)) for j in range(3)] for i in range(3)]
    omega = (w[2][1], w[0][2], w[1][0])
    body = [sum(now[k][i] * omega[k] for k in range(3)) for i in range(3)]
    spun = (big_a * body[0], big_c * body[1], big_c * body[2])
    own = [sum(now[i][k] * spun[k] for k in range(3)) for i in range(3)]
    v = tuple((centres[2][i] - centres[0][i]) / (2 * _EPS) for i in range(3))
    orbit = _cross(centres[1], v)
    return [own[i] + m * orbit[i] for i in range(3)]


def _total_by_hand() -> float:
    """The largest ``|L_front + L_back|`` over the page's round, as a share of
    the largest ``|L_front|``: both halves' angular momenta differentiated
    here from the engine's pose."""
    fall = engine.Fall()
    worst, largest = 0.0, 0.0
    for t in _MOMENTS:
        poses = [engine.pose(fall, engine.advance(fall, engine.State(), t + d)) for d in (-_EPS, 0.0, _EPS)]
        front = _half_momentum([_frame(p.front_axis, p.front_legs) for p in poses], [p.front_centre for p in poses])
        back = _half_momentum(
            [_frame(tuple(-x for x in p.back_axis), p.back_legs) for p in poses], [p.back_centre for p in poses]
        )
        worst = max(worst, math.hypot(*(front[i] + back[i] for i in range(3))))
        largest = max(largest, math.hypot(*front))
    return worst / largest


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's cat (halves twice as long as
    thick, a bend of 60°, a round in 0.3 s, dropped from 20 inches) and what
    the case changes."""
    out: dict[str, float | str] = {
        "body": "cat",
        "slender": _SLENDER,
        "bend_deg": _BEND,
        "round_s": _ROUND,
        "drop_m": _DROP_M,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="alpha",
        unit="",
        # r = 1, h = 4: I_z = ½, I_x = 19/12, α = 6/19 = 0.3158, Iwai's.
        expected=lambda: _alpha_by_hand(_IWAI_R, _IWAI_H),
        measured=lambda: engine.figures(engine.Fall()).alpha,
        tolerance=1e-12,
        sources=(_IWAI, _CYLINDER),
        setting=_setting(),
    ),
    Case(
        key="flip",
        unit="°",
        # α = 6/19: ψ₀ = 112.71°, a bend of 67.29° turns the cat over in one round.
        expected=lambda: _flip_by_montgomery(_alpha_by_hand(_IWAI_R, _IWAI_H)),
        measured=lambda: engine.figures(engine.Fall()).flip_bend_deg,
        # Sixty halvings of 180°: the last digits only.
        tolerance=1e-12,
        sources=(_MERIDIANS, _CONNECTION),
        setting=_setting(bend_deg=_flip_by_montgomery(6 / 19)),
    ),
    Case(
        key="round",
        unit="°",
        # A bend of 60°, ψ = 120°: the bend goes round in space by 202.23° while it goes once round the body.
        expected=lambda: _meridian_deg(_alpha_by_hand(_IWAI_R, _IWAI_H), _BEND),
        measured=lambda: engine.run(engine.Fall()).space_deg,
        # Runge–Kutta every millisecond over a smooth round: the last digits only.
        tolerance=1e-9,
        sources=(_MERIDIANS, _CONNECTION),
        setting=_setting(),
    ),
    Case(
        key="spheres",
        unit="°",
        # α = 1 and a bend of 60°: 360°·(1 − cos 30°) = 48.23°, the solid angle of the halves' cone.
        expected=lambda: _solid_angle_deg(_BEND),
        measured=lambda: engine.run(engine.Fall(slender=_ROUND_SLENDER)).landed_deg,
        tolerance=1e-9,
        sources=(_SPHERES, _MERIDIANS),
        derived=True,
        setting=_setting(slender=_ROUND_SLENDER),
    ),
    Case(
        key="zero",
        unit="",
        # Both halves' angular momenta by hand from the page's motion: they cancel to the differences' error.
        expected=lambda: 0.0,
        measured=_total_by_hand,
        # Central differences of 1 μs on angles of order one: some 10⁻⁸ of a half's angular momentum.
        tolerance=1e-6,
        sources=(_ZERO, _GUYOU, _CYLINDER),
        setting=_setting(),
    ),
    Case(
        key="drop",
        unit="s",
        # 20 inches, 0.508 m: 0.3219 s to the floor; the page's round of 0.3 s ends 22 ms before.
        expected=lambda: math.sqrt(2 * _DROP_M / G),
        measured=lambda: engine.figures(engine.Fall()).land_s or 0.0,
        tolerance=1e-12,
        sources=(_DROP, _FALL),
        setting=_setting(),
    ),
)

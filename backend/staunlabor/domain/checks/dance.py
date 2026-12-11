"""The electrostatic dance, checked: the charge a bead takes on the copper
against Maxwell's solution, the field that lifts it from rest against the
force at contact, its first flight against the fall with the air's drag, its
current hopping without air against the ping-pong resistor's round trip, and
the field below which it stops hopping against the same problem's threshold.

What is measured is what the page runs: the engine's start and its exact step
(``advance``), taken as the page takes it, and the figures the page shows
(``figures``, its ``steady`` round trip and the stop it halves for). The
expected values are worked out here from the sources' formulas: ``ε₀``, the
air and ``ζ(3)`` written out or summed again, the flights' times from the
sources' quadratic and ``ln cosh``, not from the engine's flight solutions.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import electrostatic_dance as engine

_FISH_URL = "https://trace.tennessee.edu/server/api/core/bitstreams/1d81d03d-8839-47a6-878f-e36addc86726/content"
_MEDNIS_URL = "https://arxiv.org/abs/0904.0760"
_IPHO_URL = "https://martin.hi.is/raunvis/ipho_problems/ipho_2004_T1-S.pdf"

_FISH = Source(
    cite="B. R. Fish, Conductive Sphere on a Charged Conductive Plane, MSc thesis, University of Tennessee (1967), "
    "Abstract",
    url=_FISH_URL,
    quote="From elementary electrostatics it is seen that there will be a uniform electric field E₀ volts/meter "
    "normal to a semi-infinite plane bearing σ₀ coulombs/meter². Based on an image charge approach, it was "
    "determined that a sphere of radius R meters will acquire a total equilibrium charge q = (2/3)π³R²σ₀ coulombs "
    "at contact with the plane",
)
_MAXWELL = Source(
    cite="B. R. Fish, Conductive Sphere on a Charged Conductive Plane, MSc thesis, University of Tennessee (1967), "
    "Ch. II §I Estimate of charge, Eq. (4), p. 9",
    url=_FISH_URL,
    quote="If a plane, which incidentally is a very large sphere, bears a surface charge density σ₀, then a "
    "contacting sphere of radius r will accumulate a total charge q = 4πr²(π²/6 σ₀) = (2/3)π³r²σ₀. (4) This result "
    "holds for any self consistent system of units and will be referred to as Maxwell's solution.",
)
_MEDNIS_CHARGE = Source(
    cite="P. M. Mednis, Electrostatic field of charged infinite metallic plane contacting with metallic sphere, "
    "arXiv:0904.0760 (2009), §3, Eq. (25)",
    url=_MEDNIS_URL,
    quote="The full charge q on the sphere we may find by means of the integration the density σs over the surface "
    "of the sphere. We get q = ∫₀^(π/2) σs 8πR² sinθ cosθ dθ = 1.644 q0. (25) Here we denoted the value of "
    "q0 = σ0 4πR2. The sense is the charge of the sphere if her charge density were σ0.",
)
_ARANSON = Source(
    cite="I. S. Aranson, D. Blair, V. A. Kalatsky, G. W. Crabtree, W.-K. Kwok, V. M. Vinokur, U. Welp, "
    "Electrostatically-driven granular media: phase transitions and coarsening, arXiv:cond-mat/9909459 (1999), "
    "Eqs. (1) and (2)",
    url="https://arxiv.org/abs/cond-mat/9909459",
    quote="The force between an isolated sphere and the capacitor plate in contact can be found as a limit of the "
    "problem of two spheres when the radius of one sphere goes to infinity. … we arrive at the force Fe in "
    "question: Fe = ca²E² (1) where a is the radius of the sphere and E is the field in the capacitor. The constant "
    "c = ζ(3) + 1/6 ≈ 1.36 comes from summing of infinite series derived in [11]. The electric force Fe has to "
    "counterbalance the gravitational force G = 4/3πρga³, where ρ is the density of the material. Comparing Fe and "
    "G we find the first critical field E1: E1 = √(4πρga/(3 · 1.36)) (2)",
)
_MEDNIS_LIFT = Source(
    cite="P. M. Mednis, Electrostatic field of charged infinite metallic plane contacting with metallic sphere, "
    "arXiv:0904.0760 (2009), §3, Eqs. (26) and (28)",
    url=_MEDNIS_URL,
    quote="Expressed in SI in terms of the charge density σs then after computing the integral - in terms of q0 and "
    "E0, the force is presented as F = (πR²/ε0) ∫₀^(π/2) σs² sin4θ dθ = 1.368 q0E0 (26) … If the force of gravity "
    "is taking into account the condition of loss contact with the plane is defined from the equality of the force "
    "(26) to the weight of the sphere. In this case the estimation of the minimal value of the electric field may "
    "be found from the formula E0 = √(ρgR/(3·1.368ε0)). (28)",
)
_FALL = Source(
    cite="Wikipedia, “Free fall”, §Uniform gravitational field with air resistance",
    url="https://en.wikipedia.org/wiki/Free_fall",
    quote="It has an equation of vertical motion in Newton's regime m dv/dt = mg − ½ρC_D Av², … Assuming an object "
    "falling from rest and no change in air density with altitude …, the solution is: v(t) = v∞ tanh(gt/v∞), "
    "where the terminal speed is given by v∞ = √(2mg/(ρC_D A)). … y = y0 + (v∞²/g) ln cosh(gt/v∞).",
)
_ROUND_TRIP = Source(
    cite="IPhO 2004 (Pohang), Theoretical Question 1, Ping-Pong Resistor, Solutions, (d) and (e)",
    url=_IPHO_URL,
    quote="Rearranging Eq. (d5), we have Ks = η²/(1 − η⁴) [(1 + η²)qV + (1 − η²)mgd] … (d6) … The amount of "
    "charge carried by the disk during "
    "its round trip between the plates is ∆Q = 2q, and the time interval ∆t = t+ + t−, where t+ (t−) is the time "
    "spent during the up- (down-) ward motion respectively. … Therefore, from I = ∆Q/∆t = 2q/∆t",
)
_TRIP_TIMES = Source(
    cite="IPhO 2004 (Pohang), Theoretical Question 1, Ping-Pong Resistor, Solutions, (f), Eqs. (f17)–(f22)",
    url=_IPHO_URL,
    quote="One may find a general solution for an arbitrary value of V. By solving the quadratic equations of Eqs. "
    "(f8) and (f9), we have t± = (v0±/a±)(−1 + √(1 + 2da±/v0±²)). (f17) (It is noted that one has to keep the "
    "smaller positive root.) … v0+ = vs … (f20) v0− = η(vs + a+t+) … (f21) … I = ∆Q/∆t = 2q/(t+ + t−)",
)
_STOPS = Source(
    cite="IPhO 2004 (Pohang), Theoretical Question 1, Ping-Pong Resistor, Solutions, (f), Eqs. (f1)–(f4)",
    url=_IPHO_URL,
    quote="The disk will lose its kinetic energy and eventually cease to move when the disk can not reach the top "
    "plate. In other words, the threshold voltage Vc can be determined from the condition that the velocity v0− of "
    "the disk at the top plate is zero, i.e., v0− = 0. … (1 + η²)qVc − (1 − η²)mgd = 0. (f3) ∴ qVc = "
    "((1 − η²)/(1 + η²)) mgd (f4)",
)

#: The vacuum's permittivity, F/m (CODATA 2022), written out again.
_EPSILON_0 = 8.8541878188e-12
#: Air at 20 °C, kg/m³, and a smooth sphere's drag coefficient, as the engine takes them.
_AIR_DENSITY = 1.204
_DRAG_COEFFICIENT = 0.47

#: The page's box: 100 nC on 20 cm by 20 cm, 25 beads round 1.5 mm in a 3 cm gap.
_EXHIBIT = engine.Box()
#: The same with the plate on its supply, and without the air besides.
_HELD = replace(_EXHIBIT, held=True)
_VACUUM = replace(_EXHIBIT, held=True, air=False)
#: The middle bead: of 25, the thirteenth, whose radius is the box's.
_MIDDLE = 12

#: Terms of ζ(3)'s series summed before the tail's Euler–Maclaurin terms.
_ZETA_TERMS = 1000
#: Halvings of the plate's charge, and of a frame, when the engine's lift-off
#: and first touch are sought.
_HALVINGS = 60


def _zeta3() -> float:
    """``ζ(3) = Σ 1/n³``: a thousand terms and the tail ``1/(2N²) − 1/(2N³) + 1/(4N⁴)``."""
    n = _ZETA_TERMS
    return math.fsum(1 / k**3 for k in range(1, n + 1)) + 1 / (2 * n**2) - 1 / (2 * n**3) + 1 / (4 * n**4)


def _mass(box: engine.Box) -> float:
    return 4 / 3 * math.pi * box.radius_m**3 * box.foam_kg_m3


def _sigma(box: engine.Box) -> float:
    """``σ₀``: the plate's charge over its area, as much as the earthed copper holds under it."""
    return box.plate_charge_c / box.plate_area_m2


def _charge(box: engine.Box) -> float:
    """Maxwell's solution, ``q = (2/3)·π³·r²·σ₀``."""
    return 2 / 3 * math.pi**3 * box.radius_m**2 * _sigma(box)


def _travel(box: engine.Box) -> float:
    """From the copper to the plate, less the bead's diameter."""
    return box.gap_m - 2 * box.radius_m


def _charge_hand_pc(box: engine.Box) -> float:
    return _charge(box) * 1e12


def _charge_run_pc(box: engine.Box) -> float:
    """The middle bead's charge on the copper, as the page lays the plate on."""
    return -engine.start(box).charges_c[_MIDDLE] * 1e12


def _lift_hand_nc(box: engine.Box) -> float:
    """``E₁² = 4π·ρ·g·a/(3c)`` in Gaussian units, ``ρ·g·a/(3c·ε₀)`` in SI with
    ``c = ζ(3) + 1/6``; the plate's charge for it, ``ε₀·A·E₁``."""
    c = _zeta3() + 1 / 6
    field = math.sqrt(box.foam_kg_m3 * G * box.radius_m / (3 * c * _EPSILON_0))
    return _EPSILON_0 * box.plate_area_m2 * field * 1e9


def _lift_run_nc(box: engine.Box) -> float:
    """The least charge on the plate at which the page's middle bead leaves
    the copper: halved between 1 nC and the box's, each tried by a step of a
    nanosecond from the plate laid on."""

    def leaves(charge_c: float) -> bool:
        trial = replace(box, plate_charge_c=charge_c)
        return not engine.advance(trial, engine.start(trial), 1e-9).resting[_MIDDLE]

    low, high = 1e-9, box.plate_charge_c
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if leaves(middle):
            high = middle
        else:
            low = middle
    return high * 1e9


def _across_hand_ms(box: engine.Box) -> float:
    """``y = (v∞²/a)·ln cosh(a·t/v∞)`` with the net push ``a = q·E/m − g`` for
    ``g``, solved for the travel: ``t = (v∞/a)·arcosh(e^(a·s/v∞²))``."""
    m = _mass(box)
    field = _sigma(box) / _EPSILON_0
    a = _charge(box) * field / m - G
    terminal = math.sqrt(2 * m * a / (_AIR_DENSITY * _DRAG_COEFFICIENT * math.pi * box.radius_m**2))
    return terminal / a * math.acosh(math.exp(a * _travel(box) / terminal**2)) * 1000


def _across_run_ms(box: engine.Box) -> float:
    """The page's middle bead, on the copper as the plate is laid on, until it
    first touches the plate: frame by frame until its charge turns, then the
    last frame halved."""
    state = engine.start(box)
    clock = 0.0
    while True:
        after = engine.advance(box, state, engine.FRAME_S)
        if after.charges_c[_MIDDLE] > 0:
            break
        state, clock = after, clock + engine.FRAME_S
    low, high = 0.0, engine.FRAME_S
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if engine.advance(box, state, middle).charges_c[_MIDDLE] > 0:
            high = middle
        else:
            low = middle
    return (clock + high) * 1000


def _current_hand_na(box: engine.Box) -> float:
    """The ping-pong resistor's round trip with the sphere's charge and its
    travel ``s`` for the disk's ``d``: ``v_s`` from (d6), ``t±`` from (f17),
    ``I = 2q/(t₊ + t₋)``."""
    m = _mass(box)
    q = _charge(box)
    field = _sigma(box) / _EPSILON_0
    s = _travel(box)
    eta = box.restitution
    work = q * field * s
    kinetic = eta**2 / (1 - eta**4) * ((1 + eta**2) * work + (1 - eta**2) * m * G * s)
    up_v = math.sqrt(2 * kinetic / m)
    up_a = q * field / m - G
    down_a = q * field / m + G
    up_t = up_v / up_a * (-1 + math.sqrt(1 + 2 * s * up_a / up_v**2))
    down_v = eta * (up_v + up_a * up_t)
    down_t = down_v / down_a * (-1 + math.sqrt(1 + 2 * s * down_a / down_v**2))
    return 2 * q / (up_t + down_t) * 1e9


def _current_page_na(box: engine.Box) -> float:
    shown = engine.figures(box).current_a
    assert shown is not None
    return shown * 1e9


def _stop_hand_nc(box: engine.Box) -> float:
    """``q·E_c = (1 − η²)/(1 + η²)·m·g`` with ``q = (2/3)·π³·ε₀·E_c·r²``, as the
    plate's charge ``ε₀·A·E_c``."""
    eta = box.restitution
    weight = (1 - eta**2) / (1 + eta**2) * _mass(box) * G
    field = math.sqrt(weight / (2 / 3 * math.pi**3 * _EPSILON_0 * box.radius_m**2))
    return _EPSILON_0 * box.plate_area_m2 * field * 1e9


def _stop_page_nc(box: engine.Box) -> float:
    return engine.figures(box).stop_c * 1e9


def _setting(box: engine.Box) -> dict[str, float | str]:
    """What the page's controls set: the plate's charge, the beads' size, the
    gap, the plate rubbed or held, the air or none."""
    return {
        "plate_charge_c": box.plate_charge_c,
        "radius_m": box.radius_m,
        "gap_m": box.gap_m,
        "plate": "held" if box.held else "rubbed",
        "air": "air" if box.air else "vacuum",
    }


CASES: tuple[Case, ...] = (
    Case(
        key="charge",
        unit="pC",
        expected=lambda: _charge_hand_pc(_EXHIBIT),
        measured=lambda: _charge_run_pc(_EXHIBIT),
        tolerance=1e-12,
        sources=(_FISH, _MAXWELL, _MEDNIS_CHARGE),
        setting=_setting(_EXHIBIT),
    ),
    Case(
        key="lift",
        unit="nC",
        expected=lambda: _lift_hand_nc(_EXHIBIT),
        measured=lambda: _lift_run_nc(_EXHIBIT),
        # Sixty halvings of 99 nC leave far less; the sum for ζ(3) is good to 10⁻¹⁶.
        tolerance=1e-9,
        sources=(_ARANSON, _MEDNIS_LIFT),
        derived=True,
        setting=_setting(_EXHIBIT),
    ),
    Case(
        key="across",
        unit="ms",
        expected=lambda: _across_hand_ms(_HELD),
        measured=lambda: _across_run_ms(_HELD),
        # The first touch halved inside its frame to 10⁻¹⁷ s.
        tolerance=1e-9,
        sources=(_FALL, _FISH),
        derived=True,
        setting=_setting(_HELD),
    ),
    Case(
        key="current",
        unit="nA",
        expected=lambda: _current_hand_na(_VACUUM),
        measured=lambda: _current_page_na(_VACUUM),
        # Two square roots of differences against the engine's exact flights.
        tolerance=1e-9,
        sources=(_ROUND_TRIP, _TRIP_TIMES, _FISH),
        derived=True,
        setting=_setting(_VACUUM),
    ),
    Case(
        key="stop",
        unit="nC",
        expected=lambda: _stop_hand_nc(_VACUUM),
        measured=lambda: _stop_page_nc(_VACUUM),
        # The engine halves for the field where its round trip no longer reaches the plate.
        tolerance=1e-9,
        sources=(_STOPS, _MAXWELL),
        derived=True,
        setting=_setting(_VACUUM),
    ),
)

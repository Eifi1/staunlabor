"""Floating over graphite, checked: the floor's push on the cube resting on
pyrolytic graphite against the image dipole's force; the ring's height where
the cube lifts off and the window's width, worked out again from the ring's
field on its axis and the floor's push (derived: no source works the one-slab
floor under a ring); the cube's bounce in the window (derived from the
source's two-slab formula, one slab); Earnshaw's theorem, no window without a
diamagnet; and the field a frog needs, against Berry & Geim's figure.

The plan's references were written from memory and hold: Simon, Heflinger &
Geim 2001 give the model (the image at ``χ/2``, the force and its gradient
from one slab, the stability conditions, the ring's field on its axis) and
Table I's susceptibilities, pyrolytic graphite 450·10⁻⁶ across its layers;
Berry & Geim 1997 the frog. Earnshaw's paper of 1842 was not read; both papers
state his theorem, and the cases quote them.

What is measured is what the page shows: the engine's figures and window,
which the port ``simulate/graphite.ts`` holds to. The expected values are
worked here from the sources' formulas: the ring's field from eq. 34 written
out again, its gradient and curvature by central differences of it (never the
engine's closed forms), the rests found by halving and the net force's lowest
point by the golden section, never by the engine's own search along its curve
of rests.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import diamagnetic_levitation as engine

_SIMON_CITE = (
    "M. D. Simon, L. O. Heflinger and A. K. Geim, “Diamagnetically stabilized magnet levitation”, "
    "American Journal of Physics 69, 702–713 (2001)"
)
_SIMON_URL = "https://doi.org/10.1119/1.1375157"
_SIMON_COPY = "read from the first author's own copy, as archived from his UCLA page"
_BERRY_CITE = (
    "M. V. Berry and A. K. Geim, “Of flying frogs and levitrons”, European Journal of Physics 18, 307–313 (1997)"
)
_BERRY_URL = "https://doi.org/10.1088/0143-0807/18/4/012"

_IMAGE = Source(
    cite=f"{_SIMON_CITE}, §V and §V.A, eqs. 17–20 ({_SIMON_COPY})",
    url=_SIMON_URL,
    quote="When a magnet approaches a weak diamagnetic sheet of relative permeability μ = 1 + χ ≈ 1, we can solve "
    "the problem outside the sheet by considering an image current I′ induced in the material but reduced by the "
    "factor (μ − 1)/(μ + 1) ≈ χ/2 (see Sec. 7.23 of Smythe), I′ = I (μ − 1)/(μ + 1) ≈ I χ/2. (17) … The image "
    "dipole is inside a diamagnetic slab a distance D, D = 2d + L, (18) from the center of a magnet in free space "
    "and has a strength determined by Eq. (17). … The lifting force is F_i = I 2πR B_ir = (M/πR²) 2πR B_ir = "
    "3M²|χ|μ0/(4πD⁴). (20)",
)
_SLAB = Source(
    cite=f"{_SIMON_CITE}, §V.A, eq. 21 ({_SIMON_COPY})",
    url=_SIMON_URL,
    quote="We now find the restoring force for small displacements in the z direction from one slab on the bottom, "
    "(∂F_i/∂d) z = (∂F_i/∂D) 2z = −(6M²|χ|μ0/(πD⁵)) z. (21) For the case of a magnet centered between two slabs "
    "of diamagnetic material, the restoring force is doubled.",
)
_TABLE = Source(
    cite=f"{_SIMON_CITE}, Table I ({_SIMON_COPY})",
    url=_SIMON_URL,
    quote="Table I. Values of the dimensionless susceptibility χ in SI units for some diamagnetic materials. … "
    "Material −χ (×10⁻⁶): Water 8.8; Gold 34; Bismuth metal 170; Graphite rod 160; Pyrolytic graphite ⊥ 450; "
    "Pyrolytic graphite ∥ 85",
)
_ENERGY = Source(
    cite=f"{_SIMON_CITE}, §IV, eqs. 4, 12 and 13 ({_SIMON_COPY})",
    url=_SIMON_URL,
    quote="The potential energy U of a floating magnet with dipole moment M in the field of the lifter magnet is "
    "U = −M·B + mgz = −MB + mgz, (4) where mgz is the gravitational energy. The magnet will align with the local "
    "field direction because of magnetic torques and therefore the energy is only dependent on the magnitude of the "
    "magnetic field, not any field components. … The magnetic field gradient balances the force of gravity "
    "B′ = mg/M. (12) The conditions for vertical and horizontal stability are K_v ≡ C_z − ½MB″ > 0 (vertical "
    "stability), (13)",
)
_LIFTER = Source(
    cite=f"{_SIMON_CITE}, §V.D, eq. 34 ({_SIMON_COPY})",
    url=_SIMON_URL,
    quote="A better approximation for the field B_L from a simple cylindrical lifter magnet of length l_L and radius "
    "R_L at a distance H from the bottom of the magnet is B_L = (B_Lr/2)[(H + l_L)/√((H + l_L)² + R_L²) − "
    "H/√(H² + R_L²)], (34) where B_Lr is the remanent or residual flux density of the permanent magnet material. … "
    "The ring magnet has an additional equal but opposite surface current at the inner diameter, which can be "
    "represented by a second equation of form (34).",
)
_BOUNCE = Source(
    cite=f"{_SIMON_CITE}, §VI, eq. 46 ({_SIMON_COPY})",
    url=_SIMON_URL,
    quote="Oscillation frequency. When the vertical stability conditions [Eq. (13)] are met, there is an "
    "approximately quadratic vertical potential well with vertical oscillation frequency "
    "ν = (1/2π)√{(1/m)(−2 ∂F/∂d − MB″)}. (46)",
)
_EARNSHAW = Source(
    cite=f"{_SIMON_CITE}, §II and §IV, eqs. 13–14 ({_SIMON_COPY})",
    url=_SIMON_URL,
    quote="Earnshaw discovered something simple and profound. Particles in the ether could have no stable "
    "equilibrium position if they interacted by any type or combination of 1/r² forces. … We know from Earnshaw’s "
    "theorem that if we place a magnet in the field of a fixed lifter magnet where the magnetic force balances "
    "gravity and it is stable radially, it will be unstable vertically. … Without the diamagnets, setting C_r = 0 "
    "and C_z = 0, we see that if B″ < 0 creating vertical stability, then the magnet is unstable in the horizontal "
    "plane. If the curvature is positive and large enough to create horizontal stability, then the magnet is "
    "unstable vertically.",
)
_THEOREM = Source(
    cite=f"{_BERRY_CITE}, §1",
    url=_BERRY_URL,
    quote="This states that no stationary object made of charges, magnets and masses in a fixed configuration can be "
    "held in stable equilibrium by any combination of static electric, magnetic or gravitational forces, that is, by "
    "any forces derivable from a potential satisfying Laplace’s equation.",
)
_FROG = Source(
    cite=f"{_BERRY_CITE}, §2, eq. 4, and §5, eq. 27",
    url=_BERRY_URL,
    quote="B(z)B′(z) = −μ0ρg/|χ|. (4) Note that this involves only the density of the levitated object, not its "
    "mass. … Most diamagnetic materials have susceptibilities of order χ ≈ −10⁻⁵. For water, χ = −8.8 × 10⁻⁶ (Kaye "
    "and Laby 1973), and using ρ = 1000 kg m⁻³ the equilibrium condition (4) gives the required product of field "
    "and field gradient as B(z)B′(z) = −1400.9 T² m⁻¹. (27)",
)

#: The magnetic constant, N/A² (CODATA 2022), written out again.
_MU0 = 1.25663706127e-6
#: The page's exhibit, typed in again from the page's words: the ring 100 mm
#: across with a 40 mm hole, 20 mm thick, 0.32 T; the cube 5 mm, 1.3 T,
#: 7500 kg/m³; the box 20 mm high inside.
_RING_T, _RING_OUTER_M, _RING_INNER_M, _RING_THICK_M = 0.32, 0.050, 0.020, 0.020
_CUBE_T, _CUBE_KG_M3, _EDGE_M, _BOX_M = 1.3, 7500.0, 0.005, 0.020
#: Table I's −χ: pyrolytic graphite across its layers.
_PYROLYTIC = 450e-6
#: Berry & Geim's water, and the field their eq. 27 prints for it, T²/m.
_WATER_CHI, _WATER_KG_M3, _FROG_T2_M = 8.8e-6, 1000.0, 1400.9
#: The slider's ends, m; the ring height of the bounce's case, m.
_LOWEST_M, _HIGHEST_M, _BOUNCE_RING_M = 0.090, 0.200, 0.115
#: Half-widths of the central differences, m; halvings; golden-section steps.
_NUDGE_M, _BEND_M, _HALVINGS, _GOLDEN_STEPS = 1e-6, 1e-5, 100, 200


def _lifter_t(h: float, radius: float) -> float:
    """Eq. 34: a cylinder of the ring's thickness and remanence, ``h`` below its face."""
    top = h + _RING_THICK_M
    return _RING_T / 2 * (top / math.sqrt(top**2 + radius**2) - h / math.sqrt(h**2 + radius**2))


def _ring_t(h: float) -> float:
    """The ring: the outer cylinder less an opposite one at its hole."""
    return _lifter_t(h, _RING_OUTER_M) - _lifter_t(h, _RING_INNER_M)


def _slope_t_m(h: float) -> float:
    return (_ring_t(h + _NUDGE_M) - _ring_t(h - _NUDGE_M)) / (2 * _NUDGE_M)


def _bend_t_m2(h: float) -> float:
    return (_ring_t(h + _BEND_M) - 2 * _ring_t(h) + _ring_t(h - _BEND_M)) / _BEND_M**2


def _moment() -> float:
    """``M = B_r·V/μ₀`` of the cube."""
    return _CUBE_T * _EDGE_M**3 / _MU0


def _weight_n() -> float:
    return _CUBE_KG_M3 * _EDGE_M**3 * G


def _image_n(a: float, chi: float) -> float:
    """Eq. 20 for one slab: the image ``D = 2a`` from the cube's middle."""
    return 3 * _moment() ** 2 * chi * _MU0 / (4 * math.pi * (2 * a) ** 4)


def _net_n(ring: float, a: float, chi: float) -> float:
    """Up: the ring's pull ``−M·dB/dH`` (eq. 12's balance), the floor's push, less the weight."""
    return -_moment() * _slope_t_m(ring - a) + _image_n(a, chi) - _weight_n()


def _halve(holds, low: float, high: float) -> float:
    for _ in range(_HALVINGS):
        mid = (low + high) / 2
        if holds(mid):
            low = mid
        else:
            high = mid
    return (low + high) / 2


def _lowest(ring: float, chi: float) -> tuple[float, float]:
    """The net force's lowest point between the floor and the lid, by the
    golden section: where it is, m, and what it is, N."""
    a, b = _EDGE_M / 2, _BOX_M - _EDGE_M / 2
    ratio = (math.sqrt(5) - 1) / 2
    for _ in range(_GOLDEN_STEPS):
        c, d = b - ratio * (b - a), a + ratio * (b - a)
        if _net_n(ring, c, chi) < _net_n(ring, d, chi):
            b = d
        else:
            a = c
    at = (a + b) / 2
    return at, _net_n(ring, at, chi)


def _lift_m(chi: float) -> float:
    """The ring's height where the net force on the resting cube turns naught."""
    return _halve(lambda h: _net_n(h, _EDGE_M / 2, chi) > 0, _LOWEST_M, _HIGHEST_M)


def _jump_m(chi: float) -> float:
    """The lowest ring height with a rest: below it the net force's lowest point
    is above naught and nothing holds the cube down."""
    return _halve(lambda h: _lowest(h, chi)[1] > 0, _LOWEST_M, _lift_m(chi) - 1e-9)


def _bounce_hz() -> float:
    """At the ring height 115 mm: the rest by halving below the lowest point,
    ``k = 6μ₀M²|χ|/(πD⁵) − M·B″`` (eq. 21, one slab, in eq. 46's place), ``√(k/m)/2π``."""
    turn, _ = _lowest(_BOUNCE_RING_M, _PYROLYTIC)
    a = _halve(lambda x: _net_n(_BOUNCE_RING_M, x, _PYROLYTIC) > 0, _EDGE_M / 2, turn)
    k = 6 * _moment() ** 2 * _PYROLYTIC * _MU0 / (math.pi * (2 * a) ** 5) - _moment() * _bend_t_m2(_BOUNCE_RING_M - a)
    return math.sqrt(k / (_CUBE_KG_M3 * _EDGE_M**3)) / (2 * math.pi)


def _setting(ring_m: float, floor: str = "pyrolytic") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's cube, the floor, the ring's height."""
    return {"edge_m": _EDGE_M, "floor": floor, "ring_m": ring_m}


_PAGE = engine.Levitator()


CASES: tuple[Case, ...] = (
    Case(
        key="push",
        unit="mN",
        # 3·μ₀·M²·|χ|/(4π·D⁴), M = 1.3 T·(5 mm)³/μ₀ = 0.1293 A·m², D = 5 mm: 3.612 mN.
        expected=lambda: 1000 * _image_n(_EDGE_M / 2, _PYROLYTIC),
        measured=lambda: 1000 * engine.figures(_PAGE, engine.START_RING_M).push_n,
        tolerance=1e-12,
        sources=(_IMAGE, _TABLE),
        setting=_setting(engine.START_RING_M),
    ),
    Case(
        key="lift_off",
        unit="mm",
        expected=lambda: 1000 * _lift_m(_PYROLYTIC),
        measured=lambda: 1000 * engine.window(_PAGE).lift_m,
        # The gradient's central difference over ±1 µm: 2·10⁻¹⁰ of the pull at most.
        tolerance=1e-8,
        sources=(_LIFTER, _ENERGY, _IMAGE, _TABLE),
        derived=True,
        setting=_setting(0.130),
    ),
    Case(
        key="window",
        unit="mm",
        expected=lambda: 1000 * (_lift_m(_PYROLYTIC) - _jump_m(_PYROLYTIC)),
        measured=lambda: 1000 * engine.window(_PAGE).width_m,
        # As above, on a width some eight times smaller than the heights.
        tolerance=1e-7,
        sources=(_LIFTER, _ENERGY, _IMAGE, _SLAB, _TABLE),
        derived=True,
        setting=_setting(0.111),
    ),
    Case(
        key="bounce",
        unit="Hz",
        expected=_bounce_hz,
        measured=lambda: engine.figures(_PAGE, _BOUNCE_RING_M).vertical_hz or 0.0,
        # The curvature's second difference over ±10 µm: some 10⁻⁸ of it.
        tolerance=1e-6,
        sources=(_BOUNCE, _SLAB, _LIFTER, _ENERGY),
        derived=True,
        setting=_setting(_BOUNCE_RING_M),
    ),
    Case(
        key="earnshaw",
        unit="mm",
        # No diamagnet, C_z = 0: wherever the ring holds the cube sideways it cannot hold it up; no window.
        expected=lambda: 0.0,
        measured=lambda: 1000 * engine.window(engine.Levitator(floor="none")).width_m,
        tolerance=1e-12,
        sources=(_EARNSHAW, _THEOREM),
        setting=_setting(0.120, "none"),
    ),
    Case(
        key="frog",
        unit="T²/m",
        expected=lambda: _FROG_T2_M,
        measured=lambda: engine.levitation_product_t2_m(_WATER_KG_M3, _WATER_CHI),
        # Their g of 9.81 m/s² against the standard 9.80665: 3.6·10⁻⁴; the printed 1400.9 rounds 0.4·10⁻⁴ more.
        tolerance=4e-4,
        sources=(_FROG,),
        # A frog is not the page's cube.
        setting={},
    ),
)

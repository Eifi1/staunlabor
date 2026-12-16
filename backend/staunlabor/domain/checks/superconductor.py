"""The floating superconductor, checked: the mirror image's push against the
force between two coaxial dipoles, the heaviest disc that hangs against the
minimum of Kordyuk's frozen-image force, the bounce of Kordyuk's own magnet
against his eq. 8, the warming YBCO takes from liquid nitrogen's 77 K to its
93 K, and the page's floating height and hanging bounce, worked out again.

What is measured is what the page shows (the engine's figures, which the port
``simulate/superconductor.ts`` holds to) or the engine's function it calls.
The expected values are worked out here from the sources' formulas: Kordyuk's
in his own Gaussian units (moments in G·cm³, lengths in cm, forces in dyn),
converted only at the end, so a slip in the engine's SI factors shows; the
magnet's moment, μ₀ and gravity written out again; the balance halved and the
strongest pull found by the golden section here, never by the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import superconductor as engine

_KORDYUK_CITE = (
    "A. A. Kordyuk, “Magnetic levitation for hard superconductors”, Journal of Applied Physics 83, 610–612 (1998)"
)
_KORDYUK_URL = "https://doi.org/10.1063/1.366648"
_IMAGES = Source(
    cite=f"{_KORDYUK_CITE}, p. 610, eqs. 1–2 (read from the author's own copy)",
    url=_KORDYUK_URL,
    quote="To describe the FC behavior of the PM, the advanced mirror image method was applied. … Its distinction "
    "from the usual one, which is applied to the type-I superconductors, is in the using of the frozen PM image that "
    "creates the same magnetic field distribution outside the HTS as the frozen magnetic flux does. … For the PM "
    "with initial position r0 = (x0, y0, z0) and magnetic moment μ0 … the normal magnetic field component on HTS "
    "surface ρ = (x, y, 0) is equal to the same component of its reverse image with r0* = (x0, y0, −z0) and μ0* "
    "(the operation * maps any vector symmetrically about ρ surface) … This image moves with PM to r1* position … "
    "Thus, the interaction between the PM and shielding current can be described by the interaction of the PM with "
    "net field of two images H_im(r) = H(r − r0*, −μ0*) + H(r − r1*, μ1*), (2)",
)
_FORCE = Source(
    cite=f"{_KORDYUK_CITE}, p. 611, eq. 6 (the formula written out; Gaussian units)",
    url=_KORDYUK_URL,
    quote="The exact solutions were obtained for the point magnetic dipole over a flat ideally hard superconductor. … "
    "For the case of the point magnetic dipole, the analytical solution can be obtained. … For example, for "
    "r1 = (x0, y0, z1) and μ∥z F_z(z1) = 6μ²[(2z1)^−4 − (z1 + z0)^−4]. (6) The F_z(z1) dependencies for different "
    "z0 are presented in Fig. 2.",
)
_FREQUENCY = Source(
    cite=f"{_KORDYUK_CITE}, p. 611, eq. 8, Table I and the text after eq. 12 (the formula written out)",
    url=_KORDYUK_URL,
    quote="The elastic properties of PM-HTS system (oscillation frequencies ω and nonlinearities γ) can be obtained "
    "from the expansion of F(δr) on δ = δs/z0 (for any mode s = x, y, z) … ω = ω0[1 + γ(A/z0)²], "
    "ω0 = μ√(k0/(m z0⁵)), … where m is PM mass and A is the PM amplitude. … TABLE I. … μ∥z … z … 3/4 … The "
    "experimental values of resonance frequencies that we obtained for PM over the single domain HTS sample system "
    "(m = 0.021 g, μ = 1.2 G cm³, z0 = 2.5 mm) are in complete agreement with theoretical ones.",
)
_DIPOLES = Source(
    cite="Wikipedia, “Magnetic dipole–dipole interaction”, §In classical magnetostatics (the formula written out)",
    url="https://en.wikipedia.org/wiki/Magnetic_dipole%E2%80%93dipole_interaction",
    quote="If two or more magnets are small enough or sufficiently distant that their shape and size is not important "
    "then both magnets can be modeled as being magnetic dipoles having a magnetic moments m1 and m2. … As an example "
    "the magnetic force for two magnets pointing in the z-direction and aligned on the z-axis and separated by the "
    "distance z is: F(z, m1, m2) = −3μ0m1m2/(2πz⁴), z-direction.",
)
_YBCO = Source(
    cite="Wikipedia, “Yttrium barium copper oxide”, the lead and §History",
    url="https://en.wikipedia.org/wiki/Yttrium_barium_copper_oxide",
    quote="Yttrium barium copper oxide (YBCO) is a family of crystalline chemical compounds that display "
    "high-temperature superconductivity; it includes the first material ever discovered to become superconducting "
    "above the boiling point of liquid nitrogen [77 K (−196.2 °C; −321.1 °F)] at about 93 K (−180.2 °C; −292.3 °F). "
    "… YBCO has a superconducting transition critical temperature (Tc) of 93 K.",
)
_NITROGEN = Source(
    cite="Wikipedia, “Liquid nitrogen”, the lead",
    url="https://en.wikipedia.org/wiki/Liquid_nitrogen",
    quote="Liquid nitrogen (LN2) is nitrogen in a liquid state at low temperature. It has a boiling point of about "
    "−196 °C (−321 °F; 77 K).",
)

#: The magnetic constant, N/A² (CODATA 2022), written out again.
_MU0 = 1.25663706127e-6
#: The page's magnet, typed in again: remanence T, diameter and height m.
_REMANENCE_T, _DIAMETER_M, _HEIGHT_M = 1.3, 0.015, 0.010
#: The page's start: cooled 10 mm from the magnet's face, a disc of 20 g.
_COOLED_GAP_M, _MASS_KG = 0.010, 0.020
#: Kordyuk's own magnet: mass g, moment G·cm³, cooling distance cm; Table I's
#: k₀ for a moment along z, bouncing along z.
_KORDYUK_G, _KORDYUK_EMU, _KORDYUK_CM, _K0 = 0.021, 1.2, 0.25, 3 / 4
#: The sources' temperatures, K.
_CRITICAL_K, _NITROGEN_K = 93.0, 77.0
#: Halvings of the balance's bracket; steps of the golden section; the
#: half-width of the stiffness's difference, m.
_HALVINGS, _GOLDEN_STEPS, _NUDGE_M = 200, 200, 1e-6


def _moment_a_m2() -> float:
    """``μ = B_r·V/μ₀`` of a cylinder ``π·d²/4·h``."""
    return _REMANENCE_T * math.pi * (_DIAMETER_M / 2) ** 2 * _HEIGHT_M / _MU0


def _kordyuk_dyn(emu: float, z_cm: float, z0_cm: float) -> float:
    """Kordyuk's eq. 6 as printed: ``6μ²[(2z₁)^−4 − (z₁ + z₀)^−4]``, dyn."""
    return 6 * emu**2 * ((2 * z_cm) ** -4 - (z_cm + z0_cm) ** -4)


def _force_n(z_m: float, z0_m: float) -> float:
    """Eq. 6 for the page's magnet, from G·cm³ and cm to N (1 A·m² is
    1000 G·cm³, 1 dyn is 10⁻⁵ N)."""
    return _kordyuk_dyn(1000 * _moment_a_m2(), 100 * z_m, 100 * z0_m) * 1e-5


def _cooled_m() -> float:
    """The cooling distance from the magnet's middle, its dipole, to the disc."""
    return _COOLED_GAP_M + _HEIGHT_M / 2


def _balance_m(side: str) -> float:
    """``F(z) = m·g`` floating, ``−m·g`` hanging, halved between the magnet's
    face and ``z₀`` or between ``z₀`` and 1.3 times it, where the force falls."""
    z0, weight = _cooled_m(), _MASS_KG * G
    if side == "above":
        return bisect(lambda z: _force_n(z, z0) > weight, _HEIGHT_M / 2, z0, _HALVINGS)
    return bisect(lambda z: _force_n(z, z0) > -weight, z0, 1.3 * z0, _HALVINGS)


def _dipoles_n() -> float:
    """The mirror image, reversed, ``2z`` away: ``3μ₀μ²/(2π(2z)⁴)``, N."""
    z = _balance_m("above")
    return 3 * _MU0 * _moment_a_m2() ** 2 / (2 * math.pi * (2 * z) ** 4)


def _heaviest_g() -> float:
    """The strongest pull of eq. 6 for ``z > z₀``, by the golden section,
    over ``g``: the heaviest disc that hangs, g."""
    z0 = _cooled_m()
    a, b = z0, 3 * z0
    ratio = (math.sqrt(5) - 1) / 2
    for _ in range(_GOLDEN_STEPS):
        c, d = b - ratio * (b - a), a + ratio * (b - a)
        if _force_n(c, z0) < _force_n(d, z0):
            b = d
        else:
            a = c
    return -_force_n((a + b) / 2, z0) / G * 1000


def _kordyuk_hz() -> float:
    """Eq. 8 for his own magnet in his units: ``ω₀ = μ·√(k₀/(m·z₀⁵))``, Hz."""
    return _KORDYUK_EMU * math.sqrt(_K0 / (_KORDYUK_G * _KORDYUK_CM**5)) / (2 * math.pi)


def _engine_kordyuk_hz() -> float:
    """The engine's bounce for his magnet at his cooling distance, in SI."""
    z0 = _KORDYUK_CM / 100
    k = engine.stiffness_n_m(_KORDYUK_EMU / 1000, z0, z0)
    return engine.bounce_hz(k, _KORDYUK_G / 1000)


def _floating_mm() -> float:
    """The gap at rest above the magnet, mm."""
    return (_balance_m("above") - _HEIGHT_M / 2) * 1000


def _hanging_hz() -> float:
    """The bounce hanging: ``k = −dF/dz`` by a difference over ±1 µm, ``√(k/m)/2π``."""
    z, z0 = _balance_m("below"), _cooled_m()
    k = -(_force_n(z + _NUDGE_M, z0) - _force_n(z - _NUDGE_M, z0)) / (2 * _NUDGE_M)
    return math.sqrt(k / _MASS_KG) / (2 * math.pi)


def _setting(side: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the start, floating or hanging."""
    return {"cooling_gap_m": _COOLED_GAP_M, "mass_kg": _MASS_KG, "side": side, "temperature_k": _NITROGEN_K}


def _shown(side: str) -> engine.SuperconductorFigures:
    return engine.figures(engine.Setup(_COOLED_GAP_M, _MASS_KG, side, _NITROGEN_K))


def _page(value: float | None) -> float:
    if value is None:
        raise ValueError("the page's start holds the disc, floating and hanging")
    return value


CASES: tuple[Case, ...] = (
    Case(
        key="dipoles",
        unit="N",
        expected=_dipoles_n,
        measured=lambda: _page(_shown("above").push_n),
        # Two halvings of a bracket to their last bits.
        tolerance=1e-9,
        sources=(_DIPOLES, _IMAGES),
        setting=_setting("above"),
    ),
    Case(
        key="hold",
        unit="g",
        expected=_heaviest_g,
        measured=lambda: 1000 * _shown("below").heaviest_kg,
        # Gaussian units take μ₀/4π as 10⁻⁷ exactly, CODATA 2022 as 1.3 · 10⁻¹⁰ less.
        tolerance=1e-9,
        sources=(_FORCE, _IMAGES),
        derived=True,
        setting=_setting("below"),
    ),
    Case(
        key="frequency",
        unit="Hz",
        expected=_kordyuk_hz,
        measured=_engine_kordyuk_hz,
        tolerance=1e-9,
        sources=(_FREQUENCY, _FORCE),
        # His magnet of 0.021 g is not the page's.
        setting={},
    ),
    Case(
        key="cold",
        unit="K",
        expected=lambda: _CRITICAL_K - _NITROGEN_K,
        measured=lambda: _shown("above").margin_k,
        tolerance=1e-12,
        sources=(_YBCO, _NITROGEN),
        setting=_setting("above"),
    ),
    Case(
        key="floating",
        unit="mm",
        expected=_floating_mm,
        measured=lambda: 1000 * _page(_shown("above").gap_m),
        tolerance=1e-9,
        sources=(_FORCE, _DIPOLES),
        derived=True,
        setting=_setting("above"),
    ),
    Case(
        key="bounce",
        unit="Hz",
        expected=_hanging_hz,
        measured=lambda: _page(_shown("below").frequency_hz),
        # The difference's error, (1 µm)² times the force's third derivative.
        tolerance=1e-7,
        sources=(_FORCE, _FREQUENCY),
        derived=True,
        setting=_setting("below"),
    ),
)

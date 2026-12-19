"""Floating in sound, checked: the beads' spacing at TinyLev's 40 kHz and 25 °C,
against half the wavelength of Wikipedia's speed of sound (TinyLev's "8.65 mm
at 25 °C"); the pressure a water drop needs at 20 kHz, against Andrade, Pérez
and Adamowski's eq. 37 and their "≈2460 Pa"; the sound's strongest push on the
page's foam bead, against Gor'kov's potential as Bruus writes it (eq. 27–28),
differentiated by hand; a water drop's sag under its node and a silica bead's
trembling, against the review's spring (eq. 40 and 41); and, derived, the sag
at the least level that carries a bead: an eighth of a wavelength.

The task's references held. Gor'kov's paper (*Soviet Physics Doklady* 6, 773,
1962) was not read: it is named as Bruus names it ("a short paper by Gorkov"),
whose tutorial (*Lab Chip* 12, 1014, 2012) derives the potential "filling in
the details originally left out", read from the author's copy. Andrade, Pérez
and Adamowski (*Braz. J. Phys.* 48, 190, 2018) were read from the copy in the
University of São Paulo's repository, TinyLev (*Rev. Sci. Instrum.* 88,
085105, 2017, CC BY) from a copy of the publisher's PDF.

There is no time loop: the page draws the browser port
(``simulate/acoustic.ts``), held to this engine by ``engine-cases.json``; what
is measured here is the engine's :func:`figures`, the numbers the page shows.
The expected values are the sources' formulas worked by hand, never the
engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import acoustic_levitation as engine

_CITE_TINYLEV = (
    "A. Marzo, A. Barnes, B. W. Drinkwater, “TinyLev: A multi-emitter single-axis acoustic levitator”, "
    "Rev. Sci. Instrum. 88, 085105 (2017)"
)
_URL_TINYLEV = "https://doi.org/10.1063/1.4989995"
_CITE_REVIEW = (
    "M. A. B. Andrade, N. Pérez, J. C. Adamowski, “Review of Progress in Acoustic Levitation”, "
    "Braz. J. Phys. 48, 190–213 (2018), §2.5"
)
_URL_REVIEW = "https://doi.org/10.1007/s13538-017-0552-6"
_CITE_BRUUS = "H. Bruus, “Acoustofluidics 7: The acoustic radiation force on small particles”, Lab Chip 12, 1014 (2012)"
_URL_BRUUS = "https://doi.org/10.1039/c2lc21068a"

_TINYLEV = Source(
    cite=f"{_CITE_TINYLEV}, §Design, Transducers",
    url=_URL_TINYLEV,
    quote="Most of the commercially available transducers operate at 40 kHz. Airborne acoustic waves at that "
    "frequency have a wavelength of 8.65 mm at 25 °C which allows the levitation of samples of up to ≈4 mm "
    "(half-wavelength).",
)
_STANDING = Source(
    cite=f"{_CITE_TINYLEV}, §Introduction",
    url=_URL_TINYLEV,
    quote="Both resonant and non-resonant levitators are driven with a sinusoidal excitation signal to generate a "
    "standing wave between their elements; this standing wave will trap particles at its nodes.",
)
_NODES = Source(
    cite=f"{_CITE_REVIEW}, p. 195",
    url=_URL_REVIEW,
    quote="In the absence of gravity, the sphere should levitate at the positions where the acoustic pressure is "
    "zero, i.e., at zn = (nλ/2 + λ/4), with n = 0, 1, 2,…. However, due to the action of the gravity acceleration "
    "(g), the equilibrium is reached when the object levitates slightly below the acoustic pressure node, at a "
    "distance Δz from the node (see Fig. 2).",
)
_SPEED = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air and §Tables",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="c_air = √(γ · R_* · T) … R = 8.314 462 618 153 24 J/(mol·K), M_air = 0.028 964 7 kg/mol, R_* ≈ "
    "287.055 …, γ = 1.4000 (Ideal diatomic gas) … T25 is 298.15 K (= 25 °C = 77 °F), giving a value of 346.1 m/s",
)
_DENSITY = Source(
    cite="Wikipedia, “Density of air”, §Dry air",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="The density of dry air can be calculated using the ideal gas law, expressed as a function of "
    "temperature and pressure: … ρ = pM/(RT)",
)
_MINIMUM = Source(
    cite=f"{_CITE_REVIEW}, eq. 37, p. 195",
    url=_URL_REVIEW,
    quote="By considering that levitation is possible when the maximum value of Frad is higher than the gravity "
    "force, we obtain p0min = √(6ρ0c0²mg/(5πR³k)) = √(8ρ0ρpc0²g/(5k)) (37) which is the minimum acoustic pressure "
    "amplitude required to levitate a sphere of density (ρp). … Considering a hypothetical standing wave acoustic "
    "levitator operating at a frequency of 20 kHz in air (c0 = 343 m/s and ρ0 = 1.2 kg/m3), the minimum acoustic "
    "pressure amplitude required to levitate a small sphere of density ρp = 1000 kg/m3 in the Earth’s environment "
    "(g = 9.8 m/s2) is, according to Eq. (37), p0min ≈2460 Pa.",
)
_GORKOV = Source(
    cite=f"{_CITE_BRUUS}, §III.E, eq. 27",
    url=_URL_BRUUS,
    quote="In summary, the resulting radiation force Frad on a small, spherical particle (a ≪ λ) in an inviscid "
    "fluid is the gradient of an acoustic potential Urad, Frad = −∇Urad, (27a) Urad = (4π/3)a³[f1 (1/2)κ0⟨p²in⟩ − "
    "f2 (3/4)ρ0⟨v²in⟩], (27b) f1(κ̃) = 1 − κ̃, with κ̃ = κp/κ0, (27c) f2(ρ̃) = 2(ρ̃ − 1)/(2ρ̃ + 1), with "
    "ρ̃ = ρp/ρ0. (27d)",
)
_PLANE = Source(
    cite=f"{_CITE_BRUUS}, §IV, eq. 28 and 30",
    url=_URL_BRUUS,
    quote="Our prime example of the acoustic radiation force is the 1D planar standing λ/2-wave, p1(z) = "
    "pacos(kz) … pin(z,t) = pacos(kz)sin(ωt), (28b) … vin(z,t) = −(pa/(ρ0c0)) sin(kz)cos(ωt)ez … Frad_z = "
    "−∂zUrad = 4πΦ(κ̃,ρ̃)ka³Eacsin(2kz), (30a) Eac = pa²/(4ρ0c0²) … The factor sin(2kz) makes the radiation "
    "force period doubled and phase shifted relative to the pressure wave pacos(kz).",
)
_SPRING = Source(
    cite=f"{_CITE_REVIEW}, eq. 38–40, pp. 195–196",
    url=_URL_REVIEW,
    quote="for small displacements from the pressure nodes, the radiation force can be described by Frad = −K(z − "
    "zn) (38) … K = d²U/dz² = 5πR³k²p0²/(3ρ0c0²) (39) … the distance between the sphere levitation position and "
    "the pressure node position, which is denoted by Δz = zn − z in Fig. 2. Therefore, by combining Eqs. (36), "
    "(38), and (39), we find Δz = mg/K = 4ρ0ρpc0²g/(5k²p0²) (40) which is valid for small displacements in "
    "relation to the pressure node.",
)
_TREMBLE = Source(
    cite=f"{_CITE_REVIEW}, eq. 41, p. 196",
    url=_URL_REVIEW,
    quote="When a levitating object is perturbed by an external force, it oscillates around the pressure node. "
    "Neglecting damping, this motion can be described by a simple harmonic oscillator, in which the natural "
    "angular frequency (Ω) of the sphere oscillation can be calculated by Ω = √(K/m) = √(5k²p0²/(4ρ0ρpc0²)) (41) "
    "which shows that the frequency of the sphere oscillation is proportional to the acoustic pressure amplitude.",
)

#: The sources' numbers, written out again by hand, not taken from the engine:
#: Wikipedia's gas constant, the air's molar mass and γ, the air's pressure,
#: standard gravity and the reference sound pressure.
_R = 8.31446261815324
_M = 0.0289647
_GAMMA = 1.4
_P_AIR = 101_325.0
_G = 9.80665
_P_REF = 20e-6
#: The beads: expanded polystyrene at 21.5 kg/m³; TinyLev's water and fused silica.
_FOAM = 21.5
_WATER = 1000.0
_SILICA = 2200.0


def _c(temp_c: float) -> float:
    """``c = √(γ·R·T/M)``, Wikipedia's speed of sound in dry air."""
    return math.sqrt(_GAMMA * _R * (temp_c + 273.15) / _M)


def _rho(temp_c: float) -> float:
    """``ρ = p·M/(R·T)``, Wikipedia's density of dry air."""
    return _P_AIR * _M / (_R * (temp_c + 273.15))


def _amplitude(level: float) -> float:
    """The amplitude at the loud places: ``√2`` times the rms of the level ``L``, re 20 µPa."""
    return math.sqrt(2) * _P_REF * 10 ** (level / 20)


def _k(frequency: float, temp_c: float) -> float:
    return 2 * math.pi * frequency / _c(temp_c)


def _gorkov(z: float, density: float, diameter: float, level: float, temp_c: float, frequency: float) -> float:
    """Bruus's eq. 27b in the plane wave of his eq. 28: ``⟨p²⟩ = pa²cos²(kz)/2``,
    ``⟨v²⟩ = (pa/(ρ0c0))²sin²(kz)/2``, ``κ0 = 1/(ρ0c0²)``, a stiff bead (``κ̃ = 0``)."""
    rho, c, k, pa = _rho(temp_c), _c(temp_c), _k(frequency, temp_c), _amplitude(level)
    ratio = density / rho
    f1, f2 = 1.0, 2 * (ratio - 1) / (2 * ratio + 1)
    p2 = pa**2 * math.cos(k * z) ** 2 / 2
    v2 = (pa / (rho * c)) ** 2 * math.sin(k * z) ** 2 / 2
    return 4 * math.pi / 3 * (diameter / 2) ** 3 * (f1 * p2 / (2 * rho * c**2) - f2 * 3 / 4 * rho * v2)


def _push_by_hand() -> float:
    """``−dU/dz`` where it is strongest, an eighth of a wavelength under the node
    at ``λ/4`` (``kz = π/4``), by a central difference of Bruus's potential."""
    k = _k(40_000.0, 20.0)
    z, h = math.pi / 4 / k, 1e-7 / k

    def u(at: float) -> float:
        return _gorkov(at, _FOAM, 0.001, 150.0, 20.0, 40_000.0)

    return -(u(z + h) - u(z - h)) / (2 * h)


def _least_db() -> float:
    """The least level that carries the page's foam bead, by hand: the review's
    eq. 37 with Bruus's contrast ``Φ = 1/3 + f₂/2`` for the 5/6 and the bead's
    weight less the air it pushes aside."""
    rho, c, k = _rho(20.0), _c(20.0), _k(40_000.0, 20.0)
    ratio = _FOAM / rho
    contrast = 1 / 3 + (ratio - 1) / (2 * ratio + 1)
    least = math.sqrt(4 * (_FOAM - rho) * _G * rho * c**2 / (3 * contrast * k))
    return 20 * math.log10(least / (math.sqrt(2) * _P_REF))


#: A millionth of a decibel over the least level, so the bead still floats.
_EDGE_DB = _least_db() + 1e-6


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's levitator (40 kHz, 150 dB, a
    foam bead of 1 mm, the air at 20 °C) and what the case changes."""
    out: dict[str, float | str] = {
        "frequency_hz": 40_000.0,
        "level_db": 150.0,
        "diameter_m": 0.001,
        "material": "eps",
        "temp_c": 20.0,
    }
    out.update(values)
    return out


def _figures(**values: float | str) -> engine.AcousticFigures:
    """The engine's figures for the page's levitator with what the case changes."""
    s = _setting(**values)
    lev = engine.Levitator(
        frequency_hz=float(s["frequency_hz"]),
        level_db=float(s["level_db"]),
        diameter_m=float(s["diameter_m"]),
        material=str(s["material"]),
        temp_c=float(s["temp_c"]),
    )
    return engine.figures(lev)


CASES: tuple[Case, ...] = (
    Case(
        key="spacing",
        unit="m",
        # 346.15 m/s / (2 · 40 kHz) = 4.327 mm: half TinyLev's 8.65 mm.
        expected=lambda: _c(25.0) / (2 * 40_000.0),
        measured=lambda: (lambda b: b[1] - b[0])(_figures(temp_c=25.0).beads_m),
        # The same quotient by another hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_TINYLEV, _STANDING, _NODES, _SPEED),
        setting=_setting(temp_c=25.0),
    ),
    Case(
        key="review",
        unit="Pa",
        # √(8·1.204·1000·343.23²·9.807/(5·366.2)) = 2465.7 Pa; with the review's own air 2458 Pa, its ≈2460 Pa.
        expected=lambda: math.sqrt(8 * _rho(20.0) * _WATER * _c(20.0) ** 2 * _G / (5 * _k(20_000.0, 20.0))),
        measured=lambda: _figures(frequency_hz=20_000.0, material="water").threshold_pa,
        # The review's sphere is dense (f₂ = 1) and has no lift from the air; for water each
        # moves the pressure by six ten-thousandths, the one up, the other down: 6·10⁻⁵ is left.
        tolerance=1e-3,
        sources=(_MINIMUM, _SPEED, _DENSITY),
        setting=_setting(frequency_hz=20_000.0, material="water"),
    ),
    Case(
        key="push",
        unit="N",
        # Bruus's potential for the foam bead, differentiated where it is steepest: 1.285 µN.
        expected=_push_by_hand,
        measured=lambda: _figures().most_push_n,
        # A central difference over a ten-millionth of a radian: its error is far smaller.
        tolerance=1e-6,
        sources=(_GORKOV, _PLANE, _SPEED, _DENSITY),
        setting=_setting(),
    ),
    Case(
        key="sag",
        unit="m",
        # 4·1.204·1000·343.23²·9.807/(5·732.2²·8944²) = 25.9 µm under the node.
        expected=lambda: (
            4 * _rho(20.0) * _WATER * _c(20.0) ** 2 * _G / (5 * _k(40_000.0, 20.0) ** 2 * _amplitude(170.0) ** 2)
        ),
        measured=lambda: _figures(material="water", level_db=170.0).sag_m or 0.0,
        # The review's spring holds for a small sag; the page's arcsine adds a sixth of the
        # weight's share squared, 2.4·10⁻⁴, its contrast and the air's lift a thousandth each,
        # which nearly cancel.
        tolerance=1e-3,
        sources=(_SPRING, _NODES),
        setting=_setting(material="water", level_db=170.0),
    ),
    Case(
        key="tremble",
        unit="Hz",
        # √(5·732.2²·8944²/(4·1.204·2200·343.23²))/2π = 66.0 Hz.
        expected=lambda: (
            math.sqrt(5 * _k(40_000.0, 20.0) ** 2 * _amplitude(170.0) ** 2 / (4 * _rho(20.0) * _SILICA * _c(20.0) ** 2))
            / (2 * math.pi)
        ),
        measured=lambda: _figures(material="silica", level_db=170.0).trap_hz or 0.0,
        # The review's spring is the one at the node; the page's bead hangs 57 µm under it,
        # where the spring is softer by the cosine of 2kδ, 0.35 %, its frequency by half that;
        # its contrast takes 0.03 % more.
        tolerance=5e-3,
        sources=(_TREMBLE, _SPRING),
        setting=_setting(material="silica", level_db=170.0),
    ),
    Case(
        key="edge",
        unit="m",
        # λ/8 = 343.23 m/s / (8 · 40 kHz) = 1.073 mm.
        expected=lambda: _c(20.0) / (8 * 40_000.0),
        measured=lambda: _figures(level_db=_EDGE_DB).sag_m or 0.0,
        # A millionth of a decibel over the least level: the arcsine is short of π/2 by
        # √(2·2.3·10⁻⁷), which shortens the sag by 4.3·10⁻⁴.
        tolerance=1e-3,
        sources=(_PLANE, _NODES),
        derived=True,
        setting=_setting(level_db=_EDGE_DB),
    ),
)

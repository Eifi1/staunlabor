"""The bucket radio, checked: the pin's tip alone at 440 Hz against a monopole's
power (Soares & Debut) and the sound power level (Wikipedia); the bucket's
bottom in a wall at ``ka = 1`` against Aarts' piston, ``1 − J₁(2)``, by
Bessel's series; the same bottom with its lid on against Aarts' pipe, a
radiator into the full space, which the model's half of the piston meets
only roughly there; a plate oscillating in the open at 50 Hz against Mellow
and Kärkkäinen's disc as Soares & Debut give it; the open bucket against its
lid at 100 Hz, two opposite monopoles averaged over every direction by
quadrature (derived); and the closed bucket over the pin at 50 Hz, the fourth
power of the diameters' ratio (derived).

The task's reference, Kinsler, Frey, Coppens & Sanders' *Fundamentals of
Acoustics*, was not read: its formula for the piston in a wall and its low
end are quoted from Aarts (2026), who gives the piston beside the pipe, and
the monopole and the disc in free space from Soares & Debut (2023).

There is no time loop: the page draws the browser port
(``simulate/bucket.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`figures`, the numbers the page shows.
The expected values are the sources' formulas worked by hand, never the
engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bucket_radio as engine

_URL_PIPE = "https://arxiv.org/abs/2612.01816"
_CITE_PIPE = (
    "R. M. Aarts, “Sound radiation from an unflanged circular pipe: full-range approximations, benchmarks "
    "and comparison with other radiators”, arXiv:2612.01816 (2026), §VI"
)
_URL_LADDER = "https://arxiv.org/abs/2610.20371"
_URL_DISC = "https://arxiv.org/abs/2403.13401"
_CITE_DISC = (
    "F. Soares, V. Debut, “On the radiation from unbaffled pistons and their dipole equivalent”, Tecniacústica 2023"
)

_PISTON = Source(
    cite=f"{_CITE_PIPE}, Eq. (15) (the formula as typeset)",
    url=_URL_PIPE,
    quote="The first is the rigid circular piston of the same radius in an infinite baffle, which radiates into a "
    "half space … For the piston Zp/ρc = 1 − J1(2ka)/ka − i H1(2ka)/ka, (15) with H1 the Struve function",
)
_AT_ONE = Source(
    cite=_CITE_PIPE,
    url=_URL_PIPE,
    quote="The resistances approach 1 for all three, but the pipe and the cap follow each other closely (largest "
    "difference of Z/ρc 0.11, against 0.24 between pipe and piston), for example at ka = 1 with Z/ρc = 0.238 − "
    "0.558 i (pipe), 0.316 − 0.575 i (cap) and 0.423 − 0.647 i (piston).",
)
_HALF = Source(
    cite=f"{_CITE_PIPE}, Eqs. (17), (18)",
    url=_URL_PIPE,
    quote="Z/ρc ≈ ¼(ka)² − i ka ℓ0/a, ℓ0/a = 0.6127, (17) Zp/ρc ≈ ½(ka)² − i ka ℓp/a, ℓp/a = 8/(3π) = 0.849, (18) … "
    "The resistance of the pipe is half that of the piston, because the pipe radiates into the full space and "
    "the piston into a half space only; the cap radiates into the full space as well and has the same "
    "low-frequency resistance as the pipe within 4%.",
)
_LADDER = Source(
    cite="R. M. Aarts, “Continued fractions and passive ladder networks for acoustic impedances: the baffled "
    "piston and the horn”, arXiv:2610.20371 (2026), §7, after Eq. (17)",
    url=_URL_LADDER,
    quote="The first term is the radiation mass M0 = 8/3π (physically 8ρ0a³/3); the second gives the radiation "
    "resistance ½(ka)².",
)
_MONOPOLE = Source(
    cite=f"{_CITE_DISC}, §1.1, Eqs. (1)–(4) (arXiv:2403.13401)",
    url=_URL_DISC,
    quote="A monopole source, with harmonically varying source strength q(t) = Re(Qe^iωt), generates a pressure "
    "field given by [1] p(r,t) = Q/(4πr) e^i(ωt−kr) (1) where k = ω/c, c is the speed of sound and r is the "
    "distance between the monopole and the observation point. The total radiated sound power is given by "
    "Π = (1/ρc)(|Q|²/8π) (2) where ρ is the fluid density. If we consider a baffled piston of area S, vibrating "
    "vertically with velocity u(t) = Ue^iωt, the equivalent monopole strength is given simply by Q = iωρSU (3) "
    "The radiated power of such piston is then given by Π = 2(1/ρc)(|Q|²/8π) = k²ρcS²U²/4π (4) where a factor of "
    "2 is considered to account for the effect of the baffle.",
)
_PAIR = Source(
    cite=f"{_CITE_DISC}, §1.2.1 (arXiv:2403.13401)",
    url=_URL_DISC,
    quote="A dipole can also be described by a pair of nearby monopoles radiating in phase opposition, separated "
    "by a small distance d. In this analogy, the pair of monopoles is equivalent to a dipole source provided that "
    "d ≪ λ",
)
_DISC = Source(
    cite=f"{_CITE_DISC}, Appendix A.1, Eqs. (13), (14), after Mellow and Kärkkäinen (J. Acoust. Soc. Am., 2005)",
    url=_URL_DISC,
    quote="At low frequencies, the radiation impedance of a rigid disk in free-space is given by [3] "
    "Z_R = 2ρcS((8/27π²)(ka)⁴ + i(4/3π)(ka)) (13) and the radiated power is retrieved by "
    "Π = ½Re(Z)U² = (ka)⁴ρcS(8/27π²)U² (14)",
)
_SERIES = Source(
    cite="Wikipedia, “Bessel function”, §Bessel functions of the first kind",
    url="https://en.wikipedia.org/wiki/Bessel_function",
    quote="J_α(x) = Σ_{m=0}^∞ (−1)^m/(m! Γ(m+α+1)) (x/2)^(2m+α), where Γ(z) is the gamma function",
)
_POWER_LEVEL = Source(
    cite="Wikipedia, “Sound power”, §Sound power level",
    url="https://en.wikipedia.org/wiki/Sound_power",
    quote="P0 = 1 pW. … The generic calculation of sound power from sound pressure is as follows: "
    "L_W = L_p + 10 log10(A_S/A_0) dB, where A_S defines the area of a surface that wholly encompasses the source.",
)
_SOUND_SPEED = Source(
    cite="Wikipedia, “Speed of sound”, lead",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="At 20 °C (68 °F), the speed of sound in air is about 343 m/s",
)
_DENSITY = Source(
    cite="Wikipedia, “Density of air”, lead",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="At 20 °C and 101.325 kPa, dry air has a density of 1.2041 kg/m³.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_C = 343.0
_RHO = 1.2041
_PIN_M = 0.003
_BUCKET_M = 0.24
_BUCKET_DEEP_M = 0.25
_SPEED = 0.002
#: The pipe's and the cap's resistance at ka = 1, as Aarts prints them.
_PIPE_AT_ONE = 0.238
_CAP_AT_ONE = 0.316
#: Rings of the far field's average over every direction.
_RINGS = 20_000


def _j1_series(x: float) -> float:
    """``J₁(x)`` from the source's series, 30 terms."""
    return sum((-1) ** m / (math.factorial(m) * math.factorial(m + 1)) * (x / 2) ** (2 * m + 1) for m in range(30))


def _pair_over_one(kd: float) -> float:
    """Two monopoles of opposite sign ``d`` apart over one alone, far off:
    ``|1 − e^(i·kd·cos θ)|²`` averaged over the sphere, ``½·∫₀^π … sin θ dθ``,
    by the midpoint rule in rings."""
    step = math.pi / _RINGS
    total = 0.0
    for j in range(_RINGS):
        theta = (j + 0.5) * step
        total += (2 - 2 * math.cos(kd * math.cos(theta))) * math.sin(theta) * step
    return total / 2


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the bucket on the pin, open, at the
    pin's 2 mm/s and 440 Hz, and what the case changes."""
    out: dict[str, float | str] = {
        "on": "yes",
        "bottom_d_m": _BUCKET_M,
        "depth_m": _BUCKET_DEEP_M,
        "lid": "off",
        "speed_m_s": _SPEED,
        "hz": 440.0,
    }
    out.update(values)
    return out


#: The bucket's bottom at ka = 1: 343/(2π·0.12 m) = 454.9 Hz.
_KA_ONE_HZ = _C / (2 * math.pi * _BUCKET_M / 2)
_BUCKET = engine.Radio()
_CLOSED = engine.Radio(lid=True)
_PLATE = engine.Radio(bottom_d_m=0.04, depth_m=0.0)


def _pin_db() -> float:
    """The pin's tip at 440 Hz in the open, a monopole with ``Q = iωρSU``:
    ``Π = |Q|²/(8πρc)``, and its level on a sphere of 1 m."""
    omega = 2 * math.pi * 440.0
    area = math.pi * (_PIN_M / 2) ** 2
    q = omega * _RHO * area * _SPEED
    power = q * q / (8 * math.pi * _RHO * _C)
    return 10 * math.log10(power / 1e-12) - 10 * math.log10(4 * math.pi)


def _disc_resistance() -> float:
    """The source's ``Π = (ka)⁴·ρcS·(8/27π²)·U²`` over ``½·ρcS·U²``, for the plate
    4 cm across at 50 Hz."""
    ka = 2 * math.pi * 50.0 / _C * 0.02
    return 2 * 8 / (27 * math.pi**2) * ka**4


def _two_sources_db() -> float:
    """The open bucket over the same with its lid at 100 Hz, in decibels: the
    pair over one monopole, the path the depth and the plate's own edge."""
    path = _BUCKET_DEEP_M + 8 / (3 * math.pi) * _BUCKET_M / 2
    kd = 2 * math.pi * 100.0 / _C * path
    return 10 * math.log10(_pair_over_one(kd))


CASES: tuple[Case, ...] = (
    Case(
        key="pin",
        unit="dB",
        # ω²ρS²U²/(8πc) = 2.13·10⁻¹³ W: 10·log₁₀(0.213) − 10·log₁₀(4π) = −6.71 − 10.99 = −17.70 dB.
        expected=_pin_db,
        measured=lambda: engine.figures(_BUCKET, 440.0).pin_db,
        # The model's half piston below the monopole by (ka)²/6 = 2.4·10⁻⁵ of the power: 10⁻⁴ dB.
        tolerance=1e-4,
        sources=(_MONOPOLE, _HALF, _POWER_LEVEL, _SOUND_SPEED, _DENSITY),
        setting=_setting(on="no"),
    ),
    Case(
        key="ka_one",
        unit="",
        # 1 − J₁(2)/1 = 1 − 0.5767248 = 0.4232752: Aarts' 0.423.
        expected=lambda: 1 - _j1_series(2.0),
        measured=lambda: engine.figures(_BUCKET, _KA_ONE_HZ).wall_resistance,
        # Bessel's integral against his series: rounding only.
        tolerance=1e-12,
        sources=(_PISTON, _AT_ONE, _SERIES),
        setting=_setting(hz=_KA_ONE_HZ, lid="on"),
    ),
    Case(
        key="closed_face",
        unit="",
        # Aarts' pipe at ka = 1: 0.238; the model's half of the piston, 0.2116, is 11 % under it.
        expected=lambda: _PIPE_AT_ONE,
        measured=lambda: engine.figures(_CLOSED, _KA_ONE_HZ).vessel_resistance,
        # As far as his cap is above his pipe there, two radiators into the full space: 33 %.
        tolerance=_CAP_AT_ONE / _PIPE_AT_ONE - 1,
        sources=(_AT_ONE, _HALF),
        setting=_setting(hz=_KA_ONE_HZ, lid="on"),
    ),
    Case(
        key="free_disc",
        unit="",
        # (16/27π²)·(ka)⁴ at ka = 0.01832: 6.76·10⁻⁹.
        expected=_disc_resistance,
        measured=lambda: engine.figures(_PLATE, 50.0).vessel_resistance,
        # The formula holds for ka ≪ 1; its next terms, of the order (ka)² = 3.4·10⁻⁴, are allowed for: 10⁻³.
        tolerance=1e-3,
        sources=(_DISC, _PAIR),
        setting=_setting(bottom_d_m=0.04, depth_m=0.0, hz=50.0),
    ),
    Case(
        key="two_sources",
        unit="dB",
        # kd = 0.6445: the pair gives 0.1356 of one alone, −8.68 dB.
        expected=_two_sources_db,
        measured=lambda: (lambda f: f.open_db - f.closed_db)(engine.figures(_BUCKET, 100.0)),
        # 20 000 rings against the closed form: the midpoint rule's error only.
        tolerance=1e-8,
        sources=(_MONOPOLE, _PAIR, _DISC),
        derived=True,
        setting=_setting(hz=100.0),
    ),
    Case(
        key="low_gain",
        unit="dB",
        # 40·log₁₀(240 mm/3 mm) = 76.12 dB: 80 times across, 6400 times the area, 6400² the power.
        expected=lambda: 40 * math.log10(_BUCKET_M / _PIN_M),
        measured=lambda: (lambda f: f.vessel_db - f.pin_db)(engine.figures(_CLOSED, 50.0)),
        # At the bottom's ka = 0.11 the series' next term takes (ka)²/6 = 0.2 % of its power, 0.009 dB.
        tolerance=1e-3,
        sources=(_LADDER, _HALF, _MONOPOLE),
        derived=True,
        setting=_setting(hz=50.0, lid="on"),
    ),
)

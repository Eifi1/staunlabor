"""The treasure in the sand (the page ``metaldetector``): a coil sends a pulse into the ground, a piece of metal answers with a current
that dies away, and how long that takes tells a silver coin from a ring-pull, but not a ring-pull from today's franc.

**The device** is a pulse-induction detector: a current ``I`` in a coil of ``N`` turns is switched off, and the same coil listens. English
Wikipedia, "Metal detector", describes it; US patent 8 749 240 has the answer "dominated by the target time constant L/R".

**The find.** The field ``B`` that the coil had at the find vanishes at once. A current springs up in the metal that keeps the field up for a
moment and then dies away; it is a small magnet of the moment ``α·B``. Two shapes:

* a flat **disc** (coin, foil) of radius ``a`` and thickness ``d``, thin enough that the current is the same through the thickness.
  Kötzler, Nakielski, Baumann, Behr, Goerke and Brandt, arXiv:cond-mat/9403091, give the poles ``Λ_n`` and amplitudes ``c_n`` of a disc's
  answer in their Table I; from them the answer is a sum of dying currents with ``τ_n = μ₀·σ·a·d/(2π·Λ_n)`` and the shares
  ``c_n/Λ_n``. At first the disc keeps the whole field out, ``α = 8a³/(3μ₀)`` (A. T. Dorsey, arXiv:cond-mat/9501110, in Gaussian units);
* a closed **ring** (ring-pull, finger ring) of radius ``a`` and cross-section ``s``: one current, ``τ = L/R``, with the inductance of a round
  wire of the same cross-section (Wikipedia, "Inductance"), ``α = π²a⁴/L``.

**Back at the coil.** By reciprocity the coil takes up from the find's magnet as much as it sends there: ``V = (B/I)·|dm/dt|``, so the signal
goes with the square of the field, and far below the coil with the sixth power of the depth. The field beside the axis is the exact one of a
round loop, by complete elliptic integrals.

**What the device makes of it.** It hears a find when the voltage 15 µs after switching off is 5 µV or more, takes the voltage once more
after 40 µs and reckons from both how fast it falls; finds that fall faster than the reader allows are kept silent. The tone's height grows
with that time.

**Assumed**: the coil's 20 turns and 2 A, the two moments, the 5 µV, the tone; the size of ring-pull, ring and foil.

**Left out**: the ground's own answer, iron (which is magnetised as well), a find that lies aslant, the current's way into the thickness, the
time the pulse needs to build up and to end, noise.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The magnetic constant, N/A².
MU0 = 4e-7 * math.pi
#: The finds: a disc or a ring; its radius, m; a disc's thickness, m, or a ring's cross-section, m²; the resistivity, Ω·m.
FINDS: dict[str, tuple[str, float, float, float]] = {
    "silver": ("disc", 0.0116, 0.00155, 2.0e-8),
    "franc": ("disc", 0.0116, 0.00155, 34e-8),
    "pull": ("ring", 0.009, 2.0e-6, 5.6e-8),
    "gold": ("ring", 0.0095, 3.0e-6, 10e-8),
    "foil": ("disc", 0.02, 15e-6, 2.65e-8),
}
#: The poles and amplitudes of a thin disc's answer, all thirty of Table I in arXiv:cond-mat/9403091.
POLES = (
    0.8768551,
    1.8751352,
    2.8725246,
    3.8651025,
    4.8480195,
    5.8147181,
    6.7563510,
    7.6611613,
    8.5126922,
    9.2858252,
    9.9596476,
    10.652940,
    11.565606,
    12.125054,
    12.775746,
    14.355486,
    16.420935,
    19.151031,
    22.823289,
    27.880159,
    35.055186,
    45.625953,
    61.958086,
    88.782297,
    136.54610,
    231.60502,
    454.24227,
    1131.9155,
    4536.2877,
    81104.991,
)
AMPLITUDES = (
    0.6355414,
    0.2334135,
    0.1380313,
    0.0965691,
    0.0734911,
    0.0585680,
    0.0479884,
    0.0397497,
    0.0328696,
    0.0264066,
    0.0218315,
    0.0246335,
    0.0303418,
    0.0000002,
    0.0357576,
    0.0411725,
    0.0468693,
    0.0530710,
    0.0600117,
    0.0679791,
    0.0773592,
    0.0887028,
    0.1028391,
    0.1210893,
    0.1457075,
    0.1808932,
    0.2354904,
    0.3319354,
    0.5494628,
    1.5494668,
)
#: The coil's turns and current, A.
TURNS = 20
CURRENT_A = 2.0
#: When the device listens, µs after switching off, and the least it hears, µV.
EARLY_US = 15.0
LATE_US = 40.0
LEAST_UV = 5.0
#: The tone: its height for a fall in ten microseconds, Hz; it grows with the root of the time.
TONE_HZ = 220.0
#: The sliders' ends: the depth, how far beside the find, the coil's diameter, m, and the shortest fall let through, µs.
DEPTH_M = (0.05, 0.5)
SIDE_M = (-0.5, 0.5)
COIL_M = (0.15, 0.5)
REJECT_US = (0.0, 80.0)


@dataclass(frozen=True)
class Setup:
    #: What lies in the sand.
    find: str = "silver"
    #: How deep under the coil, m.
    depth_m: float = 0.15
    #: How far the coil's middle is beside it, m.
    side_m: float = 0.0
    #: The coil's diameter, m.
    coil_m: float = 0.25
    #: Finds that fall faster than this are kept silent, µs; naught lets all through.
    reject_us: float = 0.0

    def __post_init__(self) -> None:
        if self.find not in FINDS:
            raise ValueError(f"the find is one of {', '.join(FINDS)}")
        bounds = (("depth_m", DEPTH_M), ("side_m", SIDE_M), ("coil_m", COIL_M), ("reject_us", REJECT_US))
        for name, (low, high) in bounds:
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Figures:
    #: The coil's field at the find before switching off, mT, along the coil's axis.
    field_mt: float
    #: The find's magnet right after switching off, µA·m².
    moment_uam2: float
    #: How long the find's slowest current takes to fall to 37 %, µs.
    tau_us: float
    #: The voltage at the two moments, µV.
    early_uv: float
    late_uv: float
    #: The time to fall to 37 % as the device reckons it from the two, µs.
    measured_us: float
    #: Loud enough, slow enough to be let through, and so sounding.
    heard: bool
    passes: bool
    tone_hz: float
    #: How deep the find could lie right under the coil and still be heard, m; naught if never.
    deepest_m: float


def _elliptic(m: float) -> tuple[float, float]:
    """The complete elliptic integrals K and E of the parameter ``m``, by the arithmetic-geometric mean."""
    a, g = 1.0, math.sqrt(1 - m)
    lost, weight = m / 2, 0.5
    # Each step doubles the digits: eight are enough for any place at least 5 cm from the wire.
    for _ in range(8):
        a, g, half = (a + g) / 2, math.sqrt(a * g), (a - g) / 2
        weight *= 2
        lost += weight * half * half
    k = math.pi / (2 * a)
    return k, k * (1 - lost)


def field_t(coil_m: float, side_m: float, depth_m: float) -> float:
    """The field along the axis, ``side_m`` beside and ``depth_m`` below the middle of the round coil, T."""
    b, x = coil_m / 2, abs(side_m)
    near, far = (b - x) ** 2 + depth_m**2, (b + x) ** 2 + depth_m**2
    k, e = _elliptic(4 * b * x / far)
    return MU0 * TURNS * CURRENT_A / (2 * math.pi * math.sqrt(far)) * (k + (b * b - x * x - depth_m**2) / near * e)


def currents(find: str) -> tuple[float, tuple[tuple[float, float], ...]]:
    """How strong a magnet the find becomes for every tesla, A·m²/T, and its currents: each one's share and its time to fall to 37 %, s."""
    shape, a, size, resistivity = FINDS[find]
    if shape == "disc":
        unit = MU0 * a * size / (2 * math.pi * resistivity)
        return 8 * a**3 / (3 * MU0), tuple((c / pole, unit / pole) for c, pole in zip(AMPLITUDES, POLES, strict=True))
    inductance = MU0 * a * (math.log(8 * a / math.sqrt(size / math.pi)) - 1.75)
    resistance = resistivity * 2 * math.pi * a / size
    return math.pi**2 * a**4 / inductance, ((1.0, inductance / resistance),)


def voltage_uv(setup: Setup, t_us: float) -> float:
    """The voltage the find's dying currents make in the coil ``t_us`` after switching off, µV."""
    if not t_us > 0:
        raise ValueError("the time must be after switching off")
    strength, parts = currents(setup.find)
    fall = sum(share / tau * math.exp(-t_us * 1e-6 / tau) for share, tau in parts)
    return 1e6 * field_t(setup.coil_m, setup.side_m, setup.depth_m) ** 2 / CURRENT_A * strength * fall


def figures(setup: Setup) -> Figures:
    """The page's numbers."""
    field = field_t(setup.coil_m, setup.side_m, setup.depth_m)
    strength, parts = currents(setup.find)
    early, late = voltage_uv(setup, EARLY_US), voltage_uv(setup, LATE_US)
    # How fast it falls is the find's own, wherever the coil is: reckoned without the field, which can be naught beside the find.
    fall = [sum(share / tau * math.exp(-t * 1e-6 / tau) for share, tau in parts) for t in (EARLY_US, LATE_US)]
    measured = (LATE_US - EARLY_US) / math.log(fall[0] / fall[1])
    top = 1e6 * field_t(setup.coil_m, 0.0, 0.0) ** 2 / CURRENT_A * strength * fall[0]
    return Figures(
        field_mt=1e3 * field,
        moment_uam2=1e6 * strength * abs(field),
        tau_us=1e6 * parts[0][1],
        early_uv=early,
        late_uv=late,
        measured_us=measured,
        heard=early >= LEAST_UV,
        passes=measured >= setup.reject_us,
        tone_hz=TONE_HZ * math.sqrt(measured / 10),
        deepest_m=setup.coil_m / 2 * math.sqrt(max(0.0, (top / LEAST_UV) ** (1 / 3) - 1)),
    )

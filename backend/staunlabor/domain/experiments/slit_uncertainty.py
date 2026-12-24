"""The narrower, the wider (the page ``uncertainty``): a slit is closed to pin
down where something flies through, and behind it the beam spreads.

**What flies** (:data:`TRAVELLERS`). Red light of 650 nm; electrons after 600 V
(``electron_interference.wavelength_pm``, those of the page ``electrons``); the
fullerene molecule C70, 840 atomic mass units, for which Nairz, Arndt and
Zeilinger measured this very experiment (2001, arXiv:quant-ph/0105061; Phys.
Rev. A 65, 032109). Their beam came out of an oven at 900 K with a wide spread of
speeds; the 200 m/s here are this engine's choice. A thing of momentum ``p``
has the wave ``λ = h/p``.

**The pattern at any distance** (:func:`brightness`). A plane wave meets a slit
of width ``a``; every strip of the slit sends a wave on, and on a screen at ``L``
they add up to Fresnel's integrals ``C`` and ``S`` between ``√(2N)·(x/a ± ½)``, with
the Fresnel number ``N = a²/(λL)``. One formula covers the shadow of a wide slit
(``N`` large) and the fan of a narrow one (``N`` small, where it becomes
``sinc²`` with its first dark place at ``sin θ = λ/a``). The integrals
(:func:`fresnel`) are the power series up to :data:`TURN` and the asymptotic
series from there on (Wikipedia, "Fresnel integral"), right to ``10⁻⁷``.

**How wide the spot is** (:func:`half_strip`): the strip round the middle in which
half of everything lands. The spread's standard deviation, which Kennard's
``σ_x·σ_p ≥ ħ/2`` speaks of, is no use behind a slit with sharp edges: ``sinc²``
falls off as ``1/θ²``, so it grows without end with the angle one counts up to.
The product of slit and first dark place, ``a·Δp = h``, is Nairz and others'
measure.

**The narrowest spot** lies between shadow and fan, at ``N ≈`` :data:`BEST_FRESNEL`,
found by trying (the tests try again).

Left out: a beam that arrives already spread (every real one; Nairz's could not
get narrower than its shadow and detector let it), the spread of speeds, the
slit's thickness and the pull of its walls, gravity, the screen's grain. Angles
are small (at most 7 mrad here). No route: the page asks the port
(``simulate/uncertainty.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.electron_interference import ELECTRON_KG, H_J_S, wavelength_pm

#: The red laser of the page ``slits``, m.
LIGHT_M = 650e-9
#: The electrons of the page ``electrons`` as it begins, V.
ELECTRON_V = 600.0
#: The atomic mass unit, kg, C70 in it (Nairz and others), and its speed here, m/s (chosen).
AMU_KG = 1.66053906892e-27
C70_AMU = 840.0
C70_M_S = 200.0

#: What flies: its wavelength, m; its mass, kg (light has none); the slit's least and most, µm.
TRAVELLERS: dict[str, tuple[float, float, float, float]] = {
    "light": (LIGHT_M, 0.0, 100.0, 5000.0),
    "electron": (wavelength_pm(ELECTRON_V) * 1e-12, ELECTRON_KG, 0.6, 30.0),
    "c70": (H_J_S / (C70_AMU * AMU_KG * C70_M_S), C70_AMU * AMU_KG, 0.07, 12.0),
}
LEAST_SCREEN_M, MOST_SCREEN_M = 0.5, 3.0

#: From here on the Fresnel integrals take the asymptotic series, with this many terms.
TURN = 3.5
TERMS = 7
#: The steps from the middle to the half strip's edge, about.
STEPS = 60
#: From this Fresnel number on the half strip is the shadow's, half the slit, to 1 %.
SHADOW_FRESNEL = 150.0
#: Far away the half strip is this times ``λL/a`` wide.
FAR_HALF = 0.5410
#: The Fresnel number of the slit whose spot is the narrowest.
BEST_FRESNEL = 1.9


@dataclass(frozen=True)
class Setup:
    """What flies, the slit's width, µm, and how far behind it the screen stands, m."""

    traveller: str = "light"
    slit_um: float = 5000.0
    screen_m: float = 2.0

    def __post_init__(self) -> None:
        if self.traveller not in TRAVELLERS:
            raise ValueError(f"through the slit fly {', '.join(TRAVELLERS)}")
        _, _, least, most = TRAVELLERS[self.traveller]
        if not least <= self.slit_um <= most:
            raise ValueError(f"the slit for {self.traveller} is {least:g} to {most:g} µm wide")
        if not LEAST_SCREEN_M <= self.screen_m <= MOST_SCREEN_M:
            raise ValueError(f"the screen stands {LEAST_SCREEN_M:g} to {MOST_SCREEN_M:g} m behind the slit")


@dataclass(frozen=True)
class SlitFigures:
    """The page's numbers; widths in µm on the screen."""

    wave_m: float
    fresnel: float
    #: The strip half of everything lands in, and what it would be without a wave.
    half_um: float
    shadow_um: float
    #: The middle to the first dark place of a far screen, and the angle to it, rad.
    dark_um: float
    angle_rad: float
    #: The slit with the narrowest spot, and that spot.
    best_slit_um: float
    best_half_um: float
    #: ``h/(a·m)``: the speed sideways that leads to the first dark place, m/s; none for light.
    sideways_m_s: float | None


def fresnel(x: float) -> tuple[float, float]:
    """``C(x)`` and ``S(x)``: the integrals of ``cos`` and ``sin`` of ``πt²/2`` from naught to ``x``."""
    size = abs(x)
    half_turns = math.pi * size * size / 2
    c = s = 0.0
    if size < TURN:
        term, n = size, 0
        while term > 1e-17:
            part = term / (2 * n + 1) * (1 if n % 4 < 2 else -1)
            if n % 2 == 0:
                c += part
            else:
                s += part
            n += 1
            term *= half_turns / n
    else:
        z = 2 * half_turns
        f, g, f_term, g_term = 0.0, 0.0, 1.0, 1 / z
        for k in range(TERMS):
            f += f_term
            g += g_term
            f_term *= -(4 * k + 1) * (4 * k + 3) / z**2
            g_term *= -(4 * k + 3) * (4 * k + 5) / z**2
        sin, cos, scale = math.sin(half_turns), math.cos(half_turns), math.pi * size
        c = 0.5 + (f * sin - g * cos) / scale
        s = 0.5 - (f * cos + g * sin) / scale
    return (c, s) if x >= 0 else (-c, -s)


def brightness(number: float, u: float) -> float:
    """How much lands at ``u`` slit widths from the middle, for the Fresnel number ``number``; 1 is the
    light that falls on the slit."""
    root = math.sqrt(2 * number)
    c1, s1 = fresnel(root * (u - 0.5))
    c2, s2 = fresnel(root * (u + 0.5))
    return ((c2 - c1) ** 2 + (s2 - s1) ** 2) / 2


def half_strip(number: float) -> float:
    """The strip round the middle in which half of everything lands, in slit widths."""
    if number > SHADOW_FRESNEL:
        return 0.5
    step = max(0.5, FAR_HALF / number) / 2 / STEPS
    landed, u, here = 0.0, 0.0, brightness(number, 0.0)
    while True:
        there = brightness(number, u + step)
        # Simpson over the step, both sides of the middle.
        more = (here + 4 * brightness(number, u + step / 2) + there) / 3 * step
        if landed + more >= 0.5:
            return 2 * (u + step * (0.5 - landed) / more)
        landed, u, here = landed + more, u + step, there


def fresnel_number(s: Setup, away_m: float) -> float:
    """``a²/(λ·z)`` at ``away_m`` behind the slit."""
    return (s.slit_um * 1e-6) ** 2 / (TRAVELLERS[s.traveller][0] * away_m)


def lands(s: Setup, x_um: float) -> float:
    """How much lands ``x_um`` from the screen's middle; 1 is the light that falls on the slit."""
    return brightness(fresnel_number(s, s.screen_m), x_um / s.slit_um)


def beam(s: Setup, parts: int) -> list[float]:
    """The half strip, µm, at the slit and at ``parts`` even steps from it to the screen."""
    if parts < 1:
        raise ValueError("the beam is drawn in one part or more")
    steps = [half_strip(fresnel_number(s, s.screen_m * k / parts)) for k in range(1, parts + 1)]
    return [s.slit_um * w for w in (0.5, *steps)]


def figures(s: Setup) -> SlitFigures:
    """The page's numbers for one slit."""
    wave, mass, _, _ = TRAVELLERS[s.traveller]
    number = fresnel_number(s, s.screen_m)
    best = math.sqrt(BEST_FRESNEL * wave * s.screen_m) * 1e6
    slit_m = s.slit_um * 1e-6
    return SlitFigures(
        wave_m=wave,
        fresnel=number,
        half_um=s.slit_um * half_strip(number),
        shadow_um=s.slit_um / 2,
        dark_um=wave * s.screen_m / slit_m * 1e6,
        angle_rad=wave / slit_m,
        best_slit_um=best,
        best_half_um=best * half_strip(BEST_FRESNEL),
        sideways_m_s=H_J_S / (slit_m * mass) if mass else None,
    )


def least_speed_m_s(mass_kg: float, place_m: float) -> float:
    """Kennard's bound for a thing whose place is spread by ``place_m``: its speed's spread is at least
    ``ħ/(2·m·Δx)``."""
    if not (mass_kg > 0 and place_m > 0):
        raise ValueError("a mass and a spread above naught")
    return H_J_S / (4 * math.pi * mass_kg * place_m)

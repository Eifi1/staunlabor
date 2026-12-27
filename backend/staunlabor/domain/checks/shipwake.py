"""The V behind the ship, checked: half its opening, against Kelvin's ``arcsin(1/3)``; the waves straight behind the
tanker and at the V's edge, against the wavelengths M. Rabaud and F. Moisy give for them; the water at one place,
against the integral of A. Darmon, M. Benzaquen and E. Raphaël summed in another variable; where the tanker's
strongest waves run, against what Rabaud and Moisy measured on photographs of ships from the air; and where the
speedboat's do, against the formula of Darmon, Benzaquen and Raphaël for fast ones.

Rabaud and Moisy measure speed against the ship's whole length, the page against the size of its push: the plateau
they saw is compared as an angle, not at the same ratio.

The page has no time loop: the port (``simulate/shipwake.ts``) is held to this engine by ``simulate/cases``; what is
measured here is the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kelvin_wake as engine

_RM = "M. Rabaud, F. Moisy, “Ship wakes: Kelvin or Mach angle?” (2013), arXiv 1304.2653"
_URL_RM = "https://arxiv.org/abs/1304.2653"
_DBR = "A. Darmon, M. Benzaquen, E. Raphaël, “Kelvin wake pattern at large Froude numbers” (2014), arXiv 1309.6751"
_URL_DBR = "https://arxiv.org/abs/1309.6751"

_KELVIN = Source(
    cite="Wikipedia, “Kelvin wake pattern”, introduction",
    url="https://en.wikipedia.org/wiki/Kelvin_wake_pattern",
    quote="For sufficiently slow motion, each wake line is offset from the path of the wake source by around "
    "arcsin(1/3) = 19.47°",
)
_WIDEST = Source(
    cite=_RM + ", p. 2",
    url=_URL_RM,
    quote="This angle vanishes at the lower bound k = kg allowed by the ship velocity … and at k → ∞, and reaches the "
    "maximum αK = tan⁻¹(1/√8) ≃ 19.47° at k = 3kg/2.",
)
_BEHIND = Source(
    cite=_RM + ", p. 1",
    url=_URL_RM,
    quote="λg = 2πU²/g is the wavelength of the gravity wave propagating in the ship direction with a phase speed "
    "equal to U",
)
_CUSP = Source(
    cite=_RM + ", p. 4",
    url=_URL_RM,
    quote="the transverse wave of wavelength λg is clearly present in the field, in addition to the divergent wave of "
    "wavelength 2λg/3 along the cusp line at α ≃ 19°",
)
_PLATEAU = Source(
    cite=_RM + ", p. 2",
    url=_URL_RM,
    quote="the data clearly shows a plateau at α ≃ 18.6° ± 1.8° up to Fr ≃ 0.5 ± 0.1, in good agreement with the "
    "Kelvin theory",
)
_WATER = Source(
    cite=_DBR + ", equation 2.8",
    url=_URL_DBR,
    quote="sufficiently far from the perturbation, the surface displacement is well approximated by: Z(X, Y) ≃ iπ "
    "∫_{−π/2}^{π/2} dθ P̂(K0(θ), θ) e^{−i(cos θ X − sin θ Y)/(Fr² cos² θ)} / (Fr⁴ cos⁴ θ)",
)
_PUSH = Source(
    cite=_DBR + ", equation 3.1",
    url=_URL_DBR,
    quote="Considering a Gaussian pressure field of typical size b, symmetrical around the origin, with corresponding "
    "Fourier transform of the form: P̂(K) = exp[−K²/(4π²)]",
)
_FAST = Source(
    cite=_DBR + ", equation 4.11",
    url=_URL_DBR,
    quote="In the particular case of the Gaussian pressure field introduced in Eq. (3.1), one has: "
    "φmax = 1/(40^{1/4} √π) · 1/Fr",
)

_G = 9.81
_TANKER = engine.Setup("tanker", 27.0)
_BOAT = engine.Setup("speedboat", 54.0)
#: The tanker's 27 km/h, m/s, and its push, m; the place looked at, m behind and m beside.
_V = 7.5
_SIZE = 23.0
_PLACE = (100.0, 20.0)
#: The places the integral is taken at, over half a turn.
_CUTS = 20_000


def _longest() -> float:
    return 2 * math.pi * _V**2 / _G


def _integral() -> float:
    """The source's integral at the place, over ``θ`` itself, as a share of what it would be with every crest there."""
    fr2 = _V**2 / (_G * _SIZE)
    x, y = (p / _SIZE for p in _PLACE)
    water = most = 0.0
    for i in range(_CUTS):
        theta = math.pi * ((i + 0.5) / _CUTS - 0.5)
        k = 1 / (fr2 * math.cos(theta) ** 2)
        if k > 200:
            continue  # The push raises next to nothing so short: e^(−1000).
        part = math.exp(-(k**2) / (4 * math.pi**2)) / (fr2**2 * math.cos(theta) ** 4)
        # The real part of i·e^(−iψ) is sin ψ.
        water += part * math.sin(k * (math.cos(theta) * x - math.sin(theta) * y))
        most += part
    return water / most


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"craft": s.craft, "speed_kmh": s.speed_kmh, "upto_deg": s.upto_deg}


CASES: tuple[Case, ...] = (
    Case(
        key="edge",
        unit="°",
        expected=lambda: math.degrees(math.asin(1 / 3)),
        measured=lambda: engine.figures(engine.Setup()).edge_deg,
        tolerance=1e-12,
        sources=(_KELVIN, _WIDEST),
        setting=_setting(engine.Setup()),
    ),
    Case(
        key="behind",
        unit="m",
        # 2π·7.5²/9.81 = 36.03 m.
        expected=_longest,
        measured=lambda: engine.figures(_TANKER).behind_m,
        tolerance=1e-12,
        sources=(_BEHIND,),
        setting=_setting(_TANKER),
    ),
    Case(
        key="crests",
        unit="m",
        # Two thirds of it: 24.02 m.
        expected=lambda: 2 * _longest() / 3,
        measured=lambda: engine.figures(_TANKER).edge_wave_m,
        tolerance=1e-12,
        sources=(_CUSP,),
        setting=_setting(_TANKER),
    ),
    Case(
        key="sum",
        unit="",
        expected=_integral,
        measured=lambda: engine.level(_TANKER, *_PLACE),
        # The page leaves out the shortest waves, e⁻¹² of the longest and weaker.
        tolerance=1e-4,
        sources=(_WATER, _PUSH),
        setting=_setting(_TANKER),
    ),
    Case(
        key="plateau",
        unit="°",
        expected=lambda: 18.6,
        measured=lambda: engine.figures(_TANKER).strongest_deg,
        # The source's own spread, 1.8 of 18.6.
        tolerance=1.8 / 18.6,
        sources=(_PLATEAU,),
        setting=_setting(_TANKER),
    ),
    Case(
        key="fast",
        unit="°",
        # Fr = 15/√(9.81·5) = 2.142; 0.2243/2.142 = 0.1047, 6.00°.
        expected=lambda: math.degrees(1 / (40**0.25 * math.sqrt(math.pi)) * math.sqrt(_G * 5) / 15),
        measured=lambda: engine.figures(_BOAT).strongest_deg,
        # The formula holds far behind and for fast ones; the page looks at the 180 m in sight.
        tolerance=3e-2,
        sources=(_FAST, _PUSH),
        setting=_setting(_BOAT),
    ),
)

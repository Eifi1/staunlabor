"""Faraday's waves, checked against Rayleigh's own count and his own reckoning of 1883, the slowest ripple on water, the threshold measured in
silicone oil (all sourced); and against the pace at which a ripple grows and what the shaking gives it (both derived).
"""

from __future__ import annotations

import itertools
import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import faraday_wave as engine

_COUNT = Source(
    cite="Lord Rayleigh, Phil. Mag. 16, 50 (1883), p. 55",
    url="https://zenodo.org/record/2173858/files/article.pdf",
    quote="= 15·5 per second; exactly one half the observed frequency of the bar, viz. 31.",
)
_RECKONED = Source(
    cite="Lord Rayleigh, Phil. Mag. 16, 50 (1883), p. 53",
    url="https://zenodo.org/record/2173858/files/article.pdf",
    quote="With the above data we find for the frequency of vibration (τ⁻¹) 20·8. This should have been 15·5; and the discrepancy is probably "
    "to be attributed to friction, whose influence must be to diminish the efficient depth",
)
_SLOWEST = Source(
    cite="Wikipedia, “Capillary wave”, Phase velocity minimum",
    url="https://en.wikipedia.org/wiki/Capillary_wave",
    quote="For the air–water interface, λₘ is found to be 1.7 cm (0.67 in), and cₘ is 0.23 m/s (0.75 ft/s).",
)
_OIL = Source(
    cite="A. Kudrolli, J. P. Gollub, Physica D 97, 133 (1996), Fig. 2",
    url="https://pdodds.w3.uvm.edu/files/papers/others/1996/kudrolli1996b.pdf",
    quote="Parameter space of relatively low viscosity (v = 0.1 cm² s⁻¹) silicone oil showing observed patterns as a function of driving "
    "frequency and amplitude.",
)
_FRICTION = Source(
    cite="H. W. Müller et al., arXiv:patt-sol/9610006 (1996)",
    url="https://arxiv.org/pdf/patt-sol/9610006",
    quote="The three contributions in ℑ(X) (Eq. 6) are respectively related to damping in the bottom boundary layer, the bulk, and the surface "
    "boundary layer, which become important at low, intermediate, and higher forcing frequencies.",
)
_EIGENVALUE = Source(
    cite="D. Clamond, J. Rajchenbach, 30th Int. Workshop on Water Waves and Floating Bodies (2015)",
    url="https://people.maths.bris.ac.uk/~marp/iwwwfb-2015/abstracts/iwwwfb30_12.pdf",
    quote="λⱼ = −σ + (−1)ʲ √((Fω/4)² − (ω − ω₀)²)",
)
_TWICE = Source(
    cite="Wikipedia, “Parametric oscillator”",
    url="https://en.wikipedia.org/wiki/Parametric_oscillator",
    quote="If the parameters vary at roughly twice the natural frequency of the oscillator (defined below), the oscillator phase-locks to the "
    "parametric variation and absorbs energy at a rate proportional to the energy it already has.",
)

_START = engine.Setup()
#: Rayleigh's bar, 31 a second; his water was 0.681 mm deep, the page's is at least 2 mm.
_BAR = engine.Setup(hz=31.0, depth_mm=2.0)
#: The slowest ripple's own swing is 0.23 m/s through 1.7 cm; the dish shakes twice as fast.
_SLOW = engine.Setup(hz=2 * 0.23 / 0.017, depth_mm=10.0)
_THIN = engine.Setup(liquid="thin", shake_g=2.0)
#: The shakes over which growth and gain are taken.
_SHAKES = 20
_STEPS = 400


def _counted_hz() -> float:
    """The ripple as the page draws it, from Rayleigh's bar: its passages upwards through the flat in two seconds, a second."""
    shakes = 2 * 31
    heights = [engine.ripple(0.5, shakes * i / 10000) for i in range(10001)]
    return sum(a < 0 <= b for a, b in itertools.pairwise(heights)) / 2


def _grows() -> float:
    """``F·ω/4 − σ`` by hand: water at 20 °C, 60 shakes a second, 3 mm deep, 0.5 g; the ripple's length is the engine's."""
    omega, nu, depth = math.pi * 60, 1.0016e-3 / 998.2, 0.003
    k = 2000 * math.pi / engine.figures(_START).wave_mm
    kh = k * depth
    eps = nu * k**2 / omega
    bottom = math.sqrt(eps) / (math.sqrt(2) * math.sinh(kh) * math.cosh(kh))
    bulk = eps * (3 + 1 / math.tanh(kh) ** 2)
    surface = eps**1.5 / math.sqrt(8) * (-15 * math.tanh(kh) + 5 / math.tanh(kh) + 2 / math.tanh(kh) ** 3)
    share = 0.5 * 9.80665 * k * math.tanh(kh) / omega**2
    return share * omega / 4 - omega * (bottom + bulk + surface) / 2


def _grown() -> float:
    """The pace at which the ripples on the page rise in 20 shakes, 1/s."""
    grown = engine.swell(_START, engine.figures(_START).growth_s, engine.REST, _SHAKES)
    return math.log(grown / engine.REST) * _START.hz / _SHAKES


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="Hz",
        expected=lambda: 15.5,
        measured=_counted_hz,
        tolerance=1e-9,
        sources=(_COUNT,),
        setting=dict(asdict(_BAR)),
    ),
    Case(
        key="reckoned",
        unit="Hz",
        expected=lambda: 20.8,
        measured=lambda: engine.free_hz("water", 8.48, 0.681),
        # He took his water's tension and gravity a little otherwise.
        tolerance=0.005,
        sources=(_RECKONED,),
        setting=dict(asdict(_BAR)),
    ),
    Case(
        key="slowest",
        unit="mm",
        expected=lambda: 17.0,
        measured=lambda: engine.figures(_SLOW).wave_mm,
        # Both of the source's figures have two digits.
        tolerance=0.02,
        sources=(_SLOWEST,),
        setting=dict(asdict(_SLOW)),
    ),
    Case(
        key="oil",
        unit="g",
        expected=lambda: engine.READ_OFF[2][1],
        measured=lambda: engine.figures(_THIN).threshold_g,
        # Read off a printed chart, to some 3 %; the theory is of the first order.
        tolerance=0.05,
        sources=(_OIL, _FRICTION),
        setting=dict(asdict(_THIN)),
    ),
    Case(
        key="growth",
        unit="1/s",
        expected=_grows,
        measured=_grown,
        tolerance=1e-9,
        sources=(_EIGENVALUE, _FRICTION),
        setting=dict(asdict(_START)),
        derived=True,
    ),
    Case(
        key="fed",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: sum(engine.gain(0.5, 2 * i / _STEPS) for i in range(_STEPS)) / _STEPS,
        tolerance=1e-9,
        sources=(_TWICE,),
        setting=dict(asdict(_START)),
        derived=True,
    ),
)

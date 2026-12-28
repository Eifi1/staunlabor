"""A football that is a wave, checked: the wavelength of balls of seventy carbon atoms at both ends of the speeds Vienna's near-field
apparatus was set to, and how far the first stripe lay from the middle in 1999 (all sourced); how much the first stripe gets beside the
middle one, from the slit's width, and over how long a way the wave keeps step (both derived).

The first stripe's 50 µm at 1 m are given for "a velocity of about 100 m/s" and a wavelength of "5 pm", where ``h/(m·v)`` gives 5.5: that
is what the third case allows. Nature's paper of 1999 itself is behind a paywall and was read in its abstract only.

The expected values are worked by hand from the sources' numbers, never by the engine.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import molecule_interference as engine

_BREZGER = Source(
    cite="B. Brezger, L. Hackermüller, S. Uttenthaler, J. Petschinka, M. Arndt, A. Zeilinger, “Matter-wave interferometer for large "
    "molecules”, Physical Review Letters 88 (2002) 100404, arXiv:quant-ph/0202158",
    url="https://arxiv.org/abs/quant-ph/0202158",
    quote="Its center may be varied between 80 and 215 m/s by adjusting the vertical oven position. This corresponds to de Broglie "
    "wavelengths of 5.9 and 2.2 pm, respectively. The FWHM of the wavelength distribution goes up from 8 % of the mean to 35 % with "
    "decreasing center wavelength.",
)
_COLLOQUIUM = Source(
    cite="K. Hornberger, S. Gerlich, P. Haslinger, S. Nimmrichter, M. Arndt, “Colloquium: Quantum interference of clusters and molecules”, "
    "Reviews of Modern Physics 84 (2012) 157, arXiv:1109.5937",
    url="https://arxiv.org/abs/1109.5937",
    quote="an effusive molecular beam with a velocity of about 100 m/s was sent onto a nanomechanical grating with a slit separation of "
    "100 nm (Arndt et al., 1999). Given the de Broglie wavelength of 5 pm, … Since the first order interference fringes were separated by "
    "only 50 µm at a distance of 1 m behind the grating",
)
_SLIT = Source(
    cite="O. Nairz, M. Arndt, A. Zeilinger, “Experimental verification of the Heisenberg uncertainty principle for hot fullerene molecules”, "
    "arXiv:quant-ph/0105061 (2001)",
    url="https://arxiv.org/abs/quant-ph/0105061",
    quote="The far field diffraction pattern after a single slit is given by I(θ) ∼ (sin(u)/u)², where u = ∆x · kθ/2 and k = 2π/λ … The "
    "single slit pattern shown here is the envelope of the far-field grating interference pattern. … the former grating diffraction "
    "experiments, where the effective slit width was reduced by about 15 nm",
)
_GRATING = Source(
    cite="T. Juffmann and others, “Real-time single-molecule imaging of quantum interference”, Nature Nanotechnology 7 (2012) 297, "
    "arXiv:1402.1867",
    url="https://arxiv.org/abs/1402.1867",
    quote="the angle θn to the n-th diffraction order is given by the textbook equation sin θn = n⋅λ/d, with d the grating period, λ = h/mv "
    "the de Broglie wavelength … The gratings have a period of 100 nm and an opening width of 50 nm",
)
_STEP = Source(
    cite="S. Pedalino, B. E. Ramírez-Galindo, R. Ferstl, K. Hornberger, M. Arndt, S. Gerlich, “Probing quantum mechanics using nanoparticle "
    "Schrödinger cats”, arXiv:2507.21211 (2025)",
    url="https://arxiv.org/abs/2507.21211",
    quote="They travel at velocities around 160 m/s with de Broglie wavelengths between 10 − 22 fm. With a velocity spread of about 10 m/s, "
    "their longitudinal coherence length measures 160 − 350 fm.",
)
_LIGHT = Source(
    cite="O. Nairz, B. Brezger, M. Arndt, A. Zeilinger, “Diffraction of complex molecules by structures made of light”, Physical Review "
    "Letters 87 (2001) 160401, arXiv:quant-ph/0110012",
    url="https://arxiv.org/abs/quant-ph/0110012",
    quote="We select a most probable velocity of approximately 120 m/s with a velocity spread of △v/v ≈ 0.17, which allows to keep about "
    "6 % of the initial molecular flux.",
)

_SLOW = engine.Setup("c70", 80.0, 0.08)
_FAST = engine.Setup("c70", 215.0, 0.35)
_FIRST = engine.Setup("c60", 100.0, 0.6)
_CLEAN = engine.Setup("c60", 80.0, 0.0)
_START = engine.Setup()


def _side() -> float:
    """The dots expected round the first stripe over those round the middle, the stripes 83 µm apart."""
    found = engine.chances(_CLEAN)
    middle, first = engine.CELLS // 2, engine.CELLS // 2 + round(engine.figures(_CLEAN).stripe_um)
    return sum(found[first - 40 : first + 41]) / sum(found[middle - 40 : middle + 41])


CASES: tuple[Case, ...] = (
    Case(
        key="slow",
        unit="pm",
        expected=lambda: 5.9,
        measured=lambda: engine.figures(_SLOW).wavelength_pm,
        # Two digits are given.
        tolerance=0.01,
        sources=(_BREZGER,),
        setting=dict(asdict(_SLOW)),
    ),
    Case(
        key="fast",
        unit="pm",
        expected=lambda: 2.2,
        measured=lambda: engine.figures(_FAST).wavelength_pm,
        tolerance=0.025,
        sources=(_BREZGER,),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="first",
        unit="µm",
        expected=lambda: 50 * 1.2,
        measured=lambda: engine.figures(_FIRST).stripe_um,
        # "About 100 m/s" and 5 pm, where 100 m/s give 5.5.
        tolerance=0.12,
        sources=(_COLLOQUIUM, _GRATING),
        setting=dict(asdict(_FIRST)),
    ),
    Case(
        key="side",
        unit="",
        expected=lambda: (math.sin(math.pi * 35 / 100) / (math.pi * 35 / 100)) ** 2,
        measured=_side,
        tolerance=1e-6,
        sources=(_SLIT, _GRATING),
        setting=dict(asdict(_CLEAN)),
        derived=True,
    ),
    Case(
        key="reach",
        unit="pm",
        expected=lambda: 6.62607015e-34 / (720 * 1.66053906892e-27 * 120) * 1e12 / 0.17,
        measured=lambda: engine.figures(_START).coherence_pm,
        tolerance=1e-6,
        sources=(_STEP, _LIGHT),
        setting=dict(asdict(_START)),
        derived=True,
    ),
)

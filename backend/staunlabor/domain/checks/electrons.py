"""One electron after another, checked: the wavelength at the page's 600 V and at
Tonomura's 50 kV against both papers; the stripes on a film at one metre against
the double slit's formula; the order of stripe the edge of Bach's mask reaches
against the paper's "greater than the 50th"; the stripes of Tonomura's biprism from
the angle between its two beams; and the contrast left once the way is known to 60 %
against the relation of Greenberger, Yasin and Englert.

The row was written from memory. Bach's slits are 62 nm wide and 272 nm apart in the
published paper; the preprint has 50 and 280 nm, so the published numbers are taken.
Tonomura's 7000 Å are his biprism's stripes before they were enlarged 2000 times. Two
figures were looked at and not taken: Bach's "average distance between consecutive
electrons" of 2.3 million metres does not follow from "about 1 Hz" in the pattern
and 600 eV, which give 14.5 million; and Tonomura's 150 km go with a speed of half
the light's, where 50 kV give 0.41 and so 124 km.

Tonomura's paper was read in a university course's copy; its page at the publisher's
is behind a paywall.

The expected values are worked by hand from the sources' numbers, never by the
engine; what is measured is the engine's :func:`figures` and :func:`density`, which the
page's port is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import electron_interference as engine

_CITE_BACH = (
    "R. Bach, D. Pope, S.-H. Liou, H. Batelaan, “Controlled double-slit electron diffraction”, "
    "New Journal of Physics 15 (2013) 033018"
)
_URL_BACH = "https://doi.org/10.1088/1367-2630/15/3/033018"
_CITE_TONOMURA = (
    "A. Tonomura, J. Endo, T. Matsuda, T. Kawasaki, H. Ezawa, “Demonstration of single-electron buildup of an "
    "interference pattern”, American Journal of Physics 57 (1989) 117"
)
_URL_TONOMURA = "https://doi.org/10.1119/1.16104"

_BEAM = Source(
    cite=f"{_CITE_BACH}, section 2",
    url=_URL_BACH,
    quote="An electron beam with energy of 600 eV, which corresponds to a de Broglie wavelength of 50 pm, was generated "
    "with a thermionic tungsten filament and several electrostatic lenses.",
)
_SLITS = Source(
    cite=f"{_CITE_BACH}, section 2",
    url=_URL_BACH,
    quote="The double-slit consists of two 62-nm-wide slits with a center-to-center separation of 272 nm … The mask is "
    "4.5 μm wide × 10 μm tall …, and was placed 240 μm away from the double-slit.",
)
_MASK = Source(
    cite=f"{_CITE_BACH}, section 3",
    url=_URL_BACH,
    quote="The edges of the mask are 2250 nm away from the center and would only affect diffraction orders greater "
    "than the 50th.",
)
_FRINGES = Source(
    cite="Wikipedia, “Double-slit experiment”, §Classical wave-optics formulation",
    url="https://en.wikipedia.org/wiki/Double-slit_experiment",
    quote="The angular spacing of the fringes, θ_f, is given by θ_f ≈ λ/d … The spacing of the fringes at a distance z "
    "from the slits is given by w = zθ_f = zλ/d",
)
_WAVELENGTH = Source(
    cite=f"{_CITE_TONOMURA}, eq. (7)",
    url=_URL_TONOMURA,
    quote="The electron beam accelerated to V₀ is associated with a wave of wavelength λ = h/√(2meV₀(1 + eV₀/2mc²)), "
    "which, in the present case, is 0.054 Å.",
)
_BIPRISM = Source(
    cite=f"{_CITE_TONOMURA}, eq. (9)",
    url=_URL_TONOMURA,
    quote="and the fringe spacing by d = λ/2β … In this experiment, λ = 0.054 Å, V_a = 10 V, l'/l = 6, and "
    "2β = 8 × 10⁻⁶ rad, so that d = 7000 Å.",
)
_DUALITY = Source(
    cite="Wikipedia, “Wave–particle duality relation”",
    url="https://en.wikipedia.org/wiki/Wave%E2%80%93particle_duality_relation",
    quote="The wave–particle duality relation … relates the visibility, V, of interference fringes with the "
    "definiteness, or distinguishability, D, of the photons' paths in quantum optics. As an inequality: D² + V² ≤ 1",
)
_CONTRAST = Source(
    cite="Wikipedia, “Wave–particle duality relation”, §The mathematics of two-slit diffraction",
    url="https://en.wikipedia.org/wiki/Wave%E2%80%93particle_duality_relation",
    quote="The visibility of the fringes is defined by V = (I_max − I_min)/(I_max + I_min) where I_max and I_min denote "
    "the maximum and minimum intensity of the fringes respectively.",
)


def _order_at_mask() -> float:
    """How many stripes from the middle the mask's edge lies, by the page's stripe:
    2250 nm to the side at 240 µm is 9.375 mm at one metre."""
    return 2250 / 240_000 * 1000 * engine.FILM_M / engine.stripe_mm(engine.Setup())


def _biprism_nm() -> float:
    """Two beams that meet at 8 millionths of a radian, as two slits seen at that angle from the film."""
    return engine.wavelength_pm(50_000.0) / 8e-6 / 1000


def _seen_contrast() -> float:
    """Highest and lowest beside each other: the middle and half a stripe away, the hill divided out."""
    setup = engine.Setup(known=0.6)
    half = engine.stripe_mm(setup) / 2
    high = engine.density(setup, 0.0) / engine.hill(setup, 0.0)
    low = engine.density(setup, half) / engine.hill(setup, half)
    return (high - low) / (high + low)


def _setting(volts: float = 600.0, known: float = 0.0) -> dict[str, float | str]:
    return {"volts": volts, "spacing_nm": 272.0, "known": known, "slits": "both"}


CASES: tuple[Case, ...] = (
    Case(
        key="wave",
        unit="pm",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(engine.Setup()).wavelength_pm,
        # Given to two digits: half of the last is 1 %.
        tolerance=0.01,
        sources=(_BEAM,),
        setting=_setting(),
    ),
    Case(
        key="stripe",
        unit="mm",
        expected=lambda: 1000 * 1.0 * 50e-12 / 272e-9,
        measured=lambda: engine.figures(engine.Setup()).stripe_mm,
        tolerance=0.01,
        sources=(_FRINGES, _BEAM, _SLITS),
        setting=_setting(),
    ),
    Case(
        key="mask",
        unit="",
        expected=lambda: 50.0,
        measured=_order_at_mask,
        # "Greater than the 50th": the next one is the 51st.
        tolerance=0.02,
        sources=(_MASK, _SLITS, _FRINGES),
        setting=_setting(),
    ),
    Case(
        key="fast",
        unit="pm",
        expected=lambda: 5.4,
        measured=lambda: engine.figures(engine.Setup(volts=50_000.0)).wavelength_pm,
        tolerance=0.01,
        sources=(_WAVELENGTH,),
        setting=_setting(volts=50_000.0),
    ),
    Case(
        key="biprism",
        unit="nm",
        expected=lambda: 700.0,
        measured=_biprism_nm,
        # The angle, 8 millionths, has one digit: half of it is 6 %.
        tolerance=0.063,
        sources=(_BIPRISM,),
        setting=_setting(volts=50_000.0),
    ),
    Case(
        key="known",
        unit="",
        expected=lambda: math.sqrt(1 - 0.6**2),
        measured=_seen_contrast,
        tolerance=1e-9,
        sources=(_DUALITY, _CONTRAST),
        setting=_setting(known=0.6),
    ),
)

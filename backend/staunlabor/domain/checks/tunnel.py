"""Through the wall, checked: electrons of 7 eV at a wall of 10 eV and one
nanometre against OpenStax's short formula; the page's own wall against
Wikipedia's formula for an energy below the top; an electron exactly as high as
the wall; one above it at the thickness where nothing turns back; the
microscope's "factor 10 for every Å" from Binnig and Rohrer's Nobel lecture; and
the wave stepped through time against the average of the one-energy formula over
the packet (derived).

The row was written from memory. Its "about 10⁻² to 10⁻³" for an electron 1 eV
short at half a nanometre is 1.5·10⁻² at exactly 4 eV and 1.7·10⁻² for the
packet. OpenStax's worked example is right in its formula and its exponent but
not in the powers it prints: it has 5.1·10⁻⁷ for e^(−17.75), which is
1.96·10⁻⁸, so the case takes the formula with the example's 3.36 and 17.75/nm and not
its printed result. "A factor 10 for every Å" holds where some 5 eV are missing,
as in a vacuum gap between metals; for 1 eV it is 2.8.

The expected values are worked by hand from ħ²/m written with the sources' own
numbers, never by the engine; what is measured is the engine's :func:`figures`
and, for the packet, its run in time, both of which the page's port is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quantum_tunnel as engine

_URL_WALL = "https://en.wikipedia.org/wiki/Rectangular_potential_barrier"
_URL_OPENSTAX = (
    "https://openstax.org/books/university-physics-volume-3/pages/"
    "7-6-the-quantum-tunneling-of-particles-through-potential-barriers"
)
_CITE_OPENSTAX = "OpenStax, University Physics Volume 3, section 7.6"

_SHORT = Source(
    cite=f"{_CITE_OPENSTAX}, eq. 7.81",
    url=_URL_OPENSTAX,
    quote="For a wide and high barrier that transmits poorly, Equation 7.80 can be approximated by "
    "T(L, E) = 16 (E/U₀) (1 − E/U₀) e^(−2βL).",
)
_EXAMPLE = Source(
    cite=f"{_CITE_OPENSTAX}, example 7.12",
    url=_URL_OPENSTAX,
    quote="Two copper nanowires are insulated by a copper oxide nano-layer that provides a 10.0-eV potential barrier. "
    "Estimate the tunneling probability between the nanowires by 7.00-eV electrons through a 5.00-nm thick oxide "
    "layer. What if the thickness of the layer were reduced to just 1.00 nm? … T(L, E₁) = 16 (E₁/U₀) (1 − E₁/U₀) "
    "e^(−2β₁L) = 16 (7/10) (1 − 7/10) e^(−17.75 L/nm) = 3.36 e^(−17.75 L/nm).",
)
_NUMBERS = Source(
    cite=f"{_CITE_OPENSTAX}, example 7.12",
    url=_URL_OPENSTAX,
    quote="we need the rest mass of the electron m = 511 keV/c² and Planck's constant ħ = 0.1973 keV·nm/c",
)
_BELOW = Source(
    cite="Wikipedia, “Rectangular potential barrier”, §E < V₀",
    url=_URL_WALL,
    quote="T = |t|² = 1/(1 + V₀² sinh²(k₁a)/(4E(V₀ − E))) for the particle to be transmitted through the barrier, with "
    "k₁ = √(2m(V₀ − E)/ħ²). This effect, which differs from the classical case, is called quantum tunneling.",
)
_LEVEL = Source(
    cite="Wikipedia, “Rectangular potential barrier”, §E = V₀",
    url=_URL_WALL,
    quote="The transmission probability at E = V₀ is T = 1/(1 + ma²V₀/2ħ²).",
)
_OVER = Source(
    cite="Wikipedia, “Rectangular potential barrier”, §E > V₀",
    url=_URL_WALL,
    quote="The classical result of perfect transmission without any reflection (T = 1, R = 0) is reproduced not only "
    "in the limit of high energy E ≫ V₀ but also when the energy and barrier width satisfy k₁a = nπ, where "
    "n = 1, 2, …",
)
_LECTURE = Source(
    cite="G. Binnig, H. Rohrer, “Scanning tunneling microscopy – from birth to adolescence”, Nobel lecture, "
    "8 December 1986, caption of fig. 2",
    url="https://www.nobelprize.org/uploads/2018/06/binnig-lecture.pdf",
    quote="The tunneling transmittivity decreases exponentially with the tunneling distance, in vacuum about a factor "
    "10 for every Å.",
)
_WORK = Source(
    cite="Wikipedia, “Scanning tunneling microscope”, §Rectangular barrier model",
    url="https://en.wikipedia.org/wiki/Scanning_tunneling_microscope",
    quote="In STM experiments, typical barrier height is of the order of the material's surface work function W, which "
    "for most metals has a value between 4 and 6 eV.",
)
_SPREAD = Source(
    cite="Wikipedia, “Wave packet”, §Gaussian wave packets in quantum mechanics",
    url="https://en.wikipedia.org/wiki/Wave_packet",
    quote="The Fourier transform is also a Gaussian in terms of the wavenumber, the k-vector … With a and its inverse "
    "adhering to the uncertainty relation Δx Δpₓ = ħ/2",
)
_NICOLSON = Source(
    cite="W. van Dijk, F. M. Toyama, “Accurate numerical solutions of the time-dependent Schrödinger equation” "
    "(2007), section I",
    url="https://arxiv.org/abs/physics/0701150",
    quote="Many years ago the CN approach was shown to be successful in the study of wavepacket scattering in one "
    "dimension by Goldberg et al. … The attractive aspect of this method is that the solution is constrained to be "
    "unitary at every time step.",
)

#: ħ²/m from OpenStax's numbers, in eV·nm²: 197.3² / 511 000.
_HBAR2_M = 197.3**2 / 511_000.0


def _k(energy_ev: float) -> float:
    return math.sqrt(2 * energy_ev / _HBAR2_M)


def _below(energy_ev: float, height_ev: float, width_nm: float) -> float:
    sinh = math.sinh(_k(height_ev - energy_ev) * width_nm)
    return 1 / (1 + height_ev**2 * sinh**2 / (4 * energy_ev * (height_ev - energy_ev)))


def _averaged() -> float:
    """Wikipedia's formula over the packet's bell curve of wave numbers, by the
    midpoint rule in slices of a hundredth of its width, up to the wall's top (at
    3.6 widths, past which a seven-thousandth of the packet lies)."""
    spread = 1 / (2 * 1.5)
    total = weight = 0.0
    for i in range(-600, 600):
        z = (i + 0.5) / 100
        energy = (_k(4.0) + z * spread) ** 2 * _HBAR2_M / 2
        g = math.exp(-(z**2) / 2)
        weight += g
        total += g * _below(energy, 5.0, 0.5) if energy < 5.0 else 0
    return total / weight


def _figures(energy_ev: float, height_ev: float, width_nm: float) -> engine.TunnelFigures:
    return engine.figures(engine.Wall(energy_ev, height_ev, width_nm))


def _tenth() -> float:
    factor = _figures(5.0, 10.0, 0.5).tenth
    if factor is None:
        raise ValueError("the electron's energy is below the wall's top")
    return factor


def _stepped() -> float:
    wall = engine.Wall(4.0, 5.0, 0.5)
    return engine.behind(wall, engine.chances(engine.run(wall)))


def _setting(energy_ev: float, height_ev: float, width_nm: float) -> dict[str, float | str]:
    return {"energy_ev": energy_ev, "height_ev": height_ev, "width_nm": width_nm}


CASES: tuple[Case, ...] = (
    Case(
        key="wires",
        unit="",
        expected=lambda: 3.36 * math.exp(-17.75),
        measured=lambda: _figures(7.0, 10.0, 1.0).share,
        # 17.75 is rounded: half of its last digit is 0.5 % of the result.
        tolerance=0.01,
        sources=(_SHORT, _EXAMPLE),
        setting=_setting(7.0, 10.0, 1.0),
    ),
    Case(
        key="page",
        unit="",
        expected=lambda: _below(4.0, 5.0, 0.5),
        measured=lambda: _figures(4.0, 5.0, 0.5).share,
        # ħ = 0.1973 keV·nm/c and 511 keV have three and four digits.
        tolerance=0.002,
        sources=(_BELOW, _NUMBERS),
        setting=_setting(4.0, 5.0, 0.5),
    ),
    Case(
        key="level",
        unit="",
        expected=lambda: 1 / (1 + 0.5**2 * 5.0 / (2 * _HBAR2_M)),
        measured=lambda: _figures(5.0, 5.0, 0.5).share,
        tolerance=0.002,
        sources=(_LEVEL, _NUMBERS),
        setting=_setting(5.0, 5.0, 0.5),
    ),
    Case(
        key="nothing_back",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _figures(6.5, 5.0, 0.5).share,
        # 1.5 eV over the top is 1.504 eV rounded to the slider's step.
        tolerance=0.001,
        sources=(_OVER, _NUMBERS),
        setting=_setting(6.5, 5.0, 0.5),
    ),
    Case(
        key="angstrom",
        unit="",
        expected=lambda: 10.0,
        measured=_tenth,
        # The lecture says "about", for metals whose 4 to 6 eV give 7.8 to 12.3.
        tolerance=0.1,
        sources=(_LECTURE, _WORK),
        setting=_setting(5.0, 10.0, 0.5),
    ),
    Case(
        key="packet",
        unit="",
        expected=_averaged,
        measured=_stepped,
        # The grid's cells: half as long, half the deviation and less.
        tolerance=0.02,
        sources=(_SPREAD, _BELOW, _NICOLSON),
        setting=_setting(4.0, 5.0, 0.5),
        derived=True,
    ),
)

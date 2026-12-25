"""The heavier, the smaller, checked: the limit against the number Wikipedia gives, for carbon and
(derived) for iron; the radii of Sirius B and 40 Eridani B, both weighed by their orbits; and two of Even and
Tohline's calculated stars, one for its radius and one for its middle (derived: they count a proton's mass for
every nucleon, the page a twelfth of a carbon atom's, so their numbers are converted).

The task's sources were Wikipedia's "White dwarf", "Chandrasekhar limit" and "Sirius"; the measured stars were
read in Bond's papers instead, where the errors stand. There is no time loop: the page draws the browser port
(``simulate/whitedwarf.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import white_dwarf as engine

_LIMIT = Source(
    cite="Wikipedia, “White dwarf”, §Mass–radius relationship",
    url="https://en.wikipedia.org/wiki/White_dwarf",
    quote="it can be shown that the Fermi gas model has no stable equilibrium in the ultrarelativistic limit. In "
    "particular, this analysis yields the maximum mass of a white dwarf, which is: M_limit ≈ 1.46 (μe/2)^−2",
)
_BOND = Source(
    cite="H. E. Bond et al., “The Sirius System and Its Astrophysical Puzzles: Hubble Space Telescope and "
    "Ground-based Astrometry”, The Astrophysical Journal 840, 70 (2017), §5",
    url="https://arxiv.org/abs/1703.10625",
    quote="Based on the absolute flux, the implied radius of Sirius B is 0.008098 ± 0.000046 R⊙ … our measured "
    "dynamical mass of 1.018 ± 0.011 M⊙",
)
_TABLE = Source(
    cite="H. E. Bond, P. Bergeron, A. Bédard, “Astrophysical Implications of a New Dynamical Mass for the Nearby "
    "White Dwarf 40 Eridani B”, The Astrophysical Journal 848, 16 (2017), Table 1",
    url="https://arxiv.org/abs/1709.00478",
    quote="40 Eri B, DA2.9, Teff 17,200 ± 110 K, Radius 0.01308 ± 0.00020 R⊙, Mass 0.573 ± 0.018 M⊙",
)
_EVEN_CITE = (
    "W. Even, J. E. Tohline, “Constructing Synchronously Rotating Double White Dwarf Binaries”, The Astrophysical "
    "Journal Supplement Series 184, 248 (2009)"
)
_EVEN_URL = "https://arxiv.org/abs/0908.2116"
_EVEN_ONE = Source(
    cite=f"{_EVEN_CITE}, Table 2",
    url=_EVEN_URL,
    quote="Sequence of single, nonrotating ZTWDs. M (M⊙) 1.0022, R (10^8 cm) 5.5487, ρmax (g cm−3) 3.1623 × 10^7, "
    "xmax 2.5260",
)
_EVEN_HEAVY = Source(
    cite=f"{_EVEN_CITE}, Table 2",
    url=_EVEN_URL,
    quote="Sequence of single, nonrotating ZTWDs. M (M⊙) 1.3469, R (10^8 cm) 2.4560, ρmax (g cm−3) 1.0000 × 10^9, "
    "xmax 7.9879",
)
_EVEN_B = Source(
    cite=f"{_EVEN_CITE}, equations 4 to 6",
    url=_EVEN_URL,
    quote="B/μe ≡ (8π mp/3)(me c/h)^3 = 9.81011 × 10^5 g cm−3 … we will assume that the average ratio of nucleons "
    "to electrons throughout each white dwarf is μe = 2.",
)

#: The Sun's radius in km, and the proton's mass in atomic mass units, written out again by hand.
_SUN_KM = 695_700.0
_PROTON_U = 1.0072764666
#: At the same x a lighter nucleon makes the star heavier by the square, wider by the first power.
_ONE_SUNS = 1.0022 * _PROTON_U**2
_HEAVY_SUNS = 1.3469 * _PROTON_U**2


def _figures(mass_suns: float, matter: str = "carbon") -> engine.DwarfFigures:
    return engine.figures(engine.Dwarf(mass_suns, matter))


def _radius_km(mass_suns: float) -> float:
    radius = _figures(mass_suns).radius_km
    assert radius is not None
    return radius


def _middle_t_cm3(mass_suns: float) -> float:
    middle = _figures(mass_suns).middle_t_cm3
    assert middle is not None
    return middle


CASES: tuple[Case, ...] = (
    Case(
        key="limit",
        unit="M☉",
        expected=lambda: 1.46,
        measured=lambda: _figures(1.4).limit_suns,
        # Rounded to three digits by the source.
        tolerance=0.004,
        sources=(_LIMIT,),
        setting={"mass_suns": 1.4, "matter": "carbon"},
    ),
    Case(
        key="iron",
        unit="M☉",
        expected=lambda: 1.46 * (2 * 26 / 56) ** 2,
        measured=lambda: _figures(1.2, "iron").limit_suns,
        # The same rounded 1.46.
        tolerance=0.004,
        sources=(_LIMIT,),
        setting={"mass_suns": 1.2, "matter": "iron"},
        derived=True,
    ),
    Case(
        key="sirius",
        unit="km",
        expected=lambda: 0.008098 * _SUN_KM,
        measured=lambda: _radius_km(1.018),
        # The mass's error alone moves the radius by 1.5 %.
        tolerance=0.02,
        sources=(_BOND,),
        setting={"mass_suns": 1.018, "matter": "carbon"},
    ),
    Case(
        key="eridani",
        unit="km",
        expected=lambda: 0.01308 * _SUN_KM,
        measured=lambda: _radius_km(0.573),
        # Its radius is known to 1.5 %, and the mass's error moves the page's by 1.8 %.
        tolerance=0.03,
        sources=(_TABLE,),
        setting={"mass_suns": 0.573, "matter": "carbon"},
    ),
    Case(
        key="one_sun",
        unit="km",
        expected=lambda: 5548.7 * _PROTON_U,
        measured=lambda: _radius_km(_ONE_SUNS),
        # Their star stands on a grid of 128 cells and moves by some parts in ten thousand.
        tolerance=0.002,
        sources=(_EVEN_ONE, _EVEN_B),
        setting={"mass_suns": _ONE_SUNS, "matter": "carbon"},
        derived=True,
    ),
    Case(
        key="heavy",
        unit="t/cm³",
        # 10^9 g/cm³ is 1000 t/cm³; at the same x the density goes with the nucleon's mass.
        expected=lambda: 1000 / _PROTON_U,
        measured=lambda: _middle_t_cm3(_HEAVY_SUNS),
        # Close to the limit the middle answers the mass's last digit ten times over.
        tolerance=0.01,
        sources=(_EVEN_HEAVY, _EVEN_B),
        setting={"mass_suns": _HEAVY_SUNS, "matter": "carbon"},
        derived=True,
    ),
)

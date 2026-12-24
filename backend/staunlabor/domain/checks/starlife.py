"""Big stars live short lives, checked: ten suns by the two formulas Wikipedia gives; the Sun's own time
from its fuel, in a lecture's numbers; nine suns against Ekström and others' calculated star; the brightness
of Sirius A as measured; the star at the turn-off of the cluster M67, weighed in a binary; and the turn-off
of the Pleiades, derived.

The measured and the calculated stars are there to show how rough the rule is: 12 to 29 % off, which the
cases say. There is no time loop: the page draws the browser port (``simulate/starlife.ts``), held to this
engine by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import star_lifetime as engine

_ML = Source(
    cite="Wikipedia, “Mass–luminosity relation”, §Advanced forms",
    url="https://en.wikipedia.org/wiki/Mass%E2%80%93luminosity_relation",
    quote="L/L⊙ ≈ 0.23 (M/M⊙)^2.3 (M < 0.43 M⊙); L/L⊙ = (M/M⊙)^4 (0.43 M⊙ < M < 2 M⊙); "
    "L/L⊙ ≈ 1.4 (M/M⊙)^3.5 (2 M⊙ < M < 55 M⊙); L/L⊙ ≈ 32000 M/M⊙ (M > 55 M⊙)",
)
_LIFE = Source(
    cite="Wikipedia, “Main sequence”, §Lifetime",
    url="https://en.wikipedia.org/wiki/Main_sequence",
    quote="for a total main-sequence lifetime of roughly 10^10 years. Hence: τ_MS ≈ 10^10 years · [M/M⊙] · "
    "[L⊙/L] = 10^10 years · [M/M⊙]^−2.5",
)
_TURNOFF = Source(
    cite="Wikipedia, “Main sequence”, §Evolutionary tracks",
    url="https://en.wikipedia.org/wiki/Main_sequence",
    quote="The position where stars in the cluster are leaving the main sequence is known as the turnoff point. By "
    "knowing the main-sequence lifespan of stars at this point, it becomes possible to estimate the age of the "
    "cluster.",
)
_FUEL = Source(
    cite="J. Imamura, University of Oregon, Astronomy 122, Lecture 7",
    url="https://pages.uoregon.edu/imamura/321/122/lecture-7/lecture-7.html",
    quote="lifetime = Fuel/L = (0.007)x2x10^30x(3x10^8)^2/4x10^26 = 3.2x10^17 s = 100 billion years. The Sun burns "
    "only the inner 10 % of its hydrogen during its main sequence lifetime ===> Main Sequence Lifetime = 10 billion "
    "years.",
)
_EKSTROEM = Source(
    cite="S. Ekström et al., “Grids of stellar models with rotation. I. Models from 0.8 to 120 M⊙ at solar "
    "metallicity (Z = 0.014)”, Astronomy & Astrophysics 537, A146 (2012), Table 2",
    url="https://arxiv.org/abs/1110.5049",
    quote="Table 2. Properties of the stellar models at the end of the H-, He-, and C-burning phases. … M [M⊙] 9, "
    "υini [km s−1] 0, End of H-burning: tH [Myr] 26.261",
)
_SIRIUS = Source(
    cite="Wikipedia, “Sirius”, the table of the star's data, after H. E. Bond et al. (2017)",
    url="https://en.wikipedia.org/wiki/Sirius",
    quote="Sirius A: Mass 2.063±0.023 M☉ … Luminosity 24.74±0.70 L☉",
)
_M67 = Source(
    cite="E. L. Sandquist et al., “The K2 M67 Study: Precise Mass for a Turnoff Star in the Old Open Cluster M67” "
    "(2020), Abstract",
    url="https://arxiv.org/abs/2011.08365",
    quote="MA = 1.222±0.006 M⊙ and MB = 0.909±0.004 M⊙ … the brighter component of the binary is at the faint "
    "turnoff point for the cluster … various indicators agree on a cluster age between about 3.5 and 4.0 Gyr.",
)
_PLEIADES = Source(
    cite="Wikipedia, “Pleiades”, the table of the cluster's data, after L. González-Ramírez et al. (2026)",
    url="https://en.wikipedia.org/wiki/Pleiades",
    quote="Age 124.53 (+3.34 −2.70) Myr",
)

#: A year of 365.25 days, s.
_YEAR_S = 31_557_600.0


def _figures(mass_sun: float, age_myr: float = 124.53) -> engine.StarlifeFigures:
    return engine.figures(engine.Setup(mass_sun=mass_sun, age_myr=age_myr))


CASES: tuple[Case, ...] = (
    Case(
        key="ten_suns",
        unit="Myr",
        expected=lambda: 1e4 * 10 / (1.4 * 10**3.5),
        measured=lambda: _figures(10.0).lifetime_myr,
        tolerance=1e-9,
        sources=(_ML, _LIFE),
        setting={"mass_sun": 10.0},
    ),
    Case(
        key="sun_fuel",
        unit="Myr",
        # A tenth of the fuel, 0.7 % of it turned into light, over what the Sun gives out: the lecture's numbers.
        expected=lambda: 0.1 * 0.007 * 2e30 * 3e8**2 / 4e26 / _YEAR_S / 1e6,
        measured=lambda: _figures(1.0).lifetime_myr,
        tolerance=0.01,
        sources=(_FUEL,),
        setting={"mass_sun": 1.0},
    ),
    Case(
        key="nine_suns",
        unit="Myr",
        expected=lambda: 26.261,
        measured=lambda: _figures(9.0).lifetime_myr,
        tolerance=0.15,
        sources=(_EKSTROEM,),
        setting={"mass_sun": 9.0},
    ),
    Case(
        key="sirius",
        unit="L☉",
        expected=lambda: 24.74,
        measured=lambda: _figures(2.063).luminosity_sun,
        tolerance=0.33,
        sources=(_SIRIUS,),
        setting={"mass_sun": 2.063},
    ),
    Case(
        key="m67",
        unit="M☉",
        # The middle of the ages the paper allows.
        expected=lambda: 1.222,
        measured=lambda: _figures(1.0, 3750.0).turnoff_sun,
        tolerance=0.15,
        sources=(_M67, _TURNOFF),
        setting={"age_myr": 3750.0},
    ),
    Case(
        key="pleiades",
        unit="M☉",
        # 1e10·M/(1.4·M^3.5) = the age, solved for M.
        expected=lambda: (1e4 / (1.4 * 124.53)) ** 0.4,
        measured=lambda: _figures(1.0, 124.53).turnoff_sun,
        tolerance=1e-9,
        sources=(_ML, _LIFE, _PLEIADES),
        setting={"age_myr": 124.53},
        derived=True,
    ),
)

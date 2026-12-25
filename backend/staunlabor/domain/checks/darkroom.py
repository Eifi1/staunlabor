"""Four atoms of silver, checked: Silberstein's share of grains that are hit at least once; the light at which 95 % of
the grains have four atoms, against NIST's table of the chi-square distribution, which the Poisson distribution's sum
is; a grain twice as wide needing a quarter of the light, as its area is four times as big; the few grains that a tenth
of an atom each on average makes black, against the sum written out as a series (derived); the atoms the developer makes
of each one it finds, counted from silver bromide's density and molar mass (derived); and the blackest film (derived).

The task's references were written from memory: Wikipedia's "Photographic film", "Latent image" and "Sensitometry" were
read and hold; its formula for the blackening gives the share hit "by at least one photon", as Silberstein's does.
Silberstein's own paper (*Phil. Mag.* 44, 1922) was not read, his formula is quoted by Wightman, Trivelli and Sheppard;
nor was Farnell and Chanter (1961), which the patent names. No source fetched states the density of grains lying over one
another, so ``c·P/ln 10`` is derived from the Poisson distribution.

What is measured is the engine's :func:`figures`, the numbers the page shows; the expected values are worked from the
sources by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import silver_photography as engine

_WTS = "https://zenodo.org/record/1855977/files/article.pdf"
_CITE_WTS = (
    "E. P. Wightman, A. P. H. Trivelli, S. E. Sheppard, “Studies in Photographic Sensitivity. I”, Journal of the "
    "Franklin Institute 194 (1922), after L. Silberstein"
)
_POISSON_URL = "https://en.wikipedia.org/wiki/Poisson_distribution"

_ONE_HIT = Source(
    cite=_CITE_WTS,
    url=_WTS,
    quote="Let there be N grains upon an area A and let S be the projective area of each divided by A, and let n "
    "light-quanta impinge upon A … To find q, the number of grains hit … At any stage the grains unaffected are N − q "
    "… Then for an increment dn of quanta dq = S(N − q)dn which gives q = N(1 − e^(−nS)).",
)
_AREA = Source(
    cite=_CITE_WTS,
    url=_WTS,
    quote="It will be noted that this makes … the “sensitivity,” directly proportional to S, the projective area",
)
_FOUR = Source(
    cite="US patent 4,812,390, “Process and element for obtaining a photographic image”",
    url="https://patents.google.com/patent/US4812390A/en",
    quote="It is believed that grains of the highest sensitivity from modern emulsions need to absorb at least four "
    "photons to be rendered developable. In turn this indicates that the minimum size of a developable latent image "
    "speck is about four silver atoms (see G.C. Farnell and J.B. Chanter, The Quantum Sensitivity of Photographic "
    "Emulsion Grains, Journal of Photographic Science, Vol. 9, 73-83, 1961).",
)
_BLURRED = Source(
    cite="S. L. Adler, “Lower and Upper Bounds on CSL Parameters from Latent Image Formation and IGM Heating” (2007), "
    "§3, after Hamilton and Urbach (1966)",
    url="https://arxiv.org/abs/quant-ph/0605072",
    quote="There seems to be general agreement that around 3 to 6 silver atoms are needed to give a grain a 50% "
    "probability of being developable, and about 30 silver atoms are needed for a grain to be certain to be "
    "developable.",
)
_SIZES = Source(
    cite="Wikipedia, “Photographic film”",
    url="https://en.wikipedia.org/wiki/Photographic_film",
    quote="Also, faster films have more grain, since the grains (crystals) are larger. Each crystal is often 0.2 to 2 "
    "microns in size",
)
_NIST = Source(
    cite="NIST/SEMATECH e-Handbook of Statistical Methods, §1.3.6.7.4, Critical Values of the Chi-Square Distribution",
    url="https://www.itl.nist.gov/div898/handbook/eda/section3/eda3674.htm",
    quote="Upper-tail critical values of chi-square distribution with ν degrees of freedom. Probability less than the "
    "critical value: ν 0.90 0.95 0.975 0.99 0.999 … 8 13.362 15.507 17.535 20.090 26.125",
)
_CHI = Source(
    cite="Wikipedia, “Poisson distribution”, §Related distributions",
    url=_POISSON_URL,
    quote="The cumulative distribution functions of the Poisson and chi-squared distributions are related in the "
    "following ways: F_Poisson(k;λ) = 1 − F_χ²(2λ;2(k+1)), integer k",
)
_PMF = Source(
    cite="Wikipedia, “Poisson distribution”, §Probability mass function",
    url=_POISSON_URL,
    quote="A discrete random variable X is said to have a Poisson distribution with parameter λ > 0 if it has a "
    "probability mass function given by: f(k; λ) = Pr(X=k) = λ^k e^(−λ)/k!",
)
_LATENT = Source(
    cite="Wikipedia, “Latent image”",
    url="https://en.wikipedia.org/wiki/Latent_image",
    quote="However, in order to act as an effective latent image center, at least four silver atoms are necessary. On "
    "the other hand, a developed silver grain can have billions of silver atoms. Therefore, photographic developer "
    "acting on the latent image is a chemical amplifier with a gain factor up to several billion.",
)
_BROMIDE = Source(
    cite="Wikipedia, “Silver bromide”, the table of properties",
    url="https://en.wikipedia.org/wiki/Silver_bromide",
    quote="Molar mass 187.77 g/mol … Density 6.473 g/cm3, solid",
)
_AVOGADRO = Source(
    cite="Wikipedia, “Avogadro constant”",
    url="https://en.wikipedia.org/wiki/Avogadro_constant",
    quote="It is an SI defining constant with the exact value 6.02214076×10²³ mol⁻¹ (reciprocal mole).",
)
_ABSORBANCE = Source(
    cite="Wikipedia, “Absorbance”",
    url="https://en.wikipedia.org/wiki/Absorbance",
    quote="A = log₁₀(Φ_e^i/Φ_e^t) = −log₁₀ T … A = τ/ln 10 = τ log₁₀ e",
)

#: The film of the page and what the source's table has for eight degrees of freedom at 0.95.
_FILM = engine.Film()
_CHI_95 = 15.507


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's film, and what the case changes."""
    out: dict[str, float | str] = {"grain_um": 1.0, "threshold": 4.0, "light_um2": 8.0}
    out.update(values)
    return out


def _stray_by_series() -> float:
    """``Σ_{k≥4} e^(−0.1)·0.1^k/k!``, ten terms."""
    return math.fsum(math.exp(-0.1) * 0.1**k / math.factorial(k) for k in range(4, 14))


CASES: tuple[Case, ...] = (
    Case(
        key="one_hit",
        unit="",
        # 1 − e^(−1) = 0.63212: one photon a grain on average still misses 37 % of them.
        expected=lambda: 1 - math.exp(-1),
        measured=lambda: engine.figures(engine.Film(threshold=1, light_um2=1.0)).moon,
        # The same closed form by another hand.
        tolerance=1e-12,
        sources=(_ONE_HIT,),
        setting=_setting(threshold=1.0, light_um2=1.0),
    ),
    Case(
        key="ninety_five",
        unit="",
        # χ²₀.₉₅(8) = 15.507, so λ = 7.7535 atoms a grain leave 5 % of the grains under four.
        expected=lambda: 0.95,
        measured=lambda: engine.figures(engine.Film(light_um2=_CHI_95 / 2)).moon,
        # The table's three digits after the point: half of the last moves the share by 8e-6.
        tolerance=5e-5,
        sources=(_NIST, _CHI, _FOUR, _BLURRED),
        setting=_setting(light_um2=_CHI_95 / 2),
    ),
    Case(
        key="double_size",
        unit="",
        # The area grows as the square of the edge: 2² = 4 times less light for half of the grains.
        expected=lambda: 4.0,
        measured=lambda: engine.figures(_FILM).half_um2 / engine.figures(engine.Film(grain_um=2.0)).half_um2,
        tolerance=1e-12,
        sources=(_AREA, _SIZES),
        setting=_setting(grain_um=2.0),
    ),
    Case(
        key="stray",
        unit="",
        # 0.1⁴/24·e^(−0.1)·(1 + 0.1/5 + …) = 3.85e-6: four grains in a million.
        expected=_stray_by_series,
        measured=lambda: engine.figures(engine.Film(light_um2=0.1)).moon,
        tolerance=1e-12,
        sources=(_PMF, _LATENT),
        derived=True,
        setting=_setting(light_um2=0.1),
    ),
    Case(
        key="gain",
        unit="",
        # 6.473e-12 g / 187.77 g/mol · 6.022e23 = 2.076e10 ions, a quarter of it 5.19e9: "several billion".
        expected=lambda: 6.473e-12 / 187.77 * 6.02214076e23 / 4,
        measured=lambda: engine.figures(_FILM).gain,
        tolerance=1e-12,
        sources=(_LATENT, _BROMIDE, _AVOGADRO),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="blackest",
        unit="",
        # Three layers' worth of grains at random, all black: 3·log₁₀e = 1.3029, a twentieth of the light.
        expected=lambda: 3 * math.log10(math.e),
        measured=lambda: engine.figures(engine.Film(light_um2=200.0)).moon_density,
        tolerance=1e-12,
        sources=(_PMF, _ABSORBANCE),
        derived=True,
        setting=_setting(light_um2=200.0),
    ),
)

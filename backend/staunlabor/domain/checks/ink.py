"""The branching ink, checked: the exhibit's cluster's dimension against DLA's
1.71; the share of sticking tries that stick against the sticking
probability; the fastest-growing ripple found by searching the growth rate,
against Saffman and Taylor's ``λc = π·b·√(σ/(µ·V))``; half that wavelength,
for the oil and the cell of Ristroph et al., against the fjords' width they
measured; and Saffman and Taylor's finger far behind its tip, against the half
of the channel the experiments found it fills.

The expected values are worked here: ``λc`` from the paper's formula with its
numbers, the sticking share from the Bernoulli trial's mean. A dimension or a
share from a random run is allowed three of its standard errors, and the
case's words say how large one is.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ink_fractal as engine

_WIKI_DLA = Source(
    cite="Wikipedia, “Diffusion-limited aggregation”, the introduction",
    url="https://en.wikipedia.org/wiki/Diffusion-limited_aggregation",
    quote="The clusters formed in DLA processes are referred to as Brownian trees. These clusters are an example of a "
    "fractal. In 2D these fractals exhibit a dimension of approximately 1.71 for free particles that are unrestricted "
    "by a lattice, however computer simulation of DLA on a lattice will change the fractal dimension slightly for a "
    "DLA in the same embedding dimension.",
)
_HALSEY = Source(
    cite="T. C. Halsey, “Diffusion-limited aggregation: a model for pattern formation”, Physics Today 53 (11), "
    "36–41 (2000), “The basic concept” and “DLA, fractals, and multifractals”",
    url="https://doi.org/10.1063/1.1333284",
    quote="Fix a seed particle at the origin of some coordinate system. Now introduce another particle at a large "
    "distance from the seed, and let it perform a random walk. Ultimately, that second particle will either escape to "
    "infinity or contact the seed, to which it will stick irreversibly. […] The fractal dimension D connects the "
    "number of particles n with the size r of the cluster: n = r^D. In two dimensions, one finds D ≈ 1.71 […] "
    "However, if one studies precisely the same problem on a square lattice, one finds, for large clusters, that D "
    "crosses over to a value of 3/2.",
)
_WITTEN_SANDER = Source(
    cite="T. A. Witten and L. M. Sander, “Diffusion-limited aggregation, a kinetic critical phenomenon”, "
    "Phys. Rev. Lett. 47, 1400 (1981), abstract",
    url="https://doi.org/10.1103/PhysRevLett.47.1400",
    quote="A model for random aggregates is studied by computer simulation. […] The radius of gyration of the model "
    "aggregates has power-law behavior.",
)
_MOMENTS = Source(
    cite="Wikipedia, “Binomial distribution”, §Properties, Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="If X ~ B(n, p), that is, X is a binomially distributed random variable, n being the total number of "
    "experiments and p the probability of each experiment yielding a successful result, then the expected value "
    "of X is: \\operatorname{E}[X] = np. […] The variance is: \\operatorname{Var}(X) = npq = np(1 - p).",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)
_BISCHOFBERGER = Source(
    cite="I. Bischofberger, R. Ramachandran and S. R. Nagel, “An island of stability in a sea of fingers: "
    "emergent large-scale features of the viscous flow instability”, arXiv:1410.7623 (2015), (1)",
    url="https://arxiv.org/abs/1410.7623",
    quote="Saffman and Taylor showed that there is a most unstable wavelength, λc, that depends on the difference in "
    "viscosity, ∆η ≡ ηout − ηin, the interfacial tension, σ, the interfacial velocity, V, and the plate separation, "
    "b [1]: λc = πb √(σ/(∆ηV)). (1)",
)
_RISTROPH = (
    "L. Ristroph, M. Thrasher, M. B. Mineev-Weinstein and H. L. Swinney, “Fjords in viscous fingering: "
    "selection of width and opening angle”, Phys. Rev. E 74, 015201(R) (2006)"
)
_RISTROPH_FORMULA = Source(
    cite=f"{_RISTROPH}, (2)",
    url="https://doi.org/10.1103/PhysRevE.74.015201",
    quote="The most unstable (critical) wavelength of a curved interface between a less viscous fluid forced into a "
    "more viscous fluid is given by [12, 13] λc = π/√(Ca/b² + κ²/12) ≈ πb/√Ca = πb √(σ/(µV)), (2) where b is the "
    "cell gap thickness and κ is the interface curvature",
)
_RISTROPH_FJORD = Source(
    cite=f"{_RISTROPH}, the apparatus, figure 2 and figure 3",
    url="https://doi.org/10.1103/PhysRevE.74.015201",
    quote="In the rectangular geometry, two pieces of glass (each 1.91 cm thick), separated by a gap of 0.0508 cm, "
    "[…] The cell was filled with silicone oil (viscosity µ = 50.6 mPa s and surface tension σ = 20.5 mN/m at "
    "24 °C) […] here V0 = 0.25 ± 0.01 cm/s. […] here W0 = 1.08 ± 0.06 cm. […] FIG. 3: The measured fjord base "
    "width W0 [Fig. 2(d)] versus the predicted width, λc/2, where λc is the instability wavelength, Eq. (2). […] "
    "The uncertainties in λc and W0 are 9% and 6%, respectively.",
)
_WIKI_SAFFMAN_TAYLOR = Source(
    cite="Wikipedia, “Saffman–Taylor instability”, §Derivation for a planar interface",
    url="https://en.wikipedia.org/wiki/Saffman%E2%80%93Taylor_instability",
    quote="There are problems with this basic case: namely that the most unstable mode has infinite wavenumber k and "
    "grows at an infinitely fast rate, which can be rectified by the introduction of surface tension (which provides "
    "a jump condition in pressures across the fluid interface through the Young–Laplace equation) […] This "
    "suppresses small-wavelength (high-wavenumber) disturbances, and we would expect to see instabilities with "
    "wavenumber k close to the value of k which results in the maximal value of σ",
)
_WIKI_HELE_SHAW = Source(
    cite="Wikipedia, “Hele-Shaw flow”, §Depth-averaged form",
    url="https://en.wikipedia.org/wiki/Hele-Shaw_flow",
    quote="Then the two-dimensional depth-averaged velocity vector \\mathbf u \\equiv \\langle \\mathbf v_{xy} "
    "\\rangle, where \\mathbf v_{xy}=(v_x,v_y), satisfies the Darcy's law, -\\frac{12\\mu}{h^2}\\mathbf u = "
    "\\nabla p \\quad \\text{with} \\quad \\nabla\\cdot\\mathbf u=0.",
)
_SAFFMAN = Source(
    cite="P. G. Saffman, “Viscous fingering in Hele-Shaw cells”, J. Fluid Mech. 173, 73–94 (1986), §1",
    url="https://doi.org/10.1017/S0022112086001088",
    quote="The width of the finger was not predicted by the calculation. However, if the experimentally observed "
    "width was chosen, then the observed and calculated shapes agreed exactly in the limit of relatively large "
    "capillary number […] This width was half the cell width.",
)
_GARDINER = Source(
    cite="B. P. J. Gardiner, S. W. McCue, M. C. Dallaston and T. J. Moroney, “Saffman–Taylor fingers with kinetic "
    "undercooling”, Phys. Rev. E 91, 023016 (2015), §I and (16)",
    url="https://doi.org/10.1103/PhysRevE.91.023016",
    quote="a single finger of air propagating steadily along the Hele-Shaw cell and occupying a fraction λ ∈ (1/2, 1) "
    "of the channel width. As the finger speed increases (via higher injection rates), the ratio λ is observed to "
    "decrease towards roughly λ = 1/2 [1]. […] on y = ±1, […] recover the analytic formula for the shape of the "
    "finger given by Saffman and Taylor, namely that x(ξ) = ((1 − λ)/π) log ξ, y(ξ) = (2λ/π) cos⁻¹ √ξ. Combining "
    "the two results gives x = (2(1 − λ)/π) log cos(πy/2λ), (16) which is often referred to in the literature as "
    "the ZST solution",
)

#: The exhibit's run, and the run whose sticking tries are counted.
_PARTICLES = engine.EXHIBIT_PARTICLES
_SEED = engine.EXHIBIT_SEED
_HALF_RUN = 1000
_HALF = 0.5
#: DLA's dimension in the plane, as the sources print it.
_DLA = 1.71
#: The scatter of one cluster's dimension at 2000 particles: 0.081 over the
#: 64 clusters from the seeds 0 to 63, grown by the page's port, which grows
#: the engine's clusters place for place (``simulate.test.ts`` holds the
#: figure; 64 runs of the engine would take minutes). One cluster's
#: dimension has that standard error.
_SCATTER = 0.081
#: The sticking tries of the run at one half: about 2000 (2002 counted).
_TRIES = 2000
#: Ristroph et al.'s rectangular cell, SI units, and the fjord's base width.
_GAP_M = 0.000508
_SPEED_M_S = 0.0025
_OIL_PA_S = 0.0506
_OIL_N_M = 0.0205
_FJORD_MM = 10.8
#: Saffman and Taylor's finger: three channel half-widths behind its tip.
_BEHIND = -3.0


def _fastest_mm() -> float:
    """``λc = π·b·√(σ/(µ·V))`` with the paper's numbers, in mm."""
    return math.pi * _GAP_M * math.sqrt(_OIL_N_M / (_OIL_PA_S * _SPEED_M_S)) * 1000


def _sticking_share() -> float:
    """The particles that stuck (the seed aside) over the tries."""
    cluster = engine.grow(_HALF_RUN, _HALF, _SEED)
    return (len(cluster.xs) - 1) / cluster.contacts


CASES: tuple[Case, ...] = (
    Case(
        key="dimension",
        unit="",
        expected=lambda: _DLA,
        measured=lambda: engine.dimension(engine.grow(_PARTICLES, 1.0, _SEED)),
        tolerance=3 * _SCATTER / _DLA,
        sources=(_WIKI_DLA, _HALSEY, _WITTEN_SANDER),
        setting={"particles": _PARTICLES, "sticking": 1, "seed": _SEED},
    ),
    Case(
        key="sticking",
        unit="",
        expected=lambda: _HALF,
        measured=_sticking_share,
        # Three standard errors of a share near one half, √(1/(4N)), over it.
        tolerance=3 * math.sqrt(0.25 / _TRIES) / _HALF,
        sources=(_MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting={"particles": _HALF_RUN, "sticking": _HALF, "seed": _SEED},
    ),
    Case(
        key="fastest",
        unit="mm",
        expected=_fastest_mm,
        measured=lambda: engine.fastest_by_search(_GAP_M, _SPEED_M_S, _OIL_PA_S, _OIL_N_M) * 1000,
        # Golden sections of a flat maximum: the last digits of the search only.
        tolerance=1e-6,
        sources=(_BISCHOFBERGER, _RISTROPH_FORMULA, _WIKI_SAFFMAN_TAYLOR, _WIKI_HELE_SHAW),
        derived=True,
        setting={"gap_mm": _GAP_M * 1000, "speed_mm_s": _SPEED_M_S * 1000},
    ),
    Case(
        key="fjord",
        unit="mm",
        expected=lambda: _FJORD_MM,
        measured=lambda: engine.fastest_wavelength_m(_GAP_M, _SPEED_M_S, _OIL_PA_S, _OIL_N_M) / 2 * 1000,
        # The paper's uncertainties of λc and of W0, 9 % and 6 %, together.
        tolerance=math.hypot(0.09, 0.06),
        sources=(_RISTROPH_FJORD, _RISTROPH_FORMULA),
        setting={"gap_mm": _GAP_M * 1000, "speed_mm_s": _SPEED_M_S * 1000},
    ),
    Case(
        key="finger",
        unit="",
        expected=lambda: _HALF,
        measured=lambda: engine.finger_half_width(_BEHIND, _HALF),
        # The profile nears its asymptote as e^(πx/(2(1 − λ))): 5·10⁻⁵ at x = −3.
        tolerance=1e-4,
        sources=(_SAFFMAN, _GARDINER),
        setting={},
    ),
)

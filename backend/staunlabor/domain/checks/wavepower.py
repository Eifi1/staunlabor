"""Power from the swell, checked: what a metre of crest carries against Khedkar et al.'s formula, and Wikipedia's 36 kW for a
sea of 3 m and 8 s through the plain wave that carries as much; the wave's length; the widest strip of crest a heaving buoy can
empty, after Stansell and Pizer; and, derived, the buoy's own period from Kuchly et al.'s added mass and the strip left when its
way is short.

The task named Wikipedia's "Wave power" alone, which has the power of a sea and no limit for a buoy.

The page draws the browser port (``simulate/wavepower.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wave_power_buoy as engine

_CITE_ISWEC = (
    "K. Khedkar, N. Nangia, R. Thirumalaisamy, A. P. S. Bhalla, The inertial sea wave energy converter (ISWEC) technology: "
    "device-physics, multiphase modeling and simulations, arXiv:2005.06108v1 (2020)"
)
_URL_ISWEC = "https://arxiv.org/abs/2005.06108"
_CITE_LINE = (
    "P. Stansell, D. J. Pizer, Maximum wave-power absorption by attenuating line absorbers under volume constraints, "
    "arXiv:1112.3494"
)
_URL_LINE = "https://arxiv.org/abs/1112.3494"

_FLUX = Source(
    cite=f"{_CITE_ISWEC}, equation 40 (the formula written out)",
    url=_URL_ISWEC,
    quote="the wave power in the deep water limit can be expressed as P̄_wave = ρ_w g² H² T/(32π)",
)
_LENGTH = Source(
    cite=f"{_CITE_ISWEC}, equation 39 (the formula written out)",
    url=_URL_ISWEC,
    quote="In the deep water limit, where d > λ/2 and κd → ∞, Eqs. (35) and (38) become ω² = gκ or λ = gT²/2π",
)
_SEA = Source(
    cite="Wikipedia, “Wave power”, §Wave power formula (the formula written out)",
    url="https://en.wikipedia.org/wiki/Wave_power",
    quote="For example, consider moderate ocean swells, in deep water, a few km off a coastline, with a wave height of 3 m and "
    "a wave energy period of 8 s. Solving for power produces P ≈ 0.5 kW/(m³·s) (3·m)² (8·s) ≈ 36 kW/m",
)
_SAME = Source(
    cite="M. Gambarini, G. Agate, G. Ciaramella, E. Miglio, S. Maran, Modeling and optimization for arrays of water turbine OWC "
    "devices, arXiv:2403.14509, appendix B",
    url="https://arxiv.org/abs/2403.14509",
    quote="in order to obtain the same power flux, it is possible to approximate a spectrum described by parameters (H_s, T_e) "
    "by a monochromatic wave of height H = H_s/√2 and period T = T_e.",
)
_ADDED = Source(
    cite="S. Kuchly, W. Reino, K. McKee, S. Perrard, G. Pucci, A. Eddi, Resonance of an object floating within a surface "
    "wavefield, arXiv:2501.04857v2 (2025), equations 3 to 5",
    url="https://arxiv.org/abs/2501.04857",
    quote="To compute the added mass of a floating cylinder of radius R and submerged portion h_s, we instead compute the added "
    "mass of an immersed cylinder of height 2h_s and then divide by a factor of two",
)
_POINT = Source(
    cite=f"{_CITE_LINE}, §1",
    url=_URL_LINE,
    quote="It is well established from linear water-wave theory that the upper limit of the capture width of a heaving point "
    "absorber is λ/2π",
)
_SHORT = Source(
    cite=f"{_CITE_LINE}, §3.2, equation 50, with I(kl) = 1 for a point absorber (the formula written out)",
    url=_URL_LINE,
    quote="the maximum capture width of a volume-limited heaving line attenuator can be written as w = … "
    "kV/|A₀|·(2 − k²V/|A₀|·I(kl)), |A₀| > k²V I(kl)",
)
_FADES = Source(
    cite="J. Falnes, A. Kurniawan, Fundamental formulae for wave-energy conversion, R. Soc. Open Sci. 2 (2015) 140305, §7.2",
    url="https://doi.org/10.1098/rsos.140305",
    quote="σ≤1 is a factor that corrects for the diminishing of hydrodynamic pressure with distance below the water surface.",
)

#: The page's wave of 8 s, by hand: 2π/λ with λ = g·T²/(2π).
_LAMBDA_M = 9.81 * 8**2 / (2 * math.pi)
_K = 2 * math.pi / _LAMBDA_M
#: The draught that brings the buoy in step with it, as the page rounds it, m.
_DEEP_M = 13.8


def _own_s() -> float:
    """Kuchly et al.'s equation 5 with the added mass of their equation 3 for a body as flat as a coin. For a body as
    deep as the buoy that equation gives 7.8 s; the page takes the flat one for the buoy's flat bottom, and says so."""
    radius, flat = 5.0, 1e-4
    root = math.sqrt(1 - flat**2)
    shape = (root / flat - math.acos(flat)) / (math.acos(flat) - flat * root)
    added = 4 * math.pi * (flat * radius) * radius**2 / 3 * shape
    return 2 * math.pi * math.sqrt((_DEEP_M + added / 2 / (math.pi * radius**2)) / 9.81)


def _short_m() -> float:
    """Stansell and Pizer's equation 50 for 3 m of way, the volume lessened as the pressure at the buoy's bottom is."""
    volume = math.pi * 5**2 * 3 * math.exp(-_K * _DEEP_M)
    share = _K * volume / 0.75
    return share * (2 - _K * share)


def _best(**change: float) -> engine.BuoyFigures:
    """The page's buoy with the brake that takes most."""
    brake = engine.figures(engine.Buoy(**change)).best_brake
    return engine.figures(engine.Buoy(**change, brake=brake))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's wave and buoy, and what the case changes."""
    return {"height_m": 1.5, "period_s": 8.0, "draft_m": 5.0, "brake": 100.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="flux",
        unit="kW",
        # 1025 · 9.81² · 1.5² · 8/(32π) = 17 662 W.
        expected=lambda: 1025 * 9.81**2 * 1.5**2 * 8 / (32 * math.pi) / 1000,
        measured=lambda: engine.figures(engine.Buoy()).flux_kw,
        tolerance=1e-9,
        sources=(_FLUX,),
        setting=_setting(),
    ),
    Case(
        key="sea",
        unit="kW",
        expected=lambda: 36.0,
        # A plain wave 3 m/√2 high carries what a sea of 3 m significant height does.
        measured=lambda: engine.figures(engine.Buoy(height_m=2.12)).flux_kw,
        # Wikipedia rounds ρg²/(64π) = 0.49 up to 0.5: 2 %.
        tolerance=0.025,
        sources=(_SEA, _SAME),
        setting=_setting(height_m=2.12),
    ),
    Case(
        key="length",
        unit="m",
        # 9.81 · 64/(2π) = 99.92.
        expected=lambda: _LAMBDA_M,
        measured=lambda: engine.figures(engine.Buoy()).length_m,
        tolerance=1e-9,
        sources=(_LENGTH,),
        setting=_setting(),
    ),
    Case(
        key="own",
        unit="s",
        # 13.8 m of draught and 2.12 m of water moving along: 8.00 s.
        expected=_own_s,
        measured=lambda: engine.figures(engine.Buoy(draft_m=_DEEP_M)).own_s,
        # The source's formula taken for a very flat body, not the flattest.
        tolerance=1e-4,
        sources=(_ADDED,),
        derived=True,
        setting=_setting(draft_m=_DEEP_M),
    ),
    Case(
        key="widest",
        unit="m",
        # 99.92/(2π) = 15.90.
        expected=lambda: _LAMBDA_M / (2 * math.pi),
        measured=lambda: _best(height_m=0.5, draft_m=_DEEP_M).capture_m,
        # The draught is rounded to 10 cm, so the buoy is not quite in step.
        tolerance=1e-3,
        sources=(_POINT, _LENGTH),
        setting=_setting(height_m=0.5, draft_m=_DEEP_M, brake=27.6),
    ),
    Case(
        key="short",
        unit="m",
        # V = 78.5 m² · 3 m · 0.42 = 99.0 m³: k·V/A = 8.30, times 2 − 0.52: 12.27.
        expected=_short_m,
        measured=lambda: _best(draft_m=_DEEP_M).capture_m,
        tolerance=1e-3,
        sources=(_SHORT, _FADES),
        derived=True,
        setting=_setting(draft_m=_DEEP_M, brake=78.1),
    ),
)

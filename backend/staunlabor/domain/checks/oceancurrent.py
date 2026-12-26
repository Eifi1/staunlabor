"""Two states of one ocean, checked: the running flow under little fresh water, the fresh
water at which it ends and how much flows then, the weak flow the other way round, and,
with the exchange that does not ask for the density, both ends of the stretch with two states.

Read on 2026-12-26: S. Rahmstorf's paper of 1996 in a copy at MIT, whose equation 5 is
Stommel's quadratic (his temperatures are 1 for the south and 2 for the north); the notes
"Stommel model notes" of E. Tziperman's course at Harvard; W. Barham and I. Grooms
(arXiv:1705.06706). H. Stommel's own paper of 1961 stands behind a bot challenge at its
publisher; only its abstract was read, at Crossref. No source read solves the quadratic with
the exchange ``d``, so its two cases are derived and found here by search, not by the
engine's roots.

The page draws the browser port (``simulate/oceancurrent.ts``), held to this engine; what is
measured here is the engine's :func:`figures` at the rest its time loop goes to.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thermohaline as engine

_R_CITE = (
    "S. Rahmstorf, “On the freshwater forcing and transport of the Atlantic thermohaline circulation”, "
    "Climate Dynamics 12, 799–811 (1996)"
)
_R_URL = "https://wind.mit.edu/~jscott/AMOC/rahmstorf_96.pdf"
_H_CITE = "E. Tziperman, “Stommel model notes” (Harvard, EPS 281r, 2012)"
_H_URL = (
    "https://courses.seas.harvard.edu/climate/eli/Courses/EPS281r/Sources/Thermohaline-circulation/"
    "2-THC-Stommel-model-notes.pdf"
)

_QUADRATIC = Source(
    cite=f"{_R_CITE}, eq. (5)",
    url=_R_URL,
    quote="m = −½ kα(T₂ − T₁) ± √(¼[kα(T₂ − T₁)]² − kβS₀F₁)",
)
_END = Source(
    cite=f"{_R_CITE}, p. 802",
    url=_R_URL,
    quote="This solution branch ends in a saddle-node bifurcation (point S in Figs. 2 and 7) at a critical freshwater "
    "input of F₁ᶜʳⁱᵗ = kα²(T₂ − T₁)²/4βS₀ and a volume transport of mᶜʳⁱᵗ = kα(T₁ − T₂)/2.",
)
_HALF = Source(
    cite=f"{_R_CITE}, p. 802",
    url=_R_URL,
    quote="Note that the volume transport at the bifurcation is half the volume transport for zero freshwater forcing.",
)
_REVERSED = Source(
    cite=f"{_H_CITE}, p. 3",
    url=_H_URL,
    quote="Y = X/2 − 1/2 (X² + 4βFs/K)^(1/2) […] solution 3 is a weak reversed flow! (a bit of an artifact, it vanishes "
    "for more complex models).",
)
_SALT = Source(
    cite=f"{_H_CITE}, p. 2",
    url=_H_URL,
    quote="V1 dS1/dt = |q|(S2 − S1) − Fs […] q = K(ρ1 − ρ2) = K(−α∆T + β∆S).",
)
_FLUXES = Source(
    cite="W. Barham, I. Grooms, “An eddifying Stommel model: Fast eddy effects in a two-box ocean”, "
    "arXiv:1705.06706, §2",
    url="https://arxiv.org/abs/1705.06706",
    quote="In Stommel’s original model the fluxes between the boxes consists of diffusive fluxes proportional to the "
    "temperature and salinity differences, and advective fluxes associated with the large-scale ocean circulation whose "
    "rate is proportional to the magnitude of the density difference between the boxes",
)
_NUMBERS = Source(
    cite="S. Titz, T. Kuhlbrodt, S. Rahmstorf, U. Feudel, “On freshwater-dependent bifurcations in box models of the "
    "interhemispheric thermohaline circulation”, Tellus 54A, 89–98 (2002), §2.1",
    url="https://centaur.reading.ac.uk/111688/1/titz%20et%20al%202002%20Tellus.pdf",
    quote="α and β are expansion coefficients for temperature and salinity (α = 1.7×10⁻⁴ K⁻¹ and β = 0.8×10⁻³ psu⁻¹).",
)

#: By hand, not the engine's: the sources' numbers, and the page's flow of 1 Sv a degree.
_ALPHA, _BETA, _SALT_PSU = 1.7e-4, 0.8e-3, 35.0
_K = 1e6 / _ALPHA
_K_ALPHA_SV = 1.0


def _reversed_sv() -> float:
    """The notes' solution 3, with their signs: box 1 the cold one, ``X`` and ``Y`` below naught."""
    x = -_ALPHA * 20
    y = x / 2 - math.sqrt(x * x + 4 * _BETA * _SALT_PSU * 0.25e6 / _K) / 2
    return _K * (y - x) / 1e6


def _carried_sv(salt: float) -> float:
    """The fresh water that flow and exchange carry back at rest, with 20 degrees and 3 Sv of exchange."""
    return (abs(_K * (_ALPHA * 20 - _BETA * salt)) / 1e6 + 3) * salt / _SALT_PSU


def _hump_sv() -> float:
    """The most of it before the flow stands still, by thirds."""
    low, high = 0.0, _ALPHA * 20 / _BETA
    for _ in range(200):
        a, b = low + (high - low) / 3, high - (high - low) / 3
        if _carried_sv(a) < _carried_sv(b):
            low = a
        else:
            high = b
    return _carried_sv((low + high) / 2)


def _shown(sea: engine.Sea, let_go_psu: float = 0.0) -> engine.OceancurrentFigures:
    return engine.figures(sea, engine.rest_psu(sea, let_go_psu))


def _setting(sea: engine.Sea, state: str = "running") -> dict[str, float | str]:
    return {**asdict(sea), "state": state}


_PLAIN = engine.Sea(mixing_sv=0.0)
_EDGE = engine.Sea(fresh_sv=0.6, mixing_sv=0.0)
_PAGE = engine.Sea(fresh_sv=0.6)

CASES: tuple[Case, ...] = (
    Case(
        key="running",
        unit="Sv",
        expected=lambda: _K_ALPHA_SV * 20 / 2 + math.sqrt((_K_ALPHA_SV * 20) ** 2 / 4 - _K * _BETA * 35 * 0.25 / 1e6),
        measured=lambda: _shown(_PLAIN).flow_sv,
        tolerance=1e-6,
        sources=(_QUADRATIC, _NUMBERS),
        setting=_setting(_PLAIN),
    ),
    Case(
        key="stops",
        unit="Sv",
        expected=lambda: _K * _ALPHA**2 * 20**2 / (4 * _BETA * _SALT_PSU) / 1e6,
        measured=lambda: _shown(_EDGE).stop_sv,
        tolerance=1e-6,
        sources=(_END, _NUMBERS),
        setting=_setting(_EDGE),
    ),
    Case(
        key="half",
        unit="Sv",
        expected=lambda: 0.5 * _K_ALPHA_SV * 20,
        measured=lambda: _shown(_EDGE).weakest_sv,
        tolerance=1e-6,
        sources=(_HALF,),
        setting=_setting(_EDGE),
    ),
    Case(
        key="reversed",
        unit="Sv",
        expected=_reversed_sv,
        measured=lambda: _shown(_PLAIN, engine.SALT_PSU).flow_sv,
        tolerance=1e-6,
        sources=(_REVERSED, _NUMBERS),
        setting=_setting(_PLAIN, "stopped"),
    ),
    Case(
        key="stops_mixed",
        unit="Sv",
        expected=_hump_sv,
        measured=lambda: _shown(_PAGE).stop_sv,
        tolerance=1e-6,
        sources=(_FLUXES, _SALT),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="restarts",
        unit="Sv",
        # Where the flow stands still: ΔS = α·ΔT/β, and only the exchange carries.
        expected=lambda: _carried_sv(_ALPHA * 20 / _BETA),
        measured=lambda: _shown(_PAGE).restart_sv,
        tolerance=1e-6,
        sources=(_FLUXES, _SALT),
        setting=_setting(_PAGE, "stopped"),
        derived=True,
    ),
)

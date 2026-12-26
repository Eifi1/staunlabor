"""The rail without a gap, checked against Kerr's report on tracks that buckle in the heat (1978): the force that 50 K put into
its track, how far from a free end that track moves, the warming below which it cannot buckle, settled and freshly tamped, and how
far out it then stands. The kilometre's growth is worked out from the report's formula (derived).

The report reckons in kilograms-force and reads its results off curves, to half a kelvin and to a centimetre; the page solves the
same equations anew, which is what the tolerances of the last three are for.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rail_expansion as engine

_URL = "https://rosap.ntl.bts.gov/view/dot/11917/dot_11917_DS1.pdf"
_CITE = (
    "A. D. Kerr, “Thermal Buckling of Straight Tracks; Fundamentals, Analyses, and Preventive Measures”, Federal Railroad "
    "Administration, report FRA/ORD-78/49 (1978)"
)

_GROWTH = Source(
    cite=f"{_CITE}, §2, equation 2.1",
    url=_URL,
    quote="when a straight unconstrained rail of length L is subjected to a uniform temperature rise T₀, its length increases by "
    "ΔL = α T₀ L where α is the coefficient of linear thermal expansion.",
)
_FORCE = Source(
    cite=f"{_CITE}, §2, equation 2.2",
    url=_URL,
    quote="For example, for a railroad track with 132 lb. rails and a uniform temperature increase in the rails of 50 °C (90 °F), "
    "the axial compression force induced in both rails is P = 202 tonnes (222 tons).",
)
_STEEL = Source(
    cite=f"{_CITE}, §4, equation 4.2",
    url=_URL,
    quote="the standard rail steel constants E = 2.1 × 10⁶ kg/cm² = 3 × 10⁷ lb/in², α = 1.15 × 10⁻⁵ 1/C°",
)
_ENDS = Source(
    cite=f"{_CITE}, §2, example to equation 2.4",
    url=_URL,
    quote="the corresponding axial compression force is N = 202 tonnes (222 tons). With r₀ = 800 kg/m (538 lb/ft), it follows from "
    "eq. (2.4) that the corresponding b is 252 meters (828 ft).",
)
_SETTLED = Source(
    cite=f"{_CITE}, §6, problem 1",
    url=_URL,
    quote="assume that for an undisturbed track these values were found to be r₀ = 1000 kg/m, ρ₀ = 1200 kg/m. Then, according to "
    "Fig. 18, for a track with 132 lb rails a safe temperature increase is T_L = 48.5 °C = 87.5 °F.",
)
_TAMPED = Source(
    cite=f"{_CITE}, §6, problem 1",
    url=_URL,
    quote="Assuming that the experimentally determined values, for a freshly tamped track, are r₀ = 500 kg/m; ρ₀ = 600 kg/m then, "
    "according to Fig. 18, T_L = 33.5 °C (60 °F).",
)
_BOW = Source(
    cite=f"{_CITE}, §4, on figure 15 (132 lb track, r₀ = 1000 kg/m, ρ₀ = 900 kg/m)",
    url=_URL,
    quote="if the track should buckle for a temperature increase T₀ = 50 °C, then it will come to rest at the equilibrium "
    "configuration on branch LB with the largest lateral deflection v_max = 32 cm (12.5 in).",
)

#: A thousand kilograms-force a metre, kN/m.
_TON_M = 9.80665


def _setting(**values: float | str) -> dict[str, float | str]:
    """Kerr's track, 50 K warmer than laid, over the page's push."""
    out: dict[str, float | str] = {"rail_c": 70.0, "neutral_c": 20.0, "across_kn_m": 1.2 * _TON_M, "along_kn_m": _TON_M}
    return out | {"rail": "re132", "push_cm": 15.0} | values


def _figures(**values: float | str) -> engine.LongrailFigures:
    return engine.figures(engine.Track(**_setting(**values)))  # type: ignore[arg-type]


def _bow_cm() -> float:
    far = _figures(across_kn_m=0.9 * _TON_M).far
    return 100 * far.out_m if far else 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="growth",
        unit="cm",
        # 1.15e-5 · 100 000 cm · 35 = 40.25 cm.
        expected=lambda: 1.15e-5 * 100_000 * 35,
        measured=lambda: 100 * _figures(rail_c=60.0, neutral_c=25.0, rail="uic60").free_m,
        tolerance=1e-9,
        sources=(_GROWTH, _STEEL),
        derived=True,
        setting=_setting(rail_c=60.0, neutral_c=25.0, rail="uic60", across_kn_m=12.0, along_kn_m=10.0),
    ),
    Case(
        key="force",
        unit="t",
        # 2.1e6 · 2 · 83.55 · 1.15e-5 · 50 = 201.8 t.
        expected=lambda: 202.0,
        measured=lambda: _figures().force_n / (1000 * _TON_M),
        # The source rounds to whole tonnes.
        tolerance=0.005,
        sources=(_FORCE, _STEEL),
        setting=_setting(),
    ),
    Case(
        key="ends",
        unit="m",
        # 201.8 t / 0.8 t/m = 252.2 m.
        expected=lambda: 252.0,
        measured=lambda: _figures(along_kn_m=0.8 * _TON_M).breathing_m,
        tolerance=0.005,
        sources=(_ENDS, _FORCE),
        setting=_setting(along_kn_m=0.8 * _TON_M),
    ),
    Case(
        key="settled",
        unit="K",
        # The page: 48.6.
        expected=lambda: 48.5,
        measured=lambda: _figures().least.rise_k,
        tolerance=0.01,
        sources=(_SETTLED, _STEEL),
        setting=_setting(),
    ),
    Case(
        key="tamped",
        unit="K",
        # The page: 33.4.
        expected=lambda: 33.5,
        measured=lambda: _figures(across_kn_m=0.6 * _TON_M, along_kn_m=0.5 * _TON_M).least.rise_k,
        tolerance=0.01,
        sources=(_TAMPED, _STEEL),
        setting=_setting(across_kn_m=0.6 * _TON_M, along_kn_m=0.5 * _TON_M),
    ),
    Case(
        key="bow",
        unit="cm",
        # The page: 31.8.
        expected=lambda: 32.0,
        measured=_bow_cm,
        tolerance=0.02,
        sources=(_BOW, _STEEL),
        setting=_setting(across_kn_m=0.9 * _TON_M),
    ),
)

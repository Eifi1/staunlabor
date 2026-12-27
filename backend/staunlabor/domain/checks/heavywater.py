"""The ice cube that sinks, checked: heavy ice as a table has it and as a molecule's weight foretells it; heavy water against
ordinary; the half-and-half mixture and its molecules; and how far an ordinary cube stands out.

The expected values are the sources' printed ones, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import heavy_water as engine

_HEAVY_WATER = "https://en.wikipedia.org/wiki/Heavy_water"

_TABLE = Source(
    cite="C. McBride, J. L. Aragones, E. G. Noya and C. Vega, “A study of the influence of isotopic substitution on the melting "
    "point and temperature of maximum density of water …”, arXiv:1211.1529, Table 5, the column of ice at its melting point",
    url="https://arxiv.org/abs/1211.1529",
    quote="D2O (experiment) … 1.018 … densities in units of g/cm3",
)
_PLACES = Source(
    cite="U. Maitra and R. N. Zare, “Fall and Rise of a D₂O Ice Cube in Liquid H₂O”, Resonance, May 2016, p. 454",
    url="https://web.stanford.edu/group/Zarelab/publinks/942.pdf",
    quote="It should be greater than H2O ice by the ratio of the molecular weight of D2O divided by the molecular weight of H2O, "
    "that is (20/18) × 916.72 kg m–3 = 1018.58 kg m–3.",
)
_DENSER = Source(
    cite="English Wikipedia, “Heavy water”, on its physical properties",
    url=_HEAVY_WATER,
    quote="Heavy water is 10.6% denser than ordinary water",
)
_SEMIHEAVY = Source(
    cite="English Wikipedia, “Semiheavy water”, infobox",
    url="https://en.wikipedia.org/wiki/Semiheavy_water",
    quote="Density … 1.054 g cm−3",
)
_HALF = Source(
    cite="English Wikipedia, “Heavy water”, section “Semiheavy water”",
    url=_HEAVY_WATER,
    quote="Water containing 50% 1H and 50% 2H in its hydrogen, is actually about 50% HDO and 25% each of H2O and D2O, in dynamic "
    "equilibrium.",
)
_ICE = Source(
    cite="English Wikipedia, “Ice”, on its physical properties",
    url="https://en.wikipedia.org/wiki/Ice",
    quote="its solid form—ice frozen at atmospheric pressure—is approximately 8.3% less dense than its liquid form",
)


def _setting(cube_pct: float, glass_pct: float) -> dict[str, float | str]:
    return {"cube_pct": cube_pct, "glass_pct": glass_pct}


def _of(cube_pct: float, glass_pct: float) -> engine.HeavywaterFigures:
    return engine.figures(engine.Glass(cube_pct, glass_pct))


CASES: tuple[Case, ...] = (
    Case(
        key="heavy_ice",
        unit="g/cm³",
        expected=lambda: 1.018,
        measured=lambda: _of(100, 0).cube_kg_m3 / 1000,
        # The table rounds to three places.
        tolerance=0.0005,
        sources=(_TABLE,),
        setting=_setting(100.0, 0.0),
    ),
    Case(
        key="places",
        unit="kg/m³",
        expected=lambda: 1018.58,
        measured=lambda: _of(100, 0).cube_kg_m3,
        # An estimate, as if both molecules took exactly the same room and weighed 20 and 18.
        tolerance=0.0015,
        sources=(_PLACES,),
        setting=_setting(100.0, 0.0),
    ),
    Case(
        key="denser",
        unit="%",
        expected=lambda: 10.6,
        measured=lambda: 100 * (_of(100, 100).glass_kg_m3 / _of(100, 0).glass_kg_m3 - 1),
        # The page's two waters are near their melting points, 0 and 3.8 °C.
        tolerance=0.005,
        sources=(_DENSER,),
        setting=_setting(100.0, 100.0),
    ),
    Case(
        key="semiheavy",
        unit="g/cm³",
        expected=lambda: 1.054,
        measured=lambda: _of(100, 50).glass_kg_m3 / 1000,
        # The page's half-and-half mixture against a figure for HDO alone, which cannot be had pure.
        tolerance=0.002,
        sources=(_SEMIHEAVY,),
        setting=_setting(100.0, 50.0),
    ),
    Case(
        key="half",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: _of(50, 0).hdo_pct,
        # The mixed-in ordinary water has 156 heavy atoms in a million of its own.
        tolerance=1e-6,
        sources=(_HALF,),
        setting=_setting(50.0, 0.0),
    ),
    Case(
        key="ordinary",
        unit="%",
        expected=lambda: 8.3,
        measured=lambda: 100 - _of(0, 0).submerged_pct,
        # The source rounds to two figures.
        tolerance=0.005,
        sources=(_ICE,),
        setting=_setting(0.0, 0.0),
    ),
)

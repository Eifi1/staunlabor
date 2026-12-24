"""Quicksand, checked: the weight of a mixture of quartz and water, by the formula of soil mechanics; the push of
water that sets a bed of grains afloat, against the 0.624 a paper states for its own; half a body under in a mixture
twice as heavy, against the study of 2005; ninety-nine hundredths of a swimmer under in plain water; where on a body
the surface stands (derived, from de Leva's table of the body's parts); and the load that would take a person under
(derived, from Archimedes).

The study itself (Khaldoun, Eiser, Wegdam and Bonn, *Nature* 437, 635) is behind a paywall and was not read beyond its
abstract and the journal's summary. The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quicksand_buoyancy as engine

_URL_SOIL = "https://en.wikipedia.org/wiki/Soil_mechanics"
_URL_QUICK = "https://en.wikipedia.org/wiki/Quicksand"

_MIXTURE = Source(
    cite="Wikipedia, “Soil mechanics”, §Mass-volume relations",
    url=_URL_SOIL,
    quote="Void ratio, e, is the ratio of the volume of voids to the volume of solids … From the above definitions, "
    "some useful relationships can be derived by use of basic algebra. ρ = (Gs + S·e)·ρw/(1 + e)",
)
_QUARTZ = Source(
    cite="Wikipedia, “Quartz”, table of properties",
    url="https://en.wikipedia.org/wiki/Quartz",
    quote="Specific gravity: 2.65; variable 2.59–2.63 in impure varieties",
)
_TWICE = Source(
    cite="Wikipedia, “Quicksand”, §Properties",
    url=_URL_QUICK,
    quote="Quicksand has a density of about 2 grams per cubic centimeter, whereas the density of the human body is "
    "only about 1 gram per cubic centimeter. At that level of density, sinking beyond about waist height in "
    "quicksand is impossible.",
)
_HALF = Source(
    cite="Nature 437 (2005), 635, Editorial Summary “Sand trap” of Khaldoun, Eiser, Wegdam and Bonn, “Liquefaction "
    "of quicksand under stress”",
    url="https://www.nature.com/articles/437635a",
    quote="But there is good news: a simple test shows that it is impossible to sink beads with a density of 1 g per "
    "ml. So animals and humans, with a similar average density, will not be drawn into quicksand completely. They "
    "should sink only half-way.",
)
_LEVEL = Source(
    cite="Wikipedia, “Quicksand”, lead",
    url=_URL_QUICK,
    quote="In accordance with Archimedes' principle, objects in liquefied sand sink to the level at which the weight "
    "of the object is equal to the weight of the displaced soil/water mix",
)
_CRITICAL = Source(
    cite="E. Catalano, B. Chareyre, E. Barthélemy, “Pore-scale modeling of fluid-particles interaction and emerging "
    "poromechanical effects”, arXiv:1304.4895, §4.1 (the grains' density, 2600 kg/m³, in its table 4)",
    url="https://arxiv.org/abs/1304.4895",
    quote="This situation occurs when the hydraulic gradient equalizes the so-called critical gradient ic = "
    "(γsat − γf)/γf … where γsat indicates the specific weight of the mixture: γsat = γs (1 − n) + γf (n) … "
    "Considering the initial porosity of the suspension, n = 0.61, we can directly evaluate the critical gradient of "
    "the simulated suspension: ic = 0.624.",
)
_QUICK = Source(
    cite="Wikipedia, “Seepage”, §Pressures",
    url="https://en.wikipedia.org/wiki/Seepage",
    quote="For a surface layer, the vertical effective stress becomes zero within the layer when the upward hydraulic "
    "gradient is equal to the critical gradient.",
)
_SWIMMER = Source(
    cite="B. S. Rushall, “Flotation in Swimming: the Forgotten Technique Modifier”, Swimming Science Bulletin 36, San "
    "Diego State University",
    url="https://coachsci.sdsu.edu/swim/bullets/float36.htm",
    quote="For example, if a 99 kg person displaces 100 kg of water when fully immersed, the specific gravity of the "
    "individual would be .99 (99/100). The volume of the person above the surface would weigh 1 kg.",
)
_LEVA = Source(
    cite="P. de Leva, “Adjustments to Zatsiorsky-Seluyanov's segment inertia parameters”, Journal of Biomechanics 29 "
    "(1996), 1223–1230, table 4, males",
    url="https://doi.org/10.1016/0021-9290(95)00178-6",
    quote="Adjusted parameters for females … and males (M; 73.0 kg, 1.741 m). Segment masses are relative to body mass … [longitudinal length (mm), mass (%):] LPT, OMPH to MIDH: "
    "145.7, 11.17 … Thigh: 422.2, 14.16 … Shank: 434.0, 4.33 … Foot: 1.37",
)
_FLOATS = Source(
    cite="Wikipedia, “Archimedes' principle”, §Principle of flotation",
    url="https://en.wikipedia.org/wiki/Archimedes%27_principle",
    quote="Any floating object displaces its own weight of fluid.",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "solids": 0.6,
        "grain_kg_m3": 2650.0,
        "gradient": 1.2,
        "who": "man",
        "body_kg_m3": 1000.0,
        "load_kg": 0.0,
    }
    out.update(values)
    return out


#: The share of grains that makes the mixture exactly twice as dense as water: 1000/1650.
_TWICE_SOLIDS = 1000 / 1650


def _figures(**values: float | str) -> engine.QuicksandFigures:
    return engine.figures(engine.Setup(**_setting(**values)))  # type: ignore[arg-type]


def _waist_m() -> float:
    """The feet's height is the stature less the other parts; then shank, thigh and the piece of the lower trunk
    whose share fills up 1000/1990 of the body."""
    feet = 1.741 - (0.4340 + 0.4222 + 0.1457 + 0.2155 + 0.2421 + 0.2429)
    legs = 2 * (0.0137 + 0.0433 + 0.1416)
    return feet + 0.4340 + 0.4222 + 0.1457 * (1000 / 1990 - legs) / 0.1117


def _balance_kg() -> float:
    """What the mixture carries at the depth the page gives with 72.27 kg on the man: person and load, no more."""
    shown = _figures(load_kg=72.27)
    return engine.buoyancy_n("man", 1000.0, shown.density, shown.depth_m) / 9.80665 - 73.0


CASES: tuple[Case, ...] = (
    Case(
        key="density",
        unit="kg/m³",
        # Three fifths grains are e = 0.4/0.6 = 2/3: (2.65 + 2/3)/(1 + 2/3) · 1000 = 1990.
        expected=lambda: (2.65 + 2 / 3) / (1 + 2 / 3) * 1000,
        measured=lambda: _figures().density,
        # The same mixture by another formula: only the last bits may differ.
        tolerance=1e-9,
        sources=(_MIXTURE, _QUARTZ, _TWICE),
        setting=_setting(),
    ),
    Case(
        key="critical",
        unit="",
        expected=lambda: 0.624,
        measured=lambda: _figures(solids=0.39, grain_kg_m3=2600.0).critical_gradient,
        # The paper's figure is exact: 1.6 · 0.39.
        tolerance=1e-9,
        sources=(_CRITICAL, _QUICK),
        setting=_setting(solids=0.39, grain_kg_m3=2600.0),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: _figures(solids=_TWICE_SOLIDS).share,
        # One gram and two grams a millilitre: exactly half.
        tolerance=1e-9,
        sources=(_HALF, _TWICE, _LEVEL),
        setting=_setting(solids=_TWICE_SOLIDS),
    ),
    Case(
        key="water",
        unit="",
        expected=lambda: 99 / 100,
        measured=lambda: _figures(solids=0.0, body_kg_m3=990.0).share,
        # The source's own ratio.
        tolerance=1e-9,
        sources=(_SWIMMER, _FLOATS),
        setting=_setting(solids=0.0, body_kg_m3=990.0),
    ),
    Case(
        key="waist",
        unit="m",
        # 0.0386 + 0.4340 + 0.4222 + 0.1457 · (0.50251 − 0.3972)/0.1117 = 1.0322 m.
        expected=_waist_m,
        measured=lambda: _figures().depth_m,
        # The same sum by another hand.
        tolerance=1e-9,
        sources=(_LEVA, _LEVEL),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="load",
        unit="kg",
        # 73 L of the mixture weigh 73 · 1.99 = 145.27 kg; 73 kg of them carry the man.
        expected=lambda: 73 * 1.99 - 73,
        measured=_balance_kg,
        # Through the depth and back: rounding only.
        tolerance=1e-9,
        sources=(_FLOATS, _TWICE),
        derived=True,
        setting=_setting(load_kg=72.27),
    ),
)

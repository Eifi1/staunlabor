"""Does hot water freeze before cold?, checked: the measured cooling of the beaker the page has (Burridge and Linden 2016) from 21.8
and from 84.7 °C; what Kell found evaporated from an open vacuum flask, as a review of 2025 reports it; and, under a lid, Newton's law
to 0 °C, the time the freezing takes and the chance that the hot water has the first ice, all three derived.

Two of the engine's numbers, from the surface to the air and through the glass, are fitted to Burridge and Linden's three times, so
their two cases say that the model can follow the measurement, not that it foretells it. Kell's own paper was not open to us, and the
review does not say up to when he weighed: the page's number is what has gone by 0 °C.

No time loop on the page: it asks the port (``simulate/mpemba.ts``), held to this engine by ``simulate/cases``. The expected values are
worked out here from the sources' numbers and formulas, not by the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mpemba_effect as engine

_BURRIDGE = Source(
    cite="H. C. Burridge, P. F. Linden, “Questioning the Mpemba effect: hot water does not cool more quickly than cold”, "
    "Sci. Rep. 6, 37665 (2016), Methods, Experiments",
    url="https://doi.org/10.1038/srep37665",
    quote="three samples of water each of mass 400 g (measured to an accuracy of within 0.1%) were placed within glass beakers "
    "of approximate diameter D = 9.0 cm; filling the beaker with a water depth of approximately H = 6.3 cm. … initial "
    "temperatures Ti = {21.8, 57.3, 84.7} °C, respectively. … The thermostat on the freezer was set to −18 °C. … the time taken "
    "for the temperature of each sample to first fall to 0 °C denoted as t0 = {6397, 9504, 10812}s, respectively.",
)
_KELL = Source(
    cite="G. Teza, J. Bechhoefer, A. Lasanta, O. Raz, M. Vucelja, “Speedups in nonequilibrium thermal relaxation: Mpemba and "
    "related effects”, arXiv 2502.01758 (2025), on G. S. Kell, Am. J. Phys. 37, 564 (1969)",
    url="https://arxiv.org/abs/2502.01758",
    quote="Kell supposed that evaporation was responsible and, indeed, measured a 6% percent mass loss in an experiment with "
    "water at 80 ◦ C put into a widemouthed, open Dewar flask and set outside at a temperature of −6.5 ◦ C.",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of cooling”, §Standard formulation",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling#Standard_formulation",
    quote="By defining r = 1/τ = hA/C, the differential equation becomes Ṫ = r(T_env − T(t)), … Solving the "
    "initial-value problem using separation of variables gives T(t) = T_env + (T(0) − T_env)e^{−rt}.",
)
_WATER = Source(
    cite="Wikipedia, “Specific heat capacity”, introduction",
    url="https://en.wikipedia.org/wiki/Specific_heat_capacity",
    quote="Liquid water has one of the highest specific heat capacities among common substances, about "
    "4184 J⋅kg−1⋅K−1 at 20 °C",
)
_FUSION = Source(
    cite="Wikipedia, “Enthalpy of fusion”, introduction",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="For example, when melting 1 kg of ice (at 0 °C under a wide range of pressures), 333.55 kJ of energy is "
    "absorbed with no temperature change.",
)
_BROWNRIDGE = Source(
    cite="J. D. Brownridge, “A search for the Mpemba effect: When hot water freezes faster then cold water”, arXiv 1003.3185 "
    "(2010), abstract",
    url="https://arxiv.org/abs/1003.3185",
    quote="When both specimens supercool and the spontaneous freezing temperature of the hot water is higher than that of the "
    "cold water, then the hot water will usually freeze first, if all other conditions are equal and remain so during cooling.",
)

#: The beaker's surface and wall, m², its water, kg, and what it loses per degree under a lid, W/K: the page's 10 + 4.5 W/(m²·K)
#: from the surface and 4.5 through glass.
_TOP = math.pi * 0.045**2
_SIDE = math.pi * 0.09 * 0.063
_MASS = 1000 * _TOP * 0.063
_LIDDED = 14.5 * _TOP


def _closed_chance() -> float:
    """At −12.5 °C, both freezing temperatures even between 0 and −12 °C: over the air the hot water starts at 102.5 K and the
    cold at 47.5 K, so the hot one is first where ``θ_cold < r·θ_hot``, ``r = 47.5/102.5``: a triangle of the square from 0.5 to 12.5 K."""
    r = 47.5 / 102.5
    return (r * 12.5 - 0.5) ** 2 / (2 * r * 12**2)


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "hot_c": 90.0,
        "cold_c": 35.0,
        "air_c": -18.0,
        "wall_w_m2k": 0.0,
        "lid": "open",
        "below_k": 0.0,
        "seed": 1.0,
        "run": 0.0,
    }
    out.update(values)
    return out


_MEASURED = engine.Setup(hot_c=84.7, cold_c=21.8, wall_w_m2k=4.5, below_k=0.0)
_GLASS = engine.Setup(lid=True, wall_w_m2k=4.5, below_k=0.0)

CASES: tuple[Case, ...] = (
    Case(
        key="measured_cold",
        unit="min",
        expected=lambda: 6397 / 60,
        measured=lambda: engine.figures(_MEASURED, 0).cold.zero_min,
        # A measurement, and the model is fitted to it only as a whole: 4 % low here.
        tolerance=0.05,
        sources=(_BURRIDGE,),
        setting=_setting(hot_c=84.7, cold_c=21.8, wall_w_m2k=4.5),
    ),
    Case(
        key="measured_hot",
        unit="min",
        expected=lambda: 10_812 / 60,
        measured=lambda: engine.figures(_MEASURED, 0).hot.zero_min,
        # The same: 4 % low here too, the middle temperature 1 % high.
        tolerance=0.05,
        sources=(_BURRIDGE,),
        setting=_setting(hot_c=84.7, cold_c=21.8, wall_w_m2k=4.5),
    ),
    Case(
        key="evaporated",
        unit="",
        expected=lambda: 0.06,
        measured=lambda: engine.figures(engine.Setup(hot_c=80.0, air_c=-6.5, below_k=0.0), 0).hot.lost_zero,
        # Another vessel, one digit, and until when it was weighed is not said: 8 % against 6 %.
        tolerance=0.4,
        sources=(_KELL,),
        setting=_setting(hot_c=80.0, air_c=-6.5),
    ),
    Case(
        key="newton",
        unit="min",
        # m·c/(hA)·ln((90 + 18)/18), hA with the glass wall.
        expected=lambda: _MASS * 4184 / (_LIDDED + 4.5 * _SIDE) * math.log(108 / 18) / 60,
        measured=lambda: engine.figures(_GLASS, 0).hot.zero_min,
        # Under a lid the steps are exact: rounding only.
        tolerance=1e-9,
        sources=(_NEWTON, _WATER, _BURRIDGE),
        derived=True,
        setting=_setting(lid="lid", wall_w_m2k=4.5),
    ),
    Case(
        key="freezing",
        unit="min",
        # m·L/(hA·18 K): the same for both waters.
        expected=lambda: _MASS * 333_550 / ((_LIDDED + 4.5 * _SIDE) * 18) / 60,
        measured=lambda: engine.figures(_GLASS, 0).hot.solid_min - engine.figures(_GLASS, 0).hot.first_min,
        tolerance=1e-9,
        sources=(_FUSION, _NEWTON),
        derived=True,
        setting=_setting(lid="lid", wall_w_m2k=4.5),
    ),
    Case(
        key="luck",
        unit="",
        expected=_closed_chance,
        measured=lambda: engine.figures(engine.Setup(lid=True, air_c=-12.5), 0).chance_first,
        # The page counts pairs over 200 freezing temperatures each, a sum for an area.
        tolerance=1e-3,
        sources=(_BROWNRIDGE, _NEWTON),
        derived=True,
        setting=_setting(lid="lid", air_c=-12.5, below_k=12.0),
    ),
)

"""Milk now or later?, checked: the black coffee after ten minutes against
Newton's law of cooling's solution, the milk poured in against Richmann's rule,
the two mugs' ends against the two put together in either order, milk as warm
as the room against the textbook's tie, and how fast milk on the table must
warm to turn the answer.

The functions the page calls through its port (``simulate/coffee.ts``):
``black_c``, ``mug_c`` and ``turning_half_s``. The expected values are worked
out here from the sources' formulas, the heat capacities typed in from the
sources and the page's mug, never from the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import coffee as engine

_NEWTON = Source(
    cite="Wikipedia, “Newton's law of cooling”, §Standard formulation",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling#Standard_formulation",
    quote="By defining r = 1/τ = hA/C, the differential equation becomes Ṫ = r(T_env − T(t)), … Solving the "
    "initial-value problem using separation of variables gives T(t) = T_env + (T(0) − T_env)e^{−rt}.",
)
_LUMPED = Source(
    cite="Wikipedia, “Newton's law of cooling”, §First-order transient response of lumped-capacitance objects",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling#First-order_transient_response_of_lumped-capacitance_objects",
    quote="The heat capacitance C may be written in terms of the object's specific heat capacity, c (J/kg-K), and "
    "mass, m (kg). The time constant is then τ = mc/(hA).",
)
_WATER = Source(
    cite="Wikipedia, “Specific heat capacity”, introduction",
    url="https://en.wikipedia.org/wiki/Specific_heat_capacity",
    quote="Liquid water has one of the highest specific heat capacities among common substances, about "
    "4184 J⋅kg−1⋅K−1 at 20 °C",
)
_MILK = Source(
    cite="Engineering ToolBox, “Food and Foodstuff - Specific Heat”, row “Milk, cow - whole pasteurized”",
    url="https://www.engineeringtoolbox.com/specific-heat-capacity-food-d_295.html",
    quote="Food | Specific Heat - above freezing (btu/(lb oF)) | (kJ/(kg oC)) | (kcal/(kg oC)) | Specific Heat - "
    "below freezing … Milk, cow - whole pasteurized | 0.9 | 3.77 | 0.9 | 0.47 | 1.97 | 0.47",
)
_RICHMANN = Source(
    cite="Wikipedia (de), “Richmannsche Mischungsregel”, §Allgemeine Formulierung",
    url="https://de.wikipedia.org/wiki/Richmannsche_Mischungsregel#Allgemeine_Formulierung",
    quote="Unter der Bedingung, dass keine Aggregatzustandsänderung auftritt und das System abgeschlossen ist, also "
    "insbesondere kein Wärmeaustausch mit der Umgebung stattfindet, gilt: … Die nach der Mischungstemperatur "
    "aufgelöste Formel ist dann: T_m = (m₁·c₁·T₁ + m₂·c₂·T₂)/(m₁·c₁ + m₂·c₂)",
)
_GEORGE_NOW = Source(
    cite="G. H. George, “Coffee Cooling: An example of first order ordinary differential equations”, Memorial "
    "University of Newfoundland, 2015, p. 1 (after S. Dudzic, Mathematics in School 42(3), 2013)",
    url="https://www.engr.mun.ca/~ggeorge/CoffeeCooling.pdf",
    quote="If the milk is added immediately (at t = 0), then T(t) = T_R + ((V_c T_c + V_m T_m)/(V_c + V_m) − T_R) "
    "e^{−kt}",
)
_GEORGE_LATER = Source(
    cite="G. H. George, “Coffee Cooling: An example of first order ordinary differential equations”, Memorial "
    "University of Newfoundland, 2015, p. 1",
    url="https://www.engr.mun.ca/~ggeorge/CoffeeCooling.pdf",
    quote="If the milk is added at some subsequent time t = t₁, then T(t₁⁻) = T_R + (T_C − T_R) e^{−kt₁}, "
    "T(t₁⁺) = (V_c T(t₁⁻) + V_m T_m)/(V_c + V_m)",
)
_GEORGE_TIE = Source(
    cite="G. H. George, “Coffee Cooling: An example of first order ordinary differential equations”, Memorial "
    "University of Newfoundland, 2015, p. 2",
    url="https://www.engr.mun.ca/~ggeorge/CoffeeCooling.pdf",
    quote="Therefore the time t1 at which one adds milk at room temperature to cooling coffee has no effect at all "
    "on the subsequent temperature of the milk/coffee mixture! … This independence disappears if the milk is kept "
    "at a temperature other than room temperature. If the milk is colder than room temperature, then delaying its "
    "addition cools the coffee down faster.",
)
_MASS = Source(
    cite="R. Israel, P. Saltzman and S. Wagon, “Cooling Coffee Without Solving Differential Equations”, Conclusion",
    url="https://dtkaplan.github.io/QR-A/www/Cooling_Coffee_without_Solving_Different.pdf",
    quote="Our work assumes that coffee, with or without milk, obeys the same cooling law. This might not be "
    "entirely realistic. … Also the addition of milk changes the mass, and therefore the time required for a "
    "one-degree drop in temperature.",
)
_BESIDE = Source(
    cite="R. Israel, P. Saltzman and S. Wagon, “Cooling Coffee Without Solving Differential Equations”, Introduction",
    url="https://dtkaplan.github.io/QR-A/www/Cooling_Coffee_without_Solving_Different.pdf",
    quote="If the milk were not kept cold but simply sat beside the coffee in an open container, then there should "
    "be no difference in the two methods. … But by staying cold until it is added, the milk is exempt from any heat "
    "absorption while the coffee cools; this exemption makes it seem reasonable that the patient strategy leads to "
    "a cooler mixed liquid.",
)

#: Water's (Wikipedia) and whole milk's (Engineering ToolBox, 3.77 kJ/(kg·°C)),
#: J/(kg·K), typed in from the sources rather than read from the engine.
_WATER_C = 4184.0
_MILK_C = 3770.0
#: The page's mug, ``hA`` in W/K, and the exhibit: 200 g of coffee at 90 °C,
#: 50 g of milk at 5 °C, a room at 20 °C, ten minutes.
_HA = 0.5
_COFFEE_KG, _MILK_KG = 0.2, 0.05
_COFFEE_C, _FRIDGE_C, _ROOM_C = 90.0, 5.0, 20.0
_WAIT_S = 600.0
#: The wait for the turning case: five minutes, where milk on the table can turn it.
_SHORT_S = 300.0


def _newton(start: float, room: float, heat_j_k: float, t: float) -> float:
    """T(t) = T_env + (T(0) − T_env)·e^{−rt}, r = hA/C, C = m·c."""
    return room + (start - room) * math.exp(-_HA / heat_j_k * t)


def _richmann(m1: float, c1: float, t1: float, m2: float, c2: float, t2: float) -> float:
    """T_m = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂)."""
    return (m1 * c1 * t1 + m2 * c2 * t2) / (m1 * c1 + m2 * c2)


_COFFEE_J_K = _COFFEE_KG * _WATER_C
_BOTH_J_K = _COFFEE_KG * _WATER_C + _MILK_KG * _MILK_C


def _now(milk_c: float, wait: float = _WAIT_S) -> float:
    """Mixed at once, then one body of both heat capacities for the wait."""
    mixed = _richmann(_COFFEE_KG, _WATER_C, _COFFEE_C, _MILK_KG, _MILK_C, milk_c)
    return _newton(mixed, _ROOM_C, _BOTH_J_K, wait)


def _later(milk_c: float, wait: float = _WAIT_S) -> float:
    """Black for the wait, then the milk as it is by then."""
    black = _newton(_COFFEE_C, _ROOM_C, _COFFEE_J_K, wait)
    return _richmann(_COFFEE_KG, _WATER_C, black, _MILK_KG, _MILK_C, milk_c)


def _turning_hand() -> float:
    """The half-time of milk on the table at which the two mugs end equal
    after five minutes: the milk warming toward the room by Newton's
    solution, ``r = ln 2/t½``; found by halving the interval between a
    half-time that turns it (later warmer) and one that does not."""

    def later_wins(half_s: float) -> bool:
        warmed = _ROOM_C + (_FRIDGE_C - _ROOM_C) * math.exp(-math.log(2) / half_s * _SHORT_S)
        return _later(warmed, _SHORT_S) > _now(_FRIDGE_C, _SHORT_S)

    return bisect(later_wins, 1.0, 3600.0, 200)


def _cups(**fields: float | str) -> engine.Cups:
    return engine.Cups(
        coffee_kg=_COFFEE_KG,
        milk_kg=_MILK_KG,
        coffee_c=_COFFEE_C,
        fridge_c=_FRIDGE_C,
        room_c=_ROOM_C,
        mug_w_k=_HA,
        **fields,  # type: ignore[arg-type]
    )


def _setting(milk: str, time_s: float, pour_s: float | None = None, **more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the exhibit's mugs (the amounts, the
    room, the wait), where the milk waits, when the right mug's milk goes in,
    and the clock, held there."""
    wait = more.get("wait_s", _WAIT_S)
    return {
        "coffee_kg": _COFFEE_KG,
        "milk_kg": _MILK_KG,
        "room_c": _ROOM_C,
        "wait_s": wait,
        "milk": milk,
        "pour_s": wait if pour_s is None else pour_s,
        "time_s": time_s,
        **{k: v for k, v in more.items() if k != "wait_s"},
    }


_TURNING_S = _turning_hand()

CASES: tuple[Case, ...] = (
    Case(
        key="black",
        unit="°C",
        expected=lambda: _newton(_COFFEE_C, _ROOM_C, _COFFEE_J_K, _WAIT_S),
        measured=lambda: engine.black_c(_cups(), _WAIT_S),
        tolerance=1e-12,
        sources=(_NEWTON, _LUMPED, _WATER),
        setting=_setting("fridge", _WAIT_S),
    ),
    Case(
        key="mix",
        unit="°C",
        expected=lambda: _richmann(_COFFEE_KG, _WATER_C, _COFFEE_C, _MILK_KG, _MILK_C, _FRIDGE_C),
        measured=lambda: engine.mug_c(_cups(), 0.0, 0.0),
        tolerance=1e-12,
        sources=(_RICHMANN, _WATER, _MILK),
        setting=_setting("fridge", 0.0),
    ),
    Case(
        key="now",
        unit="°C",
        expected=lambda: _now(_FRIDGE_C),
        measured=lambda: engine.mug_c(_cups(), 0.0, _WAIT_S),
        tolerance=1e-12,
        sources=(_GEORGE_NOW, _RICHMANN, _LUMPED, _NEWTON),
        derived=True,
        setting=_setting("fridge", _WAIT_S),
    ),
    Case(
        key="later",
        unit="°C",
        expected=lambda: _later(_FRIDGE_C),
        measured=lambda: engine.mug_c(_cups(), _WAIT_S, _WAIT_S),
        tolerance=1e-12,
        sources=(_GEORGE_LATER, _NEWTON, _LUMPED, _RICHMANN),
        derived=True,
        setting=_setting("fridge", _WAIT_S),
    ),
    Case(
        key="room",
        unit="K",
        expected=lambda: _now(_ROOM_C) - _later(_ROOM_C),
        measured=lambda: (
            engine.mug_c(_cups(milk="room"), 0.0, _WAIT_S) - engine.mug_c(_cups(milk="room"), _WAIT_S, _WAIT_S)
        ),
        # A difference of two temperatures near 60 °C: their last bits, over 2.7.
        tolerance=1e-12,
        sources=(_GEORGE_TIE, _MASS, _LUMPED),
        derived=True,
        setting=_setting("room", _WAIT_S),
    ),
    Case(
        key="turn",
        unit="s",
        expected=lambda: _TURNING_S,
        measured=lambda: engine.turning_half_s(_cups(milk="table", wait_s=_SHORT_S)) or math.nan,
        # Two hundred halvings of an hour: the case's own root to the last bits;
        # the engine's is a closed form.
        tolerance=1e-9,
        sources=(_GEORGE_TIE, _BESIDE, _NEWTON),
        derived=True,
        setting=_setting("table", _SHORT_S, wait_s=_SHORT_S, milk_half_s=_TURNING_S),
    ),
)

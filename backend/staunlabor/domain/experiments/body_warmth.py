"""Why the shrew is always eating (the page ``shrew``): a mammal keeps itself at 37 °C, and what that costs, in food a day
against its own weight, from the smallest shrew to the elephant.

**The fire at rest** is Kleiber's, ``B = 3.4·M^(3/4)`` watts, ``M`` in kilograms (English Wikipedia, "Kleiber's law").

**The warmth lost** goes with the difference to the air, ``C·(37 °C − T_a)`` (the model of Scholander and Irving, as
Fristoe and others describe it, *PNAS* 112, 15934, 2015, abstract). The conductance ``C`` is that of 24 species of
mammals, ``log C = 0.691 − 0.505·log W`` in cal/(g h °C), ``W`` in grams (Herreid and Kessel, *Comparative Biochemistry
and Physiology* 21, 405, 1967, abstract): over the whole body it grows nearly with the root of the mass. ``fur`` is how
much better than that average a coat holds the warmth.

**The day** (:func:`awake_w`). Moving about warms as well, so an animal makes the larger of the two: ``ACTIVITY`` times
its fire at rest, or what the air takes. ``ACTIVITY = 3`` is this page's choice: Speakman (*Proceedings of the Nutrition
Society* 56, 1119, 1997) finds a day in the wild at 3.27 times the rest in small mammals, most often 2 to 3 times.

**The food**: Pernetta (*Acta Theriologica* 21, 481, 1976) reckons a shrew's prey with 75 % water and 5.00 kcal for a dry
gram (earthworms, snails) and measured that a white-toothed shrew uses 89.4 % of what it eats: 4.68 kJ a gram. The same
food for every size, so that only the size counts; an elephant's is green stuff.

**The cold sleep** (:func:`night`). With its heating off the body cools as ``c·M·dT/dt = r(T) − C·(T − T_a)``, ``r`` the
fire at rest slowed by ``Q10`` for ten degrees, until 12 °C, which it then holds (the Etruscan shrew's lowest, English
Wikipedia); at the end it is warmed up again at once. Classical Runge–Kutta in ``NIGHT_STEPS`` steps. The conductance stays
the waking animal's, as Geiser found in most (*Annual Review of Physiology* 66, 239, 2004, abstract).

**The reserve**: a share of the body as fat, 37 kJ a gram (English Wikipedia, "Food energy"), against the day's use.

Left out: that shrews of the genus Sorex burn far more than Kleiber's line, up to three times at rest; nests and burrows,
wind and wet fur, sweat and panting, growth and young; the warmth lost while the body is warmed up again; and that the
conductance line was not made for elephants, whose bare skin and ears are there to lose heat.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Kleiber's law: watts at one kilogram, and the power.
KLEIBER_W = 3.4
KLEIBER_POWER = 0.75
#: Herreid and Kessel's line for mammals, cal/(g h °C) over grams, both as decimal logarithms.
CONDUCTANCE_LOG = 0.691
CONDUCTANCE_POWER = -0.505
CAL_J = 4.184
#: The body's temperature awake, °C (assumed for every size), and the lowest in the cold sleep.
BODY_C = 37.0
COLD_BODY_C = 12.0
#: A waking day's fire against the rest's (assumed, within the range of the measured ones).
ACTIVITY = 3.0
#: The prey: kcal in a dry gram, its share of water, the share the animal can use; J in a fresh gram.
PREY_KCAL = 5.0
PREY_WATER = 0.75
PREY_USED = 0.894
FOOD_J_G = PREY_KCAL * 1000 * CAL_J * (1 - PREY_WATER) * PREY_USED
FAT_J_G = 37_000.0
#: The heat capacity of animal tissue, J/(kg K); how much ten degrees slow a living body (assumed, of 2 to 3).
TISSUE_J_KG_K = 3500.0
Q10 = 2.5
NIGHT_STEPS = 480
DAY_S = 86_400.0

#: Body weight, g, and food a day against it, of shrews in captivity: Pernetta's table 1, without the row fed on dried
#: meat, which he left out of his fit too. And an elephant's: about 150 kg a day (English Wikipedia, "African bush
#: elephant"; its "Elephant" has "as much as 300 kg"), here at 6 t.
MEASURED = (
    (5.0, 1.1),
    (10.0, 1.3),
    (3.5, 1.86),
    (20.1, 0.5),
    (21.0, 0.96),
    (28.0, 0.42),
    (15.8, 1.16),
    (14.1, 0.58),
    (13.8, 0.58),
    (17.6, 0.72),
    (11.1, 0.89),
    (10.9, 0.77),
    (8.0, 0.93),
    (5.1, 1.33),
    (3.6, 3.3),
    (3.6, 1.61),
    (5.4, 1.52),
    (3.6, 1.5),
    (4.8, 1.85),
    (3.0, 2.03),
    (3.66, 1.27),
    (3.35, 3.84),
    (6.5, 1.0),
    (8.0, 1.24),
    (11.8, 1.29),
    (7.8, 1.14),
    (9.2, 1.05),
    (11.0, 0.62),
    (8.33, 1.42),
    (10.0, 1.03),
)
ELEPHANT_KG = 6000.0
ELEPHANT_SHARE = 0.025

#: The bounds: the Etruscan shrew to a bull elephant, kg; the air, °C; the coat; the fat's share; the hours cold.
MASS_KG = (0.0018, ELEPHANT_KG)
AIR_C = (-20.0, 30.0)
FUR = (0.5, 3.0)
FAT = (0.02, 0.3)
COLD_H = (0.0, 12.0)


@dataclass(frozen=True)
class Setup:
    """An animal's mass, kg, the air, °C, its coat against the average, the share of fat and the hours asleep cold."""

    mass_kg: float = 0.008
    air_c: float = 10.0
    fur: float = 1.0
    fat: float = 0.1
    cold_h: float = 0.0


@dataclass(frozen=True)
class Night:
    """The cold sleep: the body's temperature at its end, °C, the heat made in it and the heat to warm up again, J."""

    end_c: float
    heat_j: float
    wake_j: float


@dataclass(frozen=True)
class Figures:
    """The fire at rest, the loss and the waking fire, W; the day's energy, J; the food, g and as a share of the body;
    how long the fat lasts, h; the air below which rest alone no longer warms, °C; the time constant of cooling, s;
    from which mass on rest alone keeps warm in this air, kg; the cold sleep and what it saves of a day whose same hours are
    slept warm."""

    rest_w: float
    loss_w: float
    awake_w: float
    day_j: float
    food_g: float
    food_share: float
    fast_h: float
    critical_c: float
    cooling_s: float
    warm_from_kg: float
    night: Night | None
    saved: float


def _checked(setup: Setup) -> None:
    for value, (lowest, highest), what in (
        (setup.mass_kg, MASS_KG, "a mass in kilograms"),
        (setup.air_c, AIR_C, "the air in °C"),
        (setup.fur, FUR, "a coat against the average"),
        (setup.fat, FAT, "the share of fat"),
        (setup.cold_h, COLD_H, "the cold sleep in hours"),
    ):
        if not lowest <= value <= highest:
            raise ValueError(f"{what} is {lowest:g} to {highest:g}")


def rest_w(mass_kg: float) -> float:
    """The fire at rest, W: Kleiber's law."""
    return KLEIBER_W * mass_kg**KLEIBER_POWER


def conductance_w_k(mass_kg: float, fur: float) -> float:
    """The warmth the whole body loses for each degree of difference, W/K."""
    per_gram = 10**CONDUCTANCE_LOG * CAL_J / 3600
    return per_gram * (1000 * mass_kg) ** (1 + CONDUCTANCE_POWER) / fur


def loss_w(setup: Setup) -> float:
    """What the air takes from the warm body, W."""
    return conductance_w_k(setup.mass_kg, setup.fur) * (BODY_C - setup.air_c)


def awake_w(setup: Setup) -> float:
    """The waking fire, W: what moving about makes anyway, or more if the air takes more."""
    return max(ACTIVITY * rest_w(setup.mass_kg), loss_w(setup))


def night(setup: Setup) -> Night:
    """The cold sleep: the body cools by its time constant, stops at 12 °C and is warmed up at the end."""
    rest = rest_w(setup.mass_kg)
    leak = conductance_w_k(setup.mass_kg, setup.fur)
    store = TISSUE_J_KG_K * setup.mass_kg
    dt = setup.cold_h * 3600 / NIGHT_STEPS

    def fire(body: float) -> float:
        return rest * Q10 ** ((body - BODY_C) / 10)

    def slope(body: float) -> float:
        return (fire(body) - leak * (body - setup.air_c)) / store

    def made(body: float) -> float:
        # At the lowest it heats what the air takes; anywhere above it only idles.
        return max(fire(body), leak * (body - setup.air_c)) if body <= COLD_BODY_C else fire(body)

    body, heat = BODY_C, 0.0
    for _ in range(NIGHT_STEPS):
        k1 = slope(body)
        k2 = slope(body + dt / 2 * k1)
        k3 = slope(body + dt / 2 * k2)
        k4 = slope(body + dt * k3)
        # Never over 37 °C: a body that makes more than it loses sheds the rest.
        after = min(BODY_C, max(COLD_BODY_C, body + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)))
        heat += dt * (made(body) + made(after)) / 2
        body = after
    return Night(body, heat, store * (BODY_C - body))


def figures(setup: Setup) -> Figures:
    """Everything the page shows for one animal in one air."""
    _checked(setup)
    grams = 1000 * setup.mass_kg
    rest, awake = rest_w(setup.mass_kg), awake_w(setup)
    leak = conductance_w_k(setup.mass_kg, setup.fur)
    cold = night(setup) if setup.cold_h > 0 else None
    day = awake * (DAY_S - 3600 * setup.cold_h) + (cold.heat_j + cold.wake_j if cold else 0.0)
    food = day / FOOD_J_G
    # The same hours asleep but warm: the fire at rest, or more if the air takes more.
    warm = awake * (DAY_S - 3600 * setup.cold_h) + max(rest, loss_w(setup)) * 3600 * setup.cold_h
    # Where the two powers cross: 3.4·M^0.75 = C(1 kg)·M^0.495·ΔT.
    at_one_kg = conductance_w_k(1.0, setup.fur) * (BODY_C - setup.air_c) / KLEIBER_W
    return Figures(
        rest_w=rest,
        loss_w=loss_w(setup),
        awake_w=awake,
        day_j=day,
        food_g=food,
        food_share=food / grams,
        fast_h=setup.fat * grams * FAT_J_G / day * 24,
        critical_c=BODY_C - rest / leak,
        cooling_s=TISSUE_J_KG_K * setup.mass_kg / leak,
        warm_from_kg=math.pow(at_one_kg, 1 / (KLEIBER_POWER - 1 - CONDUCTANCE_POWER)),
        night=cold,
        saved=max(0.0, 1 - day / warm),
    )

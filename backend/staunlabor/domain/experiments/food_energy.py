"""A bar of chocolate lifts a car: how much energy is in food, told as a height.

A portion of food, its energy counted from what it is made of, and two ways to spend that energy: a machine
without losses lifts a car with all of it, or a person climbs stairs on it, whose muscles make work of about a
quarter and heat of the rest.

**The label** (:func:`figures`, ``energy_kj``). Atwater's general factors, as the FAO gives them: 17 kJ a gram of
protein, 37 a gram of fat, 17 a gram of carbohydrate (*Food energy: methods of analysis and conversion factors*, FAO
Food and Nutrition Paper 77, 2003, §3.5.1). What 100 g hold is the United States' table as Wikipedia's articles
"Chocolate", "Butter", "Banana" and "Cucumber" print it; ``table_kj`` is that table's own energy, which for fruit and
vegetables uses factors of their own and comes out lower.

**The bomb** (``sample_kj``, ``rise_k``). A gram of the food, dried, burnt in oxygen under two litres of water: the
heats of combustion of Wikipedia's "Atwater system" (sucrose 16.53 kJ/g, starch 17.36, cow's milk fat 38.5, cow's milk
protein 23.0) taken for every sugar, every other carbohydrate, every fat and every protein. The water takes it all: a
real bomb's steel takes a part, which is why it is calibrated.

**The height** (``height_m``): ``h = η·E/(m·g)``, all of it for the machine, a quarter for muscles (Wikipedia, "Human
power": "an average of 25% over many minutes"). Counted is only what the muscles use for the climb. What the resting
body uses meanwhile, about 80 W, is worked out apart (``climb_with_rest_m``), at a labourer's 75 W of work.

**The same energy elsewhere**: hours at rest, a bath's degrees, petrol, a lithium-ion battery.

Left out: that no food is taken up whole and at once, the way down, the weight of the crane, and what a person should
eat, on which this module says nothing. There is no time loop, all is closed form.
"""

from __future__ import annotations

from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

__all__ = ["EnergyFigures", "Food", "Setup", "figures"]

#: The general factors, kJ a gram, and the kilocalorie, kJ.
PROTEIN_KJ_G = 17.0
FAT_KJ_G = 37.0
CARBOHYDRATE_KJ_G = 17.0
KCAL_KJ = 4.184
#: What a gram gives when it burns, kJ.
BURNT_PROTEIN_KJ_G = 23.0
BURNT_FAT_KJ_G = 38.5
BURNT_SUGAR_KJ_G = 16.53
BURNT_STARCH_KJ_G = 17.36
#: The water round the bomb, kg, and its heat capacity, kJ/(kg·K).
BOMB_WATER_KG = 2.0
WATER_KJ_KG_K = 4.184
#: What a body uses at rest, W, and the work a labourer keeps up for a shift, W.
REST_W = 80.0
WORK_W = 75.0
#: Petrol and a good lithium-ion battery, kJ a gram: the upper end of the usual 0.36 to 0.875 (Wikipedia, "Energy
#: density"); its table has one kind, with silicon nanowires, at 1.566.
PETROL_KJ_G = 46.4
BATTERY_KJ_G = 0.875
#: A full bath, litres: this page's own figure.
BATH_L = 150.0

WAYS = ("lift", "climb")
GRAMS = (10.0, 250.0)
CAR_KG = (600.0, 2000.0)
PERSON_KG = (40.0, 120.0)
EFFICIENCY = (0.18, 0.26)


@dataclass(frozen=True)
class Food:
    """What 100 g hold, g, and the energy the table gives for them, kJ."""

    water: float
    protein: float
    fat: float
    carbohydrate: float
    sugars: float
    table_kj: float


FOODS = {
    "chocolate": Food(1.5, 7.6, 29.7, 59.4, 51.5, 2240.0),
    "butter": Food(16.0, 0.85, 81.1, 0.06, 0.06, 717.0 * KCAL_KJ),
    "banana": Food(74.91, 1.09, 0.33, 22.84, 12.23, 371.0),
    "cucumber": Food(95.23, 0.65, 0.11, 3.63, 1.67, 65.0),
}


@dataclass(frozen=True)
class Setup:
    """The food and how much of it, g; which way its energy goes; the car's and the person's mass, kg; and the share of
    it that muscles make work of."""

    food: str = "chocolate"
    grams: float = 100.0
    way: str = "lift"
    car_kg: float = 1000.0
    person_kg: float = 70.0
    efficiency: float = 0.25

    def __post_init__(self) -> None:
        if self.food not in FOODS:
            raise ValueError(f"the food is one of {', '.join(FOODS)}")
        if self.way not in WAYS:
            raise ValueError(f"the way is one of {', '.join(WAYS)}")
        for name, value, (least, most) in (
            ("the portion, g,", self.grams, GRAMS),
            ("the car, kg,", self.car_kg, CAR_KG),
            ("the person, kg,", self.person_kg, PERSON_KG),
            ("the muscles' share", self.efficiency, EFFICIENCY),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class EnergyFigures:
    """The portion's energy, kJ and kcal, the table's, kJ, and the share of it in fat; a dried gram burnt, kJ, and how
    much warmer the water gets, K; what goes into height and into heat, kJ, and the height, m; how long the climb takes,
    h, and its height with the resting body fed too, m (none for the car); the same energy as hours at rest, as degrees
    of a bath, as petrol, g, and as battery, kg."""

    energy_kj: float
    energy_kcal: float
    table_kj: float
    fat_share: float
    sample_kj: float
    rise_k: float
    lifted_kj: float
    heat_kj: float
    height_m: float
    climb_h: float | None
    climb_with_rest_m: float | None
    rest_h: float
    bath_k: float
    petrol_g: float
    battery_kg: float


def _sample_kj(food: Food) -> float:
    """A gram of the food without its water, burnt whole, kJ."""
    burnt = (
        BURNT_PROTEIN_KJ_G * food.protein
        + BURNT_FAT_KJ_G * food.fat
        + BURNT_SUGAR_KJ_G * food.sugars
        + BURNT_STARCH_KJ_G * (food.carbohydrate - food.sugars)
    )
    return burnt / (100.0 - food.water)


def figures(setup: Setup) -> EnergyFigures:
    """Everything the page says of a portion and what is done with it."""
    food = FOODS[setup.food]
    portion = setup.grams / 100.0
    fat = FAT_KJ_G * food.fat * portion
    energy = fat + (PROTEIN_KJ_G * food.protein + CARBOHYDRATE_KJ_G * food.carbohydrate) * portion
    climbs = setup.way == "climb"
    lifted = energy * setup.efficiency if climbs else energy
    weight_kn = (setup.person_kg if climbs else setup.car_kg) * G / 1000.0
    height = lifted / weight_kn
    # The muscles draw WORK_W/η for the work, the rest of the body REST_W beside it.
    muscles_w = WORK_W / setup.efficiency
    sample = _sample_kj(food)
    return EnergyFigures(
        energy_kj=energy,
        energy_kcal=energy / KCAL_KJ,
        table_kj=food.table_kj * portion,
        fat_share=fat / energy,
        sample_kj=sample,
        rise_k=sample / (BOMB_WATER_KG * WATER_KJ_KG_K),
        lifted_kj=lifted,
        heat_kj=energy - lifted,
        height_m=height,
        climb_h=lifted / WORK_W / 3.6 if climbs else None,
        climb_with_rest_m=height * muscles_w / (muscles_w + REST_W) if climbs else None,
        rest_h=energy / REST_W / 3.6,
        bath_k=energy / (BATH_L * WATER_KJ_KG_K),
        petrol_g=energy / PETROL_KJ_G,
        battery_kg=energy / BATTERY_KJ_G / 1000.0,
    )

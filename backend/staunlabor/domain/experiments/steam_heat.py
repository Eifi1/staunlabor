"""The heat hidden in steam (the page ``steamburn``): a gram of steam against a gram of boiling water, and a jug of milk heated by either.

**A gram** (``gram_figures``): steam at 100 °C first turns into water of 100 °C and gives off the latent heat ``L``; then that water cools and
gives off ``c·(100 − T)``, which is all that a gram of boiling water has to give (Wikipedia, "Latent heat", "Properties of water").

**A jug of milk** (``figures``): the milk takes up ``m·c_M·(T_Z − T_0)``; each gram let in gives off ``x·L + c·(100 − T_Z)``, with ``x`` the share
of the steam that is vapour, not droplets, and naught for boiling water. The masses follow; derived.

**The run** (``moment``) is drawn, not timed: the two grams give off heat at one rate, both jugs take in the same mass a second until the
steam's is done, and the rest of the boiling water is then poured faster. Real rates differ.

Held against a coffee school's weighing of milk before and after steaming, and against the steam table on Wikipedia.

Left out: how fast skin takes the heat up, how much steam reaches it and how deep it goes, so a burn is not computed; the heat lost to
the jug and the air, steam that escapes, the foam's air; ``L`` and ``c`` are held constant, the pressure is one atmosphere. Closed forms.
"""

from __future__ import annotations

from dataclasses import dataclass, replace

__all__ = ["GramFigures", "Moment", "Setup", "SteamFigures", "figures", "gram_figures", "moment"]

#: The latent heat of water at 100 °C, J/g, and the heat capacities of water and of whole milk, J/(g·K).
LATENT_J_G = 2257.0
WATER_J_G_K = 4.184
MILK_J_G_K = 3.77
#: Where water boils at one atmosphere, °C.
BOIL_C = 100.0
#: The part of the milk's run in which both jugs take in the same mass.
STEAM_PART = 0.6

SCENES = ("gram", "milk")
END_C = (0.0, 90.0)
MILK_G = (100.0, 400.0)
START_C = (2.0, 20.0)
GOAL_C = (40.0, 75.0)
DRY = (0.7, 1.0)


@dataclass(frozen=True)
class Setup:
    """What is shown; how far the gram cools, °C; the milk, g, its temperature before and after, °C, and the steam's share of vapour."""

    scene: str = "gram"
    end_c: float = 0.0
    milk_g: float = 200.0
    start_c: float = 5.0
    goal_c: float = 60.0
    dry: float = 1.0

    def __post_init__(self) -> None:
        if self.scene not in SCENES:
            raise ValueError(f"the scene is one of {', '.join(SCENES)}")
        for name, value, (least, most) in (
            ("the gram's end, °C,", self.end_c, END_C),
            ("the milk, g,", self.milk_g, MILK_G),
            ("the milk's start, °C,", self.start_c, START_C),
            ("the milk's goal, °C,", self.goal_c, GOAL_C),
            ("the share of vapour", self.dry, DRY),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class GramFigures:
    """What a gram gives off down to a temperature, J: condensing, cooling, both; and how many times the cooling the others are."""

    latent_j: float
    water_j: float
    steam_j: float
    latent_times: float
    times: float


@dataclass(frozen=True)
class SteamFigures:
    """The gram's figures; the milk's heat, kJ; the steam and the boiling water that bring it, g and as shares of the milk; and how warm
    the milk is, °C, when as much boiling water has gone in as steam was needed."""

    gram: GramFigures
    heat_kj: float
    steam_g: float
    water_g: float
    steam_share: float
    water_share: float
    cold_c: float


@dataclass(frozen=True)
class Moment:
    """A moment of the run: its phase; the heat given off, J, or the mass let in, g, on either side; both temperatures, °C; and the share
    of the steam's gram that is water by now."""

    phase: str
    steam: float
    water: float
    steam_c: float
    water_c: float
    condensed: float


def gram_figures(end_c: float) -> GramFigures:
    """A gram of steam and a gram of boiling water, both cooled to ``end_c``."""
    if not END_C[0] <= end_c <= END_C[1]:
        raise ValueError(f"the gram's end, °C, is {END_C[0]:g} to {END_C[1]:g}")
    water = WATER_J_G_K * (BOIL_C - end_c)
    steam = LATENT_J_G + water
    return GramFigures(
        latent_j=LATENT_J_G, water_j=water, steam_j=steam, latent_times=LATENT_J_G / water, times=steam / water
    )


def _mixed_c(setup: Setup, grams: float, latent_j_g: float) -> float:
    """The milk's temperature, °C, with so many grams at 100 °C let in, each bringing so much latent heat."""
    milk = setup.milk_g * MILK_J_G_K
    heat = milk * setup.start_c + grams * (latent_j_g + WATER_J_G_K * BOIL_C)
    return heat / (milk + grams * WATER_J_G_K)


def figures(setup: Setup) -> SteamFigures:
    """Everything the page says of a setting."""
    heat = setup.milk_g * MILK_J_G_K * (setup.goal_c - setup.start_c)
    cooling = WATER_J_G_K * (BOIL_C - setup.goal_c)
    steam = heat / (setup.dry * LATENT_J_G + cooling)
    water = heat / cooling
    return SteamFigures(
        gram=gram_figures(setup.end_c),
        heat_kj=heat / 1000.0,
        steam_g=steam,
        water_g=water,
        steam_share=steam / setup.milk_g,
        water_share=water / setup.milk_g,
        cold_c=_mixed_c(setup, steam, 0.0),
    )


def _gram_moment(setup: Setup, progress: float) -> Moment:
    gram = gram_figures(setup.end_c)
    given = gram.steam_j * progress
    water = min(given, gram.water_j)
    if progress >= 1.0:
        phase = "done"
    elif given >= LATENT_J_G:
        phase = "cooling"
    elif given >= gram.water_j:
        phase = "condensing"
    else:
        phase = "both"
    return Moment(
        phase=phase,
        steam=given,
        water=water,
        steam_c=BOIL_C - max(0.0, given - LATENT_J_G) / WATER_J_G_K,
        water_c=BOIL_C - water / WATER_J_G_K,
        condensed=min(1.0, given / LATENT_J_G),
    )


def _milk_moment(setup: Setup, progress: float) -> Moment:
    shown = figures(setup)
    steam = shown.steam_g * min(1.0, progress / STEAM_PART)
    rest = max(0.0, progress - STEAM_PART) / (1.0 - STEAM_PART)
    water = steam + (shown.water_g - shown.steam_g) * rest
    phase = "done" if progress >= 1.0 else "pouring" if progress >= STEAM_PART else "both"
    return Moment(
        phase=phase,
        steam=steam,
        water=water,
        steam_c=_mixed_c(setup, steam, setup.dry * LATENT_J_G),
        water_c=_mixed_c(setup, water, 0.0),
        condensed=1.0,
    )


def moment(setup: Setup, progress: float) -> Moment:
    """The drawing at a share of the run, naught to one."""
    if not 0.0 <= progress <= 1.0:
        raise ValueError("the progress is 0 to 1")
    at = _gram_moment(setup, progress) if setup.scene == "gram" else _milk_moment(setup, progress)
    return replace(at, phase="ready") if progress == 0.0 else at

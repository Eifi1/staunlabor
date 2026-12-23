"""Three gears in one hub, checked: a three-speed hub's low and high gear, 3 to
4 and 4 to 3, against Sheldon Brown's account; the high gear of a real hub with
other teeth, the Sturmey-Archer SW with 20 and 52, against the 38.4 % Wikipedia
gives for it; the ring held and the sun driven, and the carrier held, against
Wikipedia's ratios, with the teeth of its animation, 24, 16 and 56; and the
torque the axle must take in low gear, against Wikipedia's torques (derived).

The expected values are the sources' numbers or fractions, written by hand; what
is measured is the engine's :func:`figures`, the numbers the page shows through
its port (``simulate/planetary.ts``).
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import planetary_gear as engine

_URL_EPI = "https://en.wikipedia.org/wiki/Epicyclic_gearing"
_URL_BROWN = "https://www.sheldonbrown.com/internal-gears.html"

_CAGE = Source(
    cite="Sheldon Brown, “Internal-Gear Hubs”, §How an internal-gear hub works",
    url=_URL_BROWN,
    quote="As the planet gears, attached to a part called a “planet cage”, revolve, the gear ring revolves 4 times "
    "for every 3 times the planet cage goes around. (Some models have different ratios.)",
)
_LOW = Source(
    cite="Sheldon Brown, “Internal-Gear Hubs”, §How an internal-gear hub works",
    url=_URL_BROWN,
    quote="Low Gear has the sprocket driving the gear ring, while the planet cage drives the hub. Thus, the wheel "
    "turns 3 times for every 4 revolutions of the sprocket, lowering the gear by 25%.",
)
_HIGH = Source(
    cite="Sheldon Brown, “Internal-Gear Hubs”, §How an internal-gear hub works",
    url=_URL_BROWN,
    quote="High Gear shifts the sprocket's drive to the planet cage, while the gear ring continues to drive the hub "
    "shell. Thus, the hub turns around 4 times for every 3 sprocket revolutions, giving a 33% gear increase.",
)
_SW = Source(
    cite="Wikipedia, “Sturmey-Archer”, on the SW hub",
    url="https://en.wikipedia.org/wiki/Sturmey-Archer",
    quote="Compared to the AW's 25% reduction in first gear, direct-drive second gear, and 33.33% overdrive 3rd gear, "
    "the SW offered slightly wider gearing, referred to by Brian Hayes as “super-wide” gearing, with 27.7% reduction "
    "for first gear, direct-drive second, and taller 38.4% overdrive third gear.",
)
_SW_TEETH = Source(
    cite="sheldonbrown.com, on the Sturmey-Archer SW hub",
    url="https://www.sheldonbrown.com/sw.html",
    quote="the SW's pinions have 15 teeth, but would normally be designed with 16 to match the 52-tooth ring and "
    "20-tooth sun",
)
_RING_HELD = Source(
    cite="Wikipedia, “Epicyclic gearing”, §Gear speed ratios of conventional epicyclic gearing",
    url=_URL_EPI,
    quote="If the ring gear is held stationary and the sun gear is used as the input, the planet carrier will be the "
    "output. The gear ratio in this case will be 1/(1 + Nr/Ns) = Ns/(Ns + Nr) … This is the lowest gear ratio "
    "attainable with an epicyclic gear train.",
)
_CARRIER_HELD = Source(
    cite="Wikipedia, “Epicyclic gearing”, §Gear speed ratios of conventional epicyclic gearing",
    url=_URL_EPI,
    quote="So, with the planetary carrier locked, one turn of the sun gear results in −Ns/Nr turns of the ring gear.",
)
_TEETH = Source(
    cite="Wikipedia, “Epicyclic gearing”, §Gear ratio of reversed epicyclic gearing, the animation's caption",
    url=_URL_EPI,
    quote="epicyclic gearing with 56-tooth ring gear locked (1), 24-tooth sun gear locked (2), carrier with 16-tooth "
    "planetary gears locked (3) and direct drive (4)",
)
_TORQUE = Source(
    cite="Wikipedia, “Epicyclic gearing”, §Torque ratios of standard epicyclic gearing",
    url=_URL_EPI,
    quote="τs = τr Ns/Nr … For all three, these are the torques applied to the mechanism (input torques).",
)
_AXLE = Source(
    cite="Wikipedia, “Hub gear”, §Principle of operation",
    url="https://en.wikipedia.org/wiki/Hub_gear",
    quote="The hub axle of a hub gear (unlike that of a derailleur system) will carry torque in all gears except "
    "direct drive, and so must be securely braced against rotation.",
)

#: The hub's low and high gear with the page's teeth, the SW's and the animation's gears.
_LOW_GEAR = engine.Gear()
_HIGH_GEAR = engine.Gear(driver="carrier", output="ring")
_SW_HIGH = engine.Gear(sun=20, planet=16, planets=3, driver="carrier", output="ring")
_RING_GEAR = engine.Gear(sun=24, planet=16, planets=4, held="ring", driver="sun", output="carrier")
_BACK_GEAR = engine.Gear(sun=24, planet=16, planets=4, held="carrier", driver="sun", output="ring")


def _setting(g: engine.Gear) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "sun": float(g.sun),
        "planet": float(g.planet),
        "planets": float(g.planets),
        "held": g.held,
        "driver": g.driver,
        "output": g.output,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="low",
        unit="",
        # The wheel turns 3 times for 4 of the sprocket.
        expected=lambda: 3 / 4,
        measured=lambda: engine.figures(_LOW_GEAR).ratio,
        tolerance=1e-12,
        sources=(_LOW, _CAGE),
        setting=_setting(_LOW_GEAR),
    ),
    Case(
        key="high",
        unit="",
        # The wheel turns 4 times for 3 of the sprocket.
        expected=lambda: 4 / 3,
        measured=lambda: engine.figures(_HIGH_GEAR).ratio,
        tolerance=1e-12,
        sources=(_HIGH, _CAGE),
        setting=_setting(_HIGH_GEAR),
    ),
    Case(
        key="super_wide",
        unit="",
        # 38.4 % faster; by the teeth 72/52 = 1.3846, which the source cuts after three digits.
        expected=lambda: 1.384,
        measured=lambda: engine.figures(_SW_HIGH).ratio,
        tolerance=1e-3,
        sources=(_SW, _SW_TEETH),
        setting=_setting(_SW_HIGH),
    ),
    Case(
        key="ring_held",
        unit="",
        # 24/(24 + 56) = 0.3.
        expected=lambda: 24 / (24 + 56),
        measured=lambda: engine.figures(_RING_GEAR).ratio,
        tolerance=1e-12,
        sources=(_RING_HELD, _TEETH),
        setting=_setting(_RING_GEAR),
    ),
    Case(
        key="backwards",
        unit="",
        # −24/56 = −0.4286: against the sun.
        expected=lambda: -24 / 56,
        measured=lambda: engine.figures(_BACK_GEAR).ratio,
        tolerance=1e-12,
        sources=(_CARRIER_HELD, _TEETH),
        setting=_setting(_BACK_GEAR),
    ),
    Case(
        key="axle",
        unit="",
        # The ring's torque times 20/60: a third of what the sprocket brings.
        expected=lambda: 20 / 60,
        measured=lambda: engine.figures(_LOW_GEAR).hold,
        # 1/0.75 − 1 loses a digit or two.
        tolerance=1e-12,
        sources=(_TORQUE, _AXLE),
        derived=True,
        setting=_setting(_LOW_GEAR),
    ),
)

"""The string of lights with a gap (the page ``lightstring``): what one burnt-out lamp does to the others, wired in three ways.

Three strings hang on the same supply, with as many lamps of the same power; in each the same lamps have burnt out.

* **In a row** (series). One path for the current: it is the same in every lamp, and the lamps' voltages add up to the supply's
  (English Wikipedia, "Series and parallel circuits"). A burnt-out lamp breaks the path, and every lamp is dark.
* **In a row, each lamp with a bridge.** A wire with a thin insulating skin lies beside the filament. It holds the few volts of a lit
  lamp; once the filament is gone, the supply's whole voltage stands across that lamp and goes through the skin (German Wikipedia,
  "Lichterkette (Beleuchtung)"; US patent 4,340,841). The path is closed again, and the lamps left share the supply's voltage.
* **Side by side** (parallel). Every lamp has the supply's whole voltage and a path of its own; the others notice nothing.

**The lamps left** (:func:`figures`). With ``n`` lamps, ``k`` of them burnt out and bridged, each of the others has ``x`` times the
voltage it is made for, ``U/n``. A tungsten lamp's power goes as ``V^1.6``, so its current as ``V^0.6``; its light goes as ``V^3.4`` and
its life as ``V^-16`` (English Wikipedia, "Incandescent light bulb", after Fink and Beaty's handbook). A bridge that has ``b`` times a lamp's
resistance takes some volts too: ``(n - k)·x + k·b·x^0.6 = n``, solved by halving; with ``b = 0`` it is ``x = n/(n - k)``.

These powers hold "for only a few percent change of voltage", says the source; German Wikipedia draws light and life up to 20 % too
much, and there the powers still agree with it. Beyond (:attr:`Figures.rough`) they are only a hint.

**Left out:** the wires' own resistance; the moment in which the skin gives way; the cold filament's surge at switching on (the page ``inrush``
has it); lamps that differ from one another; sets with light-emitting diodes, which do not follow these powers; and the lamp without a
bridge that some sets carry as a fuse.
"""

from __future__ import annotations

from dataclasses import dataclass

#: The powers of the voltage with which a filament lamp's current (one less than its power's 1.6), light and life go.
CURRENT_POWER = 0.6
LIGHT_POWER = 3.4
LIFE_POWER = -16.0
#: Up to so many times its own voltage the light and the life have been held against a source.
RULE_UP_TO = 1.2
HALVINGS = 60

#: The bounds: the supply, V; the lamps in a string; each one's power, W; a bridge's resistance as a share of a lamp's.
SUPPLY_V = (12.0, 230.0)
LAMPS = (4, 50)
LAMP_W = (0.2, 7.0)
BRIDGE = (0.0, 1.0)
#: At most so many burnt out, and never more than half.
FAILED = 10


@dataclass(frozen=True)
class Setup:
    """The page's start: twenty lamps of a watt on the mains, one of them burnt out, its bridge a plain short circuit."""

    supply_v: float = 230.0
    lamps: int = 20
    failed: int = 1
    lamp_w: float = 1.0
    bridge: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the supply, V,", self.supply_v, SUPPLY_V),
            ("the lamps", self.lamps, LAMPS),
            ("each lamp's power, W,", self.lamp_w, LAMP_W),
            ("the bridge", self.bridge, BRIDGE),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")
        if self.lamps % 1 or self.failed % 1:
            raise ValueError("lamps are whole numbers")
        if not 0 <= self.failed <= min(FAILED, self.lamps / 2):
            raise ValueError(f"burnt out are at most {FAILED}, and no more than half")


@dataclass(frozen=True)
class Figures:
    #: What a lamp of the string in a row is made for, V, and what each lamp left gets once the bridges have closed, V.
    lamp_v: float
    left_v: float
    #: The same as a ratio, and whether it is beyond what light and life were held against.
    ratio: float
    rough: bool
    #: Each lamp left against what it was: its light and its life; and the light of the whole string against the whole string's.
    light: float
    life: float
    string_light: float
    #: From the supply, A: with every lamp lit (however they are wired), in a row with bridges, and side by side.
    whole_a: float
    bridged_a: float
    parallel_a: float


def light_at(ratio: float) -> float:
    """A lamp's light at ``ratio`` times its own voltage, against its light at its own."""
    return ratio**LIGHT_POWER


def life_at(ratio: float) -> float:
    """A lamp's life at ``ratio`` times its own voltage, against its life at its own."""
    return ratio**LIFE_POWER


def _ratio(s: Setup) -> float:
    """How many times its own voltage each lamp left gets."""
    left = s.lamps - s.failed
    low, high = 1.0, s.lamps / left
    if s.bridge == 0 or s.failed == 0:
        return high
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if left * middle + s.failed * s.bridge * middle**CURRENT_POWER > s.lamps:
            high = middle
        else:
            low = middle
    return (low + high) / 2


def figures(s: Setup) -> Figures:
    left = s.lamps - s.failed
    ratio = _ratio(s)
    lamp_v = s.supply_v / s.lamps
    light = light_at(ratio)
    whole_a = s.lamps * s.lamp_w / s.supply_v
    return Figures(
        lamp_v=lamp_v,
        left_v=ratio * lamp_v,
        ratio=ratio,
        rough=ratio > RULE_UP_TO + 1e-9,
        light=light,
        life=life_at(ratio),
        string_light=left * light / s.lamps,
        whole_a=whole_a,
        bridged_a=whole_a * ratio**CURRENT_POWER,
        parallel_a=left * s.lamp_w / s.supply_v,
    )

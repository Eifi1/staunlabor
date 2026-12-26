"""From to-and-fro to forwards, checked: the mean behind one diode and behind four against the textbook's formulas, the ripple against
the usual rule; the crest and the gaps with two diodes in the way, and the ripple at two thousand times the frequency (derived).

Read on 2026-12-26 on Wikipedia: "Rectifier", "Diode bridge", "Ripple (electrical)", "Switched-mode power supply", "AC adapter" and
"Transformer". The two formulas for the mean hold for diodes that keep no voltage: those cases set it to 0.

The expected values are the sources' formulas or worked by another way, never the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import diode_bridge as engine

_RECTIFIER = "Wikipedia, “Rectifier”"
_RECTIFIER_URL = "https://en.wikipedia.org/wiki/Rectifier"
_FULL = Source(
    cite=_RECTIFIER + ": V_dc = 2·V_peak/π",
    url=_RECTIFIER_URL,
    quote="The average and RMS no-load output voltages of an ideal single-phase full-wave rectifier are:",
)
_HALF = Source(
    cite=_RECTIFIER + ": V_dc = V_peak/π, V_rms = V_peak/2",
    url=_RECTIFIER_URL,
    quote="In half-wave rectification of a single-phase supply, either the positive or negative half of the AC wave is passed, while the "
    "other half is blocked.",
)
_DROPS = Source(
    cite=_RECTIFIER,
    url=_RECTIFIER_URL,
    quote="Bridge rectification has a loss of two diode drops.",
)
_SILICON = Source(
    cite=_RECTIFIER,
    url=_RECTIFIER_URL,
    quote="around 0.7 V for ordinary silicon p–n junction diodes and 0.3 V for Schottky diodes",
)
_GAPS = Source(
    cite=_RECTIFIER,
    url=_RECTIFIER_URL,
    quote="causing short segments of zero voltage (where instantaneous input voltage is below one or two diode drops) to appear between "
    'each "hump"',
)
_RIPPLE = "Wikipedia, “Ripple (electrical)”"
_RIPPLE_URL = "https://en.wikipedia.org/wiki/Ripple_(electrical)"
_RULE = Source(
    cite=_RIPPLE + ": V_pp = I/(2fC)",
    url=_RIPPLE_URL,
    quote="it can be assumed that the capacitor is discharging all the way from one peak to the next with little loss of accuracy",
)
_RESERVOIR = Source(
    cite=_RIPPLE,
    url=_RIPPLE_URL,
    quote="After a peak in output voltage the capacitor supplies the current to the load and continues to do so until the capacitor "
    "voltage has fallen to the value of the now rising next half-cycle of rectified voltage.",
)
_CHOPPER = Source(
    cite="Wikipedia, “Switched-mode power supply”",
    url="https://en.wikipedia.org/wiki/Switched-mode_power_supply",
    quote="running it through a power oscillator operating at a frequency of tens or hundreds of kilohertz",
)

_IDEAL_FOUR = engine.Supply(smoothed=False, drop_v=0.0)
_IDEAL_ONE = engine.Supply(diodes=1, smoothed=False, drop_v=0.0)
_FOUR = engine.Supply(smoothed=False)
_LIGHT = engine.Supply(load_ohm=200.0)
_NEW = engine.CIRCUITS["new"]


def _setting(supply: engine.Supply, cycles: float) -> dict[str, float]:
    """What the page's "Set it up" sets, and the moment of the swing it stops at."""
    return {
        "diodes": float(supply.diodes),
        "smoothed": float(supply.smoothed),
        "capacitor_uf": supply.capacitor_uf,
        "load_ohm": supply.load_ohm,
        "hertz": supply.hertz,
        "drop_v": supply.drop_v,
        "cycles": cycles,
    }


def _rule_v() -> float:
    """The mean current through 200 ohm, taken as the crest's, over twice 50 Hz and 2200 µF."""
    return (12 * math.sqrt(2) - 1.4) / 200 / (2 * 50 * 2200e-6)


def _fast_ripple_v() -> float:
    """At 100 kHz with 1.1 µF and 20 ohm, by repeating the fall: from where the source lets go to where the next crest meets it."""
    crest, lost = 12 * math.sqrt(2), 1.4 / (12 * math.sqrt(2))
    slope = 1 / (2 * math.pi * 1e5 * 20 * 1.1e-6)
    off = math.pi / 2
    for _ in range(100):
        # The capacitor's own current is the load's: cos(x) = -slope·(sin(x) - lost).
        off = math.acos(-slope * (math.sin(off) - lost))
    held = math.sin(off) - lost
    level = held
    for _ in range(200):
        level = held * math.exp(-slope * (math.pi + math.asin(level + lost) - off))
    return crest * (1 - lost - level)


CASES: tuple[Case, ...] = (
    Case(
        key="four",
        unit="V",
        expected=lambda: 2 * 12 * math.sqrt(2) / math.pi,
        measured=lambda: engine.figures(_IDEAL_FOUR).mean_v,
        tolerance=1e-9,
        sources=(_FULL,),
        setting=_setting(_IDEAL_FOUR, 0.25),
    ),
    Case(
        key="one",
        unit="V",
        expected=lambda: 12 * math.sqrt(2) / math.pi,
        measured=lambda: engine.figures(_IDEAL_ONE).mean_v,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting(_IDEAL_ONE, 0.75),
    ),
    Case(
        key="rule",
        unit="V",
        expected=_rule_v,
        measured=lambda: engine.figures(_LIGHT).ripple_v,
        # The rule lets the capacitor feed the load all the way from crest to crest; the source takes over earlier.
        tolerance=0.1,
        sources=(_RULE, _RESERVOIR),
        setting=_setting(_LIGHT, 0.4),
    ),
    Case(
        key="crest",
        unit="V",
        expected=lambda: 12 * math.sqrt(2) - 2 * 0.7,
        measured=lambda: engine.figures(_FOUR).highest_v,
        tolerance=1e-9,
        sources=(_DROPS, _SILICON),
        derived=True,
        setting=_setting(_FOUR, 0.25),
    ),
    Case(
        key="gaps",
        unit="%",
        expected=lambda: 100 * 2 * math.asin(1.4 / (12 * math.sqrt(2))) / math.pi,
        measured=lambda: 100 * (1 - engine.figures(_FOUR).feeding),
        tolerance=1e-9,
        sources=(_GAPS, _DROPS, _SILICON),
        derived=True,
        setting=_setting(_FOUR, 0.5),
    ),
    Case(
        key="fast",
        unit="V",
        expected=_fast_ripple_v,
        measured=lambda: engine.figures(_NEW).ripple_v,
        tolerance=1e-9,
        sources=(_RESERVOIR, _CHOPPER, _DROPS, _SILICON),
        derived=True,
        setting=_setting(_NEW, 0.4),
    ),
)

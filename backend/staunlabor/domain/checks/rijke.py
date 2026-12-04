"""The hot-air organ, checked: the page's tube's tone against an open pipe's
half wave with its end corrections and the speed of sound from the tables; the
tone in a warmer room against the square root of the absolute temperature; no
drive with the grid in the middle, where the air does not swing; the grid's
best place against the quarter Rayleigh's criterion gives; no sound anywhere in
the upper half, as Rijke and every reproduction since found; and Rijke's own
tube, his gauze a quarter of the way up and about 1 kW, sounding.

The page draws the browser port (``simulate/rijke.ts``), held to this engine by
``engine-cases.json``. What is measured here is the engine the port copies.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rijke as engine

_URL_RIJKE = "https://en.wikipedia.org/wiki/Rijke_tube"
_URL_SOUND = "https://en.wikipedia.org/wiki/Speed_of_sound"
_URL_RESONANCE = "https://en.wikipedia.org/wiki/Acoustic_resonance"
_URL_END = "https://en.wikipedia.org/wiki/End_correction"
_URL_RESONANCE_2003 = "https://fysikbasen.au.dk/Referencemateriale/PDFartikler/ResonanceJan2003p59-71.pdf"
_SARPOTDAR = "Sarpotdar, Ananthkrishnan and Sharma, “The Rijke Tube – A Thermo-acoustic Device”, Resonance 8, 59 (2003)"

_OPEN = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Open at both ends",
    url=_URL_RESONANCE,
    quote="Open cylindrical tubes resonate at the approximate frequencies: f = nv/2L where n is a positive integer "
    "(1, 2, 3...) representing the resonance node, L is the length of the tube and v is the speed of sound in air "
    "(which is approximately 343 metres per second [770 mph] at 20 °C [68 °F]). This equation comes from the "
    "boundary conditions for the pressure wave, which treats the open ends as pressure nodes where the change in "
    "pressure Δp must be zero.",
)
_END = Source(
    cite="Wikipedia, “End correction”",
    url=_URL_END,
    quote="A finite diameter pipe acts acoustically as though it were somewhat longer than its physical length. … "
    "The end correction for ideal cylindrical tubes was calculated to be 0.6133⋅r by Levine and Schwinger.",
)
_SOUND_20 = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air, Tables",
    url=_URL_SOUND,
    quote="T20 is 293.15 K (= 20 °C = 68 °F), giving a value of 343.2 m/s (= 1126.0 ft/s = 1236 km/h = 767.8 mph "
    "= 667.2 kn);",
)
_SOUND = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air",
    url=_URL_SOUND,
    quote="In addition, we switch to the Celsius temperature θ = T − 273.15 K, which is useful to calculate air "
    "speed in the region near 0 °C (273.15 K). Then, for dry air, c_air = √(γ⋅R∗⋅T) = √(γ⋅R∗⋅(θ + 273.15)) = "
    "√(γ⋅R∗⋅273.15 K)⋅√(1 + θ/273.15) … c_air ≈ 331.32 m/s × √(1 + θ/273.15)",
)
_MIDDLE = Source(
    cite=f"{_SARPOTDAR}, Box 1 and §Heat Source Location",
    url=_URL_RESONANCE_2003,
    quote="For the fundamental mode, the acoustic pressure has one peak at the middle of the tube while the ends of "
    "the tube always have zero acoustic pressure. The acoustic velocity node and antinodes are exactly the reverse of "
    "those for the pressure. … A heat source placed in the middle of the tube does not experience any acoustic "
    "velocity, and hence shows no time-varying component of heat transfer. Hence, a heat source placed at the middle "
    "of the tube can neither drive nor damp the acoustic oscillations.",
)
_RAYLEIGH = Source(
    cite=f"{_SARPOTDAR}, §Rayleigh's Criterion and §Heat Source Location",
    url=_URL_RESONANCE_2003,
    quote="If heat be given to the air at the moment of greatest condensation, or be taken from it at the moment of "
    "greatest rarefaction, the vibration is encouraged. … Thus, q′ lags behind v, i.e., q′(t) α v′(t-τ), where τ "
    "represents the time lag between q′ and v′. … The product of p′q′, with q′ proportional to the lagged acoustic "
    "velocity, in the Rayleigh integral can be estimated for the Rijke tube to be a maximum for x ~ L/4.",
)
_QUARTER = Source(
    cite="Wikipedia, “Rijke tube”, §Mechanism",
    url=_URL_RIJKE,
    quote="Most heat will be transferred to the air where the displacement of the wave is a maximum, i.e. at the end "
    "of the tube. However, the effect of increasing the pressure is greatest where there is the greatest pressure "
    "variation, i.e. in the middle of the tube. Placing the gauze midway between these two positions (one quarter of "
    "the way in from the bottom end) is a simple way to come close to the optimal placement.",
)
_UPPER = Source(
    cite="Wikipedia, “Rijke tube”, §Mechanism",
    url=_URL_RIJKE,
    quote="When the gauze is in the upper half of the tube, there is no sound. In this case, the cool air brought in "
    "from the bottom by the convection current reaches the gauze towards the end of the outward vibration movement.",
)
_FLAME = Source(
    cite=f"{_SARPOTDAR}, §Rijke Tube Set-up",
    url=_URL_RESONANCE_2003,
    quote="As the flame is moved into the tube, a loud sound builds up, increasing in amplitude, but once the flame "
    "crosses a point (approximately a quarter of the tube length from its bottom) the sound begins to fall off. "
    "Beyond a point (approximately one half the length of the tube), the sound ceases to exist, and there is no sound "
    "when the flame is located in the upper half of the tube.",
)
_DISCOVERY = Source(
    cite="Wikipedia, “Rijke tube”, §Discovery",
    url=_URL_RIJKE,
    quote="He used a glass tube, about 0.8 m long and 3.5 cm in diameter. Inside it, about 20 cm from one end, he "
    "placed a disc of wire gauze as shown in the figure on right. … With the tube vertical and the gauze in the lower "
    "half, he heated the gauze with a flame until it was glowing red hot. … With the heat being continuously "
    "supplied, the sound is also continuous and rather loud. … The electrical power required to achieve this is "
    "about 1 kW.",
)

#: The page's tube, Rijke's own: 0.8 m long, 3.5 cm across, in a room at 20 °C.
_TUBE = engine.Tube()
#: Rijke's gauze, about 20 cm up, and his electrical heater, about 1 kW.
_RIJKE_GAUZE_M = 0.20
_RIJKE_W = 1000.0
#: The speed of sound at 20 °C from the table, and the end correction per end,
#: written out again from their sources.
_SOUND_20_M_S = 343.2
_END_RADII = 0.6133
#: The rooms the warm case compares, °C.
_COLD_C, _WARM_C = 0.0, 40.0
#: The page's start: the air leaving the grid 500 K warmer than it came.
_START_K = 500.0
#: The upper half read at this many places from just above the middle to the
#: grid's highest, at this many warmings from the least to the most.
_UPPER_PLACES = 60
_UPPER_WARMINGS = 40


def _tone_hand_hz(tube: engine.Tube) -> float:
    """The open pipe's lowest tone, ``v/(2L′)``, ``L′ = L + 2·0.6133·r``, ``v`` from the table."""
    return _SOUND_20_M_S / (2 * (tube.length_m + 2 * _END_RADII * tube.diameter_m / 2))


def _sounding_in_upper_half() -> float:
    """How many places in the upper half sound, at any warming: the engine's
    growth read on a grid of places and warmings."""
    lo, hi = _TUBE.length_m / 2, engine.HIGHEST * _TUBE.length_m
    places = [lo + (hi - lo) * (j + 1) / _UPPER_PLACES for j in range(_UPPER_PLACES)]
    warmings = [
        engine.LEAST_K + (engine.MOST_K - engine.LEAST_K) * k / (_UPPER_WARMINGS - 1) for k in range(_UPPER_WARMINGS)
    ]
    return float(sum(engine.growth_per_s(_TUBE, x, dt) > 0 for x in places for dt in warmings))


def _warming_for_k(power_w: float, x_m: float) -> float:
    """The warming at which the heater gives ``power_w`` with the grid at
    ``x_m``, by bisection on the engine's power, which rises with it."""
    lo, hi = engine.LEAST_K, engine.MOST_K
    for _ in range(100):
        mid = (lo + hi) / 2
        if engine.power_w(_TUBE, x_m, mid) < power_w:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def _rijke_sounds() -> float:
    """1 if Rijke's tube sounds with his gauze 20 cm up and 1 kW, else 0."""
    warming = _warming_for_k(_RIJKE_W, _RIJKE_GAUZE_M)
    return 1.0 if engine.growth_per_s(_TUBE, _RIJKE_GAUZE_M, warming) > 0 else 0.0


def _setting(x_m: float, warming_k: float, air_c: float = _TUBE.air_c) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the grid's place, the warming, the
    room; the grid heated."""
    return {"x_m": x_m, "warming_k": warming_k, "air_c": air_c}


CASES: tuple[Case, ...] = (
    Case(
        key="tone",
        unit="Hz",
        expected=lambda: _tone_hand_hz(_TUBE),
        measured=lambda: engine.tone_hz(_TUBE),
        # The table's 343.2 m/s is the engine's 343.215 rounded: 4.3·10⁻⁵.
        tolerance=1e-4,
        sources=(_OPEN, _END, _SOUND_20),
        setting=_setting(_TUBE.length_m / 4, _START_K),
    ),
    Case(
        key="warm",
        unit="",
        expected=lambda: math.sqrt((engine.KELVIN + _WARM_C) / (engine.KELVIN + _COLD_C)),
        measured=lambda: engine.tone_hz(replace(_TUBE, air_c=_WARM_C)) / engine.tone_hz(replace(_TUBE, air_c=_COLD_C)),
        # The same square root, divided the other way: rounding only.
        tolerance=1e-12,
        sources=(_SOUND, _OPEN),
        setting=_setting(_TUBE.length_m / 4, _START_K, _WARM_C),
    ),
    Case(
        key="middle",
        unit="1/s",
        expected=lambda: 0.0,
        measured=lambda: engine.drive_per_s(_TUBE, _TUBE.length_m / 2, _START_K),
        # Nought, but for the last bit of sin(π): 2·10⁻¹⁵ per second.
        tolerance=1e-12,
        sources=(_MIDDLE,),
        setting=_setting(_TUBE.length_m / 2, _START_K),
    ),
    Case(
        key="quarter",
        unit="cm",
        expected=lambda: _TUBE.length_m / 4 * 100,
        measured=lambda: engine.best_m(_TUBE, _START_K) * 100,
        # The sources' "x ~ L/4" and "come close": the end corrections move the
        # greatest product 5.4 mm down, the draft's lag, longer for a higher
        # grid, 1.4 cm up; 4.5 % above the quarter in all.
        tolerance=0.05,
        sources=(_RAYLEIGH, _QUARTER),
        setting=_setting(_TUBE.length_m / 4, _START_K),
    ),
    Case(
        key="upper",
        unit="",
        expected=lambda: 0.0,
        measured=_sounding_in_upper_half,
        # A count: none, or it is wrong.
        tolerance=0.0,
        sources=(_UPPER, _FLAME),
        setting=_setting(0.6, engine.MOST_K),
    ),
    Case(
        key="rijke",
        unit="",
        expected=lambda: 1.0,
        measured=_rijke_sounds,
        # It sounds or it does not.
        tolerance=0.0,
        sources=(_DISCOVERY,),
        derived=True,
        setting=_setting(_RIJKE_GAUZE_M, round(_warming_for_k(_RIJKE_W, _RIJKE_GAUZE_M))),
    ),
)

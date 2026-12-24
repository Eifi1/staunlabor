"""The scale with a wire in it, checked: Cimbala's worked example of one gauge in a bridge, 452 millionths of strain
from 1.13 mV at 5 V; his four gauges at a thousandth of strain; the trimmed resistance that balances the empty bridge
with one warm gauge, by Wikipedia's rule and the page's own unequal thousandth (derived); the 50 kg cell of bathroom scales, two gauges, against its data sheet's 1.0 ± 0.1 mV/V; the
bar's strain from its bending moment (derived); and what one gauge alone makes of ten degrees (derived).

The task's references were written from memory; all three Wikipedia articles were read, and Penn State's lecture notes,
the data sheet of the converter HX711 and that of the cell SEN-10245 besides. No source gives the bar of a bathroom
scale: its size is the page's own, so its strain is checked by the formula and not against a measurement.

There is no time loop: the page draws the browser port (``simulate/straingauge.ts``), held to this engine by
``engine-cases.json``; what is measured here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wheatstone_strain as engine

_CIMBALA = "J. M. Cimbala, “Stress, Strain, and Strain Gages”, Penn State University, revision of 24 October 2013"
_URL_CIMBALA = "https://www.me.psu.edu/cimbala/me345/Lectures/Strain_gages.pdf"
_URL_CONSTANTAN = "https://en.wikipedia.org/wiki/Constantan"

_QUARTER = Source(
    cite=f"{_CIMBALA}, p. 4, example",
    url=_URL_CIMBALA,
    quote="The strain gage factor is S = 2.0, and the supply voltage to the Wheatstone bridge is Vs = 5.00 V. The "
    "bridge is balanced when no load is applied. … For a certain non-zero load, the measured output voltage is "
    "Vo = 1.13 mV. … 0.000452.",
)
_FULL = Source(
    cite=f"{_CIMBALA}, p. 6",
    url=_URL_CIMBALA,
    quote="If the wiring is done properly (e.g., R1 and R3 have positive strain, while R2 and R4 have negative strain), "
    "the sensitivity of the full bridge circuit is four times that of a quarter bridge circuit, … Vo = εa S Vs.",
)
_BRIDGE = Source(
    cite="Wikipedia, “Load cell”, §Wheatstone bridge",
    url="https://en.wikipedia.org/wiki/Load_cell",
    quote="When applied to the 4 legs of the Wheatstone bridge circuit, the resulting equation is "
    "Vo = (R3/(R3 + R4) − R2/(R1 + R2)) VEX.",
)
_BALANCED = Source(
    cite="Wikipedia, “Load cell”, §Wheatstone bridge",
    url="https://en.wikipedia.org/wiki/Load_cell",
    quote="If all resistors are balanced, meaning R1/R2 = R4/R3, then Vo is zero.",
)
_CELL = Source(
    cite="SparkFun Electronics, data sheet of the load sensor SEN-10245 (copy at ChipDip)",
    url="https://static.chipdip.ru/lib/229/DOC027229442.pdf",
    quote="Capacity kg 40-50 … Output Sensitivity mv/v 1.0±0.1 … Temp. Effect on Zero %FS/10℃ 1",
)
_CELL_USE = Source(
    cite="SparkFun Electronics, “Load Sensor - 50kg (Generic)”",
    url="https://www.sparkfun.com/products/10245",
    quote="This load sensor, sometimes called a strain gauge, is the same one found in digital bathroom scales",
)
_MODULUS = Source(
    cite="Wikipedia, “Section modulus”, §Elastic section modulus",
    url="https://en.wikipedia.org/wiki/Section_modulus",
    quote="My = S ⋅ σy … Rectangle … S = bh²/6",
)
_HOOKE = Source(
    cite=f"{_CIMBALA}, p. 1",
    url=_URL_CIMBALA,
    quote="It turns out that for elastic materials, stress is linearly proportional to strain. Mathematically, this is "
    "expressed by Hooke’s law, which states σa = E εa, where E = Young’s modulus",
)
_ALLOY = Source(
    cite="Wikipedia, “6061 aluminium alloy”, the table of properties",
    url="https://en.wikipedia.org/wiki/6061_aluminium_alloy",
    quote="Young's modulus (E) 68 GPa … Linear thermal expansion coefficient (α) 2.32×10⁻⁵ K⁻¹",
)
_WARM = Source(
    cite="Wikipedia, “Strain gauge”, §Variations in temperature",
    url="https://en.wikipedia.org/wiki/Strain_gauge",
    quote="The object will change in size by thermal expansion, which will be detected as a strain by the gauge. "
    "Resistance of the gauge will change, and resistance of the connecting wires will change.",
)
_CONSTANTAN = Source(
    cite="Wikipedia, “Constantan”, §Physical properties",
    url=_URL_CONSTANTAN,
    quote="Temperature coefficient at 20 °C: 8 ppm·K⁻¹ … Linear coefficient of thermal expansion at 25 to 105 °C: "
    "14.9×10⁻⁶ K⁻¹",
)

#: The sources' numbers and the page's bar, written out again by hand, not taken from the engine.
_VOLTS = 5.0
_FACTOR = 2.0
_WEIGHT_1KG = 9.80665 / 4
_SECTION = 0.024 * 0.009**2 / 6
_STRAIN_1KG = _WEIGHT_1KG * 0.045 / _SECTION / 68e9
#: The trim that balances the bridge at 20 °C.
_TRIM = 0.001
#: Nobody on a scale with one gauge, ten degrees warmer than it was built at.
_WARM_ONE = engine.Scale(gauges=1, temp_c=30.0)


def _warm_ratio(warmer: float) -> float:
    """By what factor an unloaded gauge's resistance has changed when it is ``warmer`` by so many kelvin."""
    return (1 + _FACTOR * (23.2e-6 - 14.9e-6) * warmer) * (1 + 8e-6 * warmer)


def _warm_kg(warmer: float) -> float:
    """What the empty scale shows when its only gauge, balanced before, is ``warmer`` by so many kelvin."""
    ratio = _warm_ratio(warmer)
    volts = _VOLTS * (ratio / (ratio + 1) - 0.5)
    return volts / (_VOLTS * _FACTOR * _STRAIN_1KG / 4)


def _setting(**values: float) -> dict[str, float | str]:
    """The page's scale, balanced, nobody on it, and what the case changes."""
    out: dict[str, float | str] = {"mass_kg": 0.0, "gauges": 4.0, "thick_mm": 9.0, "temp_c": 20.0, "trim": _TRIM}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="mV",
        expected=lambda: 1.13,
        measured=lambda: 1000 * engine.figures(engine.Scale(452e-6 / _STRAIN_1KG, 1, trim=_TRIM)).bridge_v,
        # The source's formula is the straight line, the bridge itself gives 0.05 % less.
        tolerance=1e-3,
        sources=(_QUARTER, _BRIDGE),
        setting=_setting(mass_kg=452e-6 / _STRAIN_1KG, gauges=1.0),
    ),
    Case(
        key="full",
        unit="mV",
        # 5 V · 2 · 0.001: with four gauges the straight line is exact.
        expected=lambda: 1000 * _VOLTS * _FACTOR * 0.001,
        measured=lambda: 1000 * engine.figures(engine.Scale(0.001 / _STRAIN_1KG, 4, trim=_TRIM)).bridge_v,
        # A difference of two voltages 500 times as large: rounding only.
        tolerance=1e-9,
        sources=(_FULL, _BRIDGE),
        setting=_setting(mass_kg=0.001 / _STRAIN_1KG),
    ),
    Case(
        key="balance",
        unit="Ω",
        # R1/R2 = R4/R3 with 350.35 Ω, 350 Ω and the only gauge, R3, at 350.086 Ω: ten degrees have raised it.
        expected=lambda: 350.35 * 350 * _warm_ratio(10.0) / 350,
        measured=lambda: engine.figures(replace(_WARM_ONE, trim=engine.balance(_WARM_ONE))).ohms[1],
        tolerance=1e-9,
        sources=(_BALANCED, _WARM, _CONSTANTAN, _ALLOY),
        derived=True,
        setting=_setting(gauges=1.0, temp_c=30.0, trim=1.001 * _warm_ratio(10.0) - 1),
    ),
    Case(
        key="cell",
        unit="mV/V",
        expected=lambda: 1.0,
        measured=lambda: 1000 * engine.figures(engine.Scale(200.0, 2, trim=_TRIM)).bridge_v / _VOLTS,
        # The data sheet's own ± 0.1.
        tolerance=0.1,
        sources=(_CELL, _CELL_USE),
        setting=_setting(mass_kg=200.0, gauges=2.0),
    ),
    Case(
        key="bar",
        unit="10⁻⁶",
        # 183.9 N at 45 mm bend with 8.27 N·m; over 0.324 cm³ that is 25.5 MPa, over 68 GPa 376 millionths.
        expected=lambda: 1e6 * 75 * _STRAIN_1KG,
        measured=lambda: 1e6 * engine.figures(engine.Scale(75.0, trim=_TRIM)).strain,
        tolerance=1e-9,
        sources=(_MODULUS, _HOOKE, _ALLOY),
        derived=True,
        setting=_setting(mass_kg=75.0),
    ),
    Case(
        key="warm",
        unit="kg",
        expected=lambda: _warm_kg(10.0),
        measured=lambda: engine.figures(engine.Scale(0.0, 1, temp_c=30.0, trim=_TRIM)).shown_kg,
        # Differences of nearly equal voltages: rounding only.
        tolerance=1e-9,
        sources=(_WARM, _CONSTANTAN, _ALLOY),
        derived=True,
        setting=_setting(gauges=1.0, temp_c=30.0),
    ),
)

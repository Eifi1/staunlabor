"""The kernel as a boiler, checked: the steam's pressure over free water at 180 °C and in a rather dry kernel, against
Wu and Schwartzberg's; the temperatures at which their kernels popped, at two moistures; the growth of steam that takes up no
heat, against Quinn, Hong and Both's formula; and the room all the kernel's water would fill as steam (derived, from the ideal gas).

The hull's strength is the mean over the very measurements the two popping temperatures come from, five of them, so these two cases
check that **one** strength serves dry and moist kernels, not the strength itself. The activity was fitted to five values, of which
``bound`` takes one; it checks the fit, not the values. The kernels are given in water to 100 g dry there, here to 100 g in all.
Virot and Ponomarenko (2015) is not quoted beyond what the docstring of the engine says: only its abstract was read.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import popping_corn as engine

_WU = "P. J. Wu, H. G. Schwartzberg, “Popping behavior and zein coating of popcorn”, Cereal Chem. 69, 567 (1992)"
_WU_URL = "https://www.cerealsgrains.org/publications/cc/backissues/1992/Documents/69_567.pdf"

_AT_180 = Source(
    cite=f"{_WU}, p. 572",
    url=_WU_URL,
    quote="Assumptions were made that 1) the kernel temperature remains constant at 180° C and the corresponding saturated "
    "vapor pressure is 1.0021 MPa (145.3 psia); 2) water vapor partial pressure inside the popcorn kernel reaches "
    "equilibrium, so the water activity of popcorn during popping can be estimated using high-temperature isotherms for "
    "popcorn grits (Wu 1991)",
)
_TABLE_6 = Source(
    cite=f"{_WU}, Table VI",
    url=_WU_URL,
    quote="Moisture content right after popping (MC2), %, db: 0.49, 1.93, 2.83, 5.22, 6.47. Water activity (AW2): 0.06, 0.25, "
    "0.36, 0.60, 0.67. Vapor pressure (Pv2), MPa: 0.0601, 0.2505, 0.3608, 0.6013, 0.6714",
)
_LEFT = Source(
    cite=f"{_WU}, Table VI",
    url=_WU_URL,
    quote="Initial Moisture Content (MCo), %, db: 7.61, 13.77, 16.69, 21.89, 28.17. … Moisture content right before popping "
    "(MC1), %, db: 6.41, 11.21, 13.89, 17.73, 21.49",
)
_TABLE_1 = Source(
    cite=f"{_WU}, Table I",
    url=_WU_URL,
    quote="Average Popping Temperatures, Popping Times, and Temperature Drops During Popping of Popcorn at Various Moisture "
    "Contents in 200° C Air. Moisture Content (%, db): 11.4, 14.8, 16.0, 18.7, 20.0. … Popping Temperature (° C): 188.8 ± 4.5, "
    "184.3 ± 7.9, 181.2 ± 5.9, 181.5 ± 7.0, 181.6 ± 9.2",
)
_DRIER = Source(
    cite=f"{_WU}, p. 570",
    url=_WU_URL,
    quote="Thus, in the 11.4-16.0% moisture content range, samples with lower moisture content pop at higher temperature.",
)
_QUINN = Source(
    cite="P. V. Quinn Sr., D. C. Hong, J. A. Both, “Increasing the Size of a Piece of Popcorn”, Physica A (2005), "
    "doi:10.1016/j.physa.2005.02.013; the preprint, §2, eq. 3",
    url="https://arxiv.org/abs/cond-mat/0409424",
    quote="For water vapor, the value of γ is known to be 1.3 … we get a useful expression for the final volume, "
    "V(tf) = V0 (PY/P0)^(1/γ).",
)
_IDEAL = Source(
    cite="Wikipedia, “Ideal gas law”, §Molar form",
    url="https://en.wikipedia.org/wiki/Ideal_gas_law",
    quote="By replacing n with m/M and subsequently introducing density ρ = m/V, we get: pV = (m/M) RT",
)
_VOLUME = Source(
    cite=f"{_WU}, Table VI",
    url=_WU_URL,
    quote="Specific volume of popcorn (Vf): 11.67, 18.03, 16.93, 16.97, 8.21. Expansion ratio: 15.90, 24.69, 22.40, 22.43, 10.51",
)

#: The sources' numbers, written out by hand, not taken from the engine.
_ATMOSPHERE = 101_325.0
_HULL_BAR = 8.8
#: The water still there at the pop, the mean of the five in Table VI.
_KEPT = (
    sum(
        after / before
        for before, after in ((7.61, 6.41), (13.77, 11.21), (16.69, 13.89), (21.89, 17.73), (28.17, 21.49))
    )
    / 5
)
#: A kernel's volume for each gram dry: a flake's, over how many times it grew.
_KERNEL_ML = sum(v / x for v, x in ((11.67, 15.90), (18.03, 24.69), (16.93, 22.40), (16.97, 22.43), (8.21, 10.51))) / 5


def _wet(dry: float) -> float:
    """The water in 100 g of kernels from that to 100 g dry."""
    return 100 * dry / (100 + dry)


#: Kernels that hold 2.83 g to 100 g dry once the loss is taken off, and those of Table I at 11.4 and 14.8 g.
_BOUND_PCT = _wet(2.83 / 0.812)
_DRY_PCT = _wet(11.4)
_MIDDLE_PCT = _wet(14.8)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's kernel after five minutes, and what the case changes."""
    return {
        "moisture_pct": 13.5,
        "air_c": 200.0,
        "hull_bar": _HULL_BAR,
        "hull": "whole",
        "seconds": 300.0,
        **values,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="free",
        unit="Pa",
        expected=lambda: 1.0021e6,
        measured=lambda: engine.figures(engine.Kernel(air_c=180.0, seconds=300.0)).water_pa,
        # After five minutes the kernel is still 0.17 K short of the air's 180 °C, 0.4 % of the pressure.
        tolerance=0.01,
        sources=(_AT_180,),
        setting=_setting(air_c=180.0),
    ),
    Case(
        key="bound",
        unit="Pa",
        expected=lambda: 0.3608e6,
        measured=lambda: engine.figures(engine.Kernel(moisture_pct=_BOUND_PCT, air_c=180.0, seconds=300.0)).inside_pa,
        # The same 0.4 %, and the fit's distance from this point.
        tolerance=0.02,
        sources=(_TABLE_6, _LEFT),
        setting=_setting(air_c=180.0, moisture_pct=_BOUND_PCT),
    ),
    Case(
        key="middle",
        unit="°C",
        expected=lambda: 184.3,
        measured=lambda: engine.figures(engine.Kernel(moisture_pct=_MIDDLE_PCT)).pops_c,
        # The kernels' own scatter, 7.9 of 184.3 °C.
        tolerance=0.043,
        sources=(_TABLE_1,),
        setting=_setting(moisture_pct=_MIDDLE_PCT),
    ),
    Case(
        key="dry",
        unit="°C",
        expected=lambda: 188.8,
        measured=lambda: engine.figures(engine.Kernel(moisture_pct=_DRY_PCT)).pops_c,
        # The kernels' own scatter, 4.5 of 188.8 °C.
        tolerance=0.024,
        sources=(_TABLE_1, _DRIER),
        setting=_setting(moisture_pct=_DRY_PCT),
    ),
    Case(
        key="steam",
        unit="",
        # (981,325/101,325)^(1/1.3) = 9.685^0.769 = 5.735.
        expected=lambda: ((_ATMOSPHERE + _HULL_BAR * 1e5) / _ATMOSPHERE) ** (1 / 1.3),
        measured=lambda: engine.figures(engine.Kernel()).steam_growth,
        tolerance=1e-9,
        sources=(_QUINN,),
        setting=_setting(),
    ),
    Case(
        key="water",
        unit="",
        # 0.1561 g · 0.812 = 0.1267 g to each gram dry, 215.4 mL as steam, over 0.7515 mL: 286.7.
        expected=lambda: 0.135 / 0.865 * _KEPT * 8.314462618 * 373.15 / (0.01801528 * _ATMOSPHERE) * 1000 / _KERNEL_ML,
        measured=lambda: engine.figures(engine.Kernel()).water_growth,
        # The engine takes both means rounded to three digits.
        tolerance=0.002,
        sources=(_IDEAL, _LEFT, _VOLUME),
        derived=True,
        setting=_setting(),
    ),
)

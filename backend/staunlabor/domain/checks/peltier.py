"""Cold from nothing but a current, checked: the largest difference, against ``Z·T_c²/2``; the module's figure of merit,
against the one Snyder and others give for the best commercial materials; the heat it takes up at 6 A and 20 K, against the
curve on its own data sheet; its best share of the ideal machine, against the 10 to 15 per cent of a report by the Pacific
Northwest National Laboratory; the coldest point under a load (derived); and the plates with a real heat sink, worked
out from the balance of all heat (derived).

The task named Wikipedia's "Thermoelectric cooling", which now leads to "Thermoelectric heat pump". The model's three
numbers are set by three of the data sheet's (66 K, 6.4 A, 14.4 V), so the first case proves the arithmetic and not the
module; the second, third and fourth hold it to what was not put in. The data sheet's table gives 50 W at no difference, its
own curve for 6 A some 56 W; the model has 55 W there.

The page draws the browser port (``simulate/peltier.ts``), held to this engine by ``simulate/cases``. The expected values
are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import peltier_cooler as engine

_LARGEST = Source(
    cite="G. J. Snyder, J.-P. Fleurial, R. Yang, T. Caillat and G. Chen, “Supercooling of Peltier cooler using a current "
    "pulse”, the authors' manuscript (NPO-30553), p. 2",
    url="https://web.mit.edu/nanoengineering/publications/PDFs/NPO30553.pdf",
    quote="gives expressions for the current for maximum cooling Imax = αTcA/ρl , the maximum steady state temperature "
    "difference ∆Tmax = Th - Tc = ZTc2/2",
)
_SHEET = Source(
    cite="Hebei I.T. (Shanghai) Co., Ltd., “Thermoelectric Cooler TEC1-12706”, data sheet, rev. 2.03, p. 1",
    url="https://digsys.upc.edu/csd/DEE/chamber/TEC1-12706.pdf",
    quote="Hot Side Temperature (ºC) 25ºC 50ºC … Delta Tmax (ºC) 66 75 … Imax (Amps) 6.4 6.4 … Vmax (Volts) 14.4 16.4",
)
_CURVE = Source(
    cite="Hebei I.T. (Shanghai) Co., Ltd., “Thermoelectric Cooler TEC1-12706”, data sheet, rev. 2.03, p. 2, read off the "
    "curve for 6.0 A at a hot side of 25 °C, where it crosses 20 °C",
    url="https://digsys.upc.edu/csd/DEE/chamber/TEC1-12706.pdf",
    quote="Performance curves: Th=25 C … Qc(w) … Delta T (C)",
)
_MERIT = Source(
    cite="G. J. Snyder, E. S. Toberer, R. Khanna and W. Seifert, “Improved Thermoelectric Cooling Based on the Thomson "
    "Effect”, arXiv:1111.5300, p. 1",
    url="https://arxiv.org/abs/1111.5300",
    quote="For the best commercial materials this leads to a ∆Tmax of 65K (single stage) [3], which translates to a device "
    "ZT at 300K of 0.74.",
)
_SHARE = Source(
    cite="D. R. Brown, N. Fernandez, J. A. Dirks and T. B. Stout, “The Prospects of Alternatives to Vapor Compression "
    "Technology for Space Cooling and Food Refrigeration Applications”, PNNL-19259, 2010, p. 28",
    url="https://www.pnnl.gov/main/publications/external/technical_reports/PNNL-19259.pdf",
    quote="The efficiency of currently available thermoelectric cooling devices is only between 10-15% of Carnot (COP "
    "approximately 1-1.5), but this is based on semiconductor materials with ZT values around 1.0.",
)
_BALANCE = Source(
    cite="Wikipedia, “Thermoelectric heat pump” (its formulas for the heat absorbed, the heat rejected and the power)",
    url="https://en.wikipedia.org/wiki/Thermoelectric_heat_pump",
    quote="In a simplified steady-state thermoelectric model, assuming constant material properties and equal distribution "
    "of Joule heating between the hot and cold sides, the heat transfer rates are determined by the Peltier effect, "
    "resistive heating, and thermal conduction.",
)

#: The module worked out from the data sheet by hand, not taken from the engine: V/K, Ω and W/K.
_ROOM = 298.15
_ALPHA = 14.4 / _ROOM
_OHM = _ALPHA * 232.15 / 6.4
_LEAK = _ALPHA * 232.15 * 6.4 / 2 / 66


def _setting(current_a: float, load_w: float, sink_k_w: float) -> dict[str, float | str]:
    return {"current_a": current_a, "load_w": load_w, "sink_k_w": sink_k_w}


def _deepest(load_w: float) -> float:
    """How far below the hot side the plate gets at best, with a heat sink that keeps it at the room's temperature, K."""
    return engine.ROOM_C - engine.figures(engine.Setup(6.0, load_w, 0.0)).best_c


def _carried(difference_k: float) -> float:
    """The load the module bears at 6 A with the plate this much below the hot side, W, found by halving."""
    low, high = 0.0, engine.MOST_LOAD_W
    for _ in range(60):
        middle = (low + high) / 2
        colder = engine.ROOM_C - engine.figures(engine.Setup(6.0, middle, 0.0)).cold_c > difference_k
        low, high = (middle, high) if colder else (low, middle)
    return low


def _loaded() -> float:
    """With I = α·T_c/R in the balance: α²·T_c²/(2R) + K·T_c = K·T_h + q, solved for T_c."""
    square = _ALPHA**2 / (2 * _OHM)
    cold = (math.sqrt(_LEAK**2 + 4 * square * (_LEAK * _ROOM + 20)) - _LEAK) / (2 * square)
    return _ROOM - cold


def _with_a_sink() -> float:
    """The hot side at 3 A, 10 W and 0.3 K/W, °C: guessed, the plate and the electricity worked out from it, and the guess
    corrected by what the heat sink then gets, until nothing changes."""
    hot = _ROOM
    for _ in range(200):
        cold = (10 + 4.5 * _OHM + _LEAK * hot) / (3 * _ALPHA + _LEAK)
        hot = _ROOM + 0.3 * (10 + 3 * _ALPHA * (hot - cold) + 9 * _OHM)
    return hot - 273.15


CASES: tuple[Case, ...] = (
    Case(
        key="largest",
        unit="K",
        expected=lambda: _ALPHA**2 / (_OHM * _LEAK) * 232.15**2 / 2,
        measured=lambda: _deepest(0.0),
        tolerance=1e-6,
        sources=(_LARGEST, _SHEET),
        setting=_setting(6.4, 0.0, 0.0),
    ),
    Case(
        key="merit",
        unit="",
        expected=lambda: 0.74,
        # From what the page shows without a load: twice the largest difference over the plate's temperature squared.
        measured=lambda: 300 * 2 * _deepest(0.0) / (engine.ROOM_C + engine.KELVIN - _deepest(0.0)) ** 2,
        # Theirs starts from 65 K and is rounded to two digits.
        tolerance=0.01,
        sources=(_MERIT,),
        setting=_setting(6.4, 0.0, 0.0),
    ),
    Case(
        key="curve",
        unit="W",
        expected=lambda: 40.0,
        measured=lambda: _carried(20.0),
        # Read off a printed curve to a watt; and the real module's properties change with the temperature.
        tolerance=0.06,
        sources=(_CURVE,),
        setting=_setting(6.0, 38.2, 0.0),
    ),
    Case(
        key="share",
        unit="%",
        # The middle of 10 to 15 per cent; the tolerance is the range.
        expected=lambda: 12.5,
        measured=lambda: 100 * (10 / engine.prices().gentle_w) * 20 / 278.15,
        tolerance=0.2,
        sources=(_SHARE,),
        setting=_setting(1.8, 10.5, 0.0),
    ),
    Case(
        key="loaded",
        unit="K",
        expected=_loaded,
        measured=lambda: _deepest(20.0),
        tolerance=1e-6,
        sources=(_LARGEST, _BALANCE),
        derived=True,
        setting=_setting(7.0, 20.0, 0.0),
    ),
    Case(
        key="sink",
        unit="°C",
        expected=_with_a_sink,
        measured=lambda: engine.figures(engine.Setup(3.0, 10.0, 0.3)).hot_c,
        tolerance=1e-6,
        sources=(_BALANCE,),
        derived=True,
        setting=_setting(3.0, 10.0, 0.3),
    ),
)

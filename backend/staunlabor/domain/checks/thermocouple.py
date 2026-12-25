"""Two wires measure a glow, checked: NIST's tables for both pairs at 1000 °C; the voltage with the cold end at 20 °C;
what the platinum pair's table says when a cold end of 50 °C is forgotten, by NIST's own inverse; the usual figure for
type K's sensitivity; and the slope at 1000 °C, from the table's neighbours (derived).

The tables are NIST's files as the Internet Archive kept them: the database has a new form since, whose old addresses
answer no more. They print three decimals, and most tolerances here are that rounding.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thermocouple as engine

_K_CITE = "NIST ITS-90 Thermocouple Database (Standard Reference Database 60), type K"
_K_URL = "https://web.archive.org/web/20210102194958/https://srdata.nist.gov/its90/download/type_k.tab"
_S_CITE = "NIST ITS-90 Thermocouple Database (Standard Reference Database 60), type S"
_S_URL = "https://web.archive.org/web/20201208193101/https://srdata.nist.gov/its90/download/type_s.tab"
_W_CITE = "Wikipedia, “Thermocouple”"
_W_URL = "https://en.wikipedia.org/wiki/Thermocouple"

_K_1000 = Source(cite=_K_CITE, url=_K_URL, quote="1000 41.276 41.315 41.354 41.393")
_K_20 = Source(cite=_K_CITE, url=_K_URL, quote="20 0.798 0.838 0.879 0.919")
_K_990 = Source(cite=_K_CITE, url=_K_URL, quote="990 40.885 40.924 40.963 41.002")
_K_1010 = Source(cite=_K_CITE, url=_K_URL, quote="1010 41.665 41.704 41.743 41.781")
_S_1000 = Source(cite=_S_CITE, url=_S_URL, quote="1000 9.587 9.599 9.610 9.622")
_S_50 = Source(cite=_S_CITE, url=_S_URL, quote="50 0.299 0.305 0.312 0.319")
_S_INVERSE = Source(
    cite=f"{_S_CITE}, “Inverse coefficients for type S”, 250 to 1200 °C",
    url=_S_URL,
    quote="The equation is of the form t_90 = d_0 + d_1*E + d_2*E^2 + ... + d_n*E^n, where E is in mV",
)
_DIFFERENCE = Source(
    cite=f"{_W_CITE}, “Characteristic function”",
    url=_W_URL,
    quote=r"V = E(T_\mathrm{sense}) - E(T_\mathrm{ref})",
)
_SENSITIVITY = Source(
    cite=f"{_W_CITE}, “Type K”",
    url=_W_URL,
    quote="is the most common general-purpose thermocouple with a sensitivity of approximately 41 μV/°C",
)
_SLOPE = Source(
    cite=f"{_W_CITE}, “Characteristic function”",
    url=_W_URL,
    quote=r"E(T) = \int^T S_{+}(T') - S_{-}(T') dT' + \mathrm{const}",
)

#: NIST's inverse for type S, 1.874 to 11.950 mV: °C from the powers of the millivolts.
_S_BACK = (
    1.291507177e01,
    1.466298863e02,
    -1.534713402e01,
    3.145945973e00,
    -4.163257839e-01,
    3.187963771e-02,
    -1.291637500e-03,
    2.183475087e-05,
    -1.447379511e-07,
    8.211272125e-09,
)


def _couple(pair: str, hot: float, cold: float) -> engine.Couple:
    return engine.Couple(pair=pair, hot_c=hot, cold_c=cold)


def _setting(pair: str, hot: float, cold: float) -> dict[str, float | str]:
    return dict(asdict(_couple(pair, hot, cold)))


def _volts(pair: str, hot: float, cold: float) -> float:
    return engine.figures(_couple(pair, hot, cold)).volts_mv


def _uncorrected() -> float:
    return engine.figures(_couple("s", 1000.0, 50.0)).uncorrected_c or 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="table_k",
        unit="mV",
        expected=lambda: 41.276,
        measured=lambda: _volts("k", 1000.0, 0.0),
        # Half the table's last digit.
        tolerance=1.3e-5,
        sources=(_K_1000,),
        setting=_setting("k", 1000.0, 0.0),
    ),
    Case(
        key="table_s",
        unit="mV",
        expected=lambda: 9.587,
        measured=lambda: _volts("s", 1000.0, 0.0),
        # Half the table's last digit.
        tolerance=5.3e-5,
        sources=(_S_1000,),
        setting=_setting("s", 1000.0, 0.0),
    ),
    Case(
        key="cold_end",
        unit="mV",
        expected=lambda: 41.276 - 0.798,
        measured=lambda: _volts("k", 1000.0, 20.0),
        # Two rounded values, half a last digit each.
        tolerance=2.5e-5,
        sources=(_DIFFERENCE, _K_1000, _K_20),
        setting=_setting("k", 1000.0, 20.0),
    ),
    Case(
        key="forgotten",
        unit="°C",
        expected=lambda: sum(d * (9.587 - 0.299) ** n for n, d in enumerate(_S_BACK)),
        measured=_uncorrected,
        # Two rounded voltages, together 0.001 mV or 0.09 °C, and the inverse's own 0.01 °C.
        tolerance=1.1e-4,
        sources=(_S_INVERSE, _S_1000, _S_50),
        setting=_setting("s", 1000.0, 50.0),
    ),
    Case(
        key="sensitivity",
        unit="mV",
        expected=lambda: 0.041 * 100,
        measured=lambda: _volts("k", 100.0, 0.0),
        # "Approximately 41": half its last digit.
        tolerance=0.0125,
        sources=(_SENSITIVITY,),
        setting=_setting("k", 100.0, 0.0),
    ),
    Case(
        key="slope",
        unit="µV/K",
        expected=lambda: 1000 * (41.665 - 40.885) / 20,
        measured=lambda: engine.figures(_couple("k", 1000.0, 20.0)).slope_uv,
        # Two rounded values over 20 °C: 0.05 of 39 µV/K.
        tolerance=1.3e-3,
        sources=(_SLOPE, _K_990, _K_1010),
        setting=_setting("k", 1000.0, 20.0),
        derived=True,
    ),
)

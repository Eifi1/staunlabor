"""The forgetting memory, checked: how closely the rows' refreshes follow each other and how much of the time they take, what
ten degrees and forty degrees do to a cell's holding time, and how little a cell shifts the wire it is read by.

Read on 2026-12-25: both papers of Liu and others whole in their models (the copies at the University of Illinois and ETH
Zürich), the two patents at patents.google.com, Lee and others' simulation at arXiv, Wikipedia's "Memory refresh".
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dram_refresh as engine

_RETENTION = (
    "J. Liu, B. Jaiyen, Y. Kim, C. Wilkerson, O. Mutlu, “An Experimental Study of Data Retention Behavior in Modern DRAM "
    "Devices”, ISCA 2013"
)
_RETENTION_URL = "https://courses.grainger.illinois.edu/CS534/fa2021/reading_list/9c.pdf"
_WIKI = "Wikipedia, “Memory refresh”"
_WIKI_URL = "https://en.wikipedia.org/wiki/Memory_refresh"

_GAP = Source(
    cite=f"{_WIKI}, § Refresh operation",
    url=_WIKI_URL,
    quote="For example, DDR SDRAM has a refresh time of 64 ms and 8,192 rows, so the refresh cycle interval is 7.8 μs.",
)
_ROWS = Source(
    cite=f"{_RETENTION}, §2.2",
    url=_RETENTION_URL,
    quote="This implies that each row is refreshed by every 8192nd refresh command, since 8192 × 7.8 µs ≈ 64 ms",
)
_BUSY = Source(
    cite=f"{_WIKI}, § Refresh overhead",
    url=_WIKI_URL,
    quote="For example, an SDRAM chip has 2^13=8,192 rows, a refresh interval of 64 ms, the memory bus runs at 133 MHz, and "
    "the refresh cycle takes 4 clock cycles. … (30 ns)(8192)=0.246 ms. So less than 0.4% of the memory chip's time will be "
    "taken by refresh cycles.",
)
_WARMTH = Source(
    cite=f"{_RETENTION}, §4.1",
    url=_RETENTION_URL,
    quote="The best-fit “peak” curve is of the form A e^(−0.0498T) + C, while the best-fit “tail” curve is of the form "
    "A e^(−0.0625T) + C. This implies that every 10 °C increase in temperature results in a reduction in retention time of "
    "1 − e^(−0.498) = 39.2% in the “common case”, and 1 − e^(−0.625) = 46.5% in the worst case.",
)
_HOT = Source(
    cite=f"{_RETENTION}, §4.2",
    url=_RETENTION_URL,
    quote="Our minimum tested retention time of ≈ 1.5 s therefore translates to a retention time of ≈ 126 ms at 85 °C",
)
_SHARING = Source(
    cite="US patent 7 692 990 B2, “Memory cell access circuit”, description",
    url="https://patents.google.com/patent/US7692990B2/en",
    quote="ΔVb1=(Vcell−Vb1h)*(Ccell/(Cb1+Ccell))",
)
_HALF = Source(
    cite="US patent 6 618 307 B2, “Dynamic DRAM sense amplifier”, description",
    url="https://patents.google.com/patent/US6618307B2/en",
    quote="Typically all bit lines are precharged to a mid point voltage level approximately equal to one half of a high "
    "voltage level (Vdd)",
)
_SIZES = Source(
    cite="D. Lee et al., “Understanding and Exploiting Design-Induced Latency Variation in Modern DRAM Chips”, "
    "arXiv:1610.09604, Simulation Methodology",
    url="https://arxiv.org/pdf/1610.09604",
    quote="We assume that the cell capacitance is 24 fF, and the bitline capacitance is 144 fF [96]. The cell and sense amplifier "
    "operating voltage is 1.2V",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {"power": "on", "interval_s": 0.064, "temperature_c": 45.0}
    out.update(values)
    return out


_START = engine.Memory()


def _middle(temperature_c: float) -> float:
    return engine.figures(engine.Memory(temperature_c=temperature_c), 0.0).middle_s


CASES: tuple[Case, ...] = (
    Case(
        key="gap",
        unit="µs",
        # 64 ms / 8192 = 7.8125 µs, which both sources round.
        expected=lambda: 64_000 / 8192,
        measured=lambda: engine.figures(_START, 0.0).row_us,
        tolerance=1e-6,
        sources=(_GAP, _ROWS),
        setting=_setting(),
    ),
    Case(
        key="busy",
        unit="ms",
        expected=lambda: 0.246,
        measured=lambda: engine.figures(_START, 0.0).busy * 64,
        # The source rounds to three digits: 0.0005 of 0.246.
        tolerance=0.0021,
        sources=(_BUSY,),
        setting=_setting(),
    ),
    Case(
        key="ten_warmer",
        unit="%",
        expected=lambda: 100 * (1 - math.exp(-0.498)),
        measured=lambda: 100 * (1 - _middle(60.0) / _middle(50.0)),
        tolerance=1e-6,
        sources=(_WARMTH,),
        setting=_setting(temperature_c=60.0),
    ),
    Case(
        key="hot",
        unit="ms",
        expected=lambda: 126.0,
        measured=lambda: 1000 * engine.figures(engine.Memory(temperature_c=85.0), 0.0).tested_s,
        # The source rounds to three digits: 0.5 of 126.
        tolerance=0.004,
        sources=(_HOT, _WARMTH),
        setting=_setting(temperature_c=85.0),
    ),
    Case(
        key="nudge",
        unit="mV",
        # (1.2 V − 0.6 V)·24/(144 + 24) = 85.7 mV.
        expected=lambda: 1000 * (1.2 - 0.6) * 24 / (144 + 24),
        measured=lambda: engine.figures(_START, 0.0).nudge_mv,
        tolerance=1e-6,
        sources=(_SHARING, _HALF, _SIZES),
        setting=_setting(),
    ),
)

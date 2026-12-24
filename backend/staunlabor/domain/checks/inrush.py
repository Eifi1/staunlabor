"""The bulb at switching on, checked: a 100-watt lamp's cold resistance against its hot
one, English Wikipedia's 9.5 and 144 ohms; the temperature at which its wire shines away
its hundred watts, against Agrawal's 2814 K; the time to 90 % of the light, against
General Electric's measured 0.13 s at 100 W and 0.67 s at 1000 W, the worst of the four
lamps; what a wire 1 % thinner at one place costs in life, against English Wikipedia's
25 %; and how much hotter such a place is in steady light, worked out by hand (derived).

The task's references were written from memory. That a bulb takes ten times its current
"in the first hundredth of a second" was not found: the first instant takes some fifteen
times, and in this model a hundred-watt lamp is down to 2.4 times after 10 ms. No source
read measures the overshoot of a thin place; the German Wikipedia describes it. Jones and
Langmuir's tables (1927) were not read, only Agrawal's fits to them. His Table I heads
the wires' thickness "metres" where the numbers are centimetres: only so do his own
temperatures and watts follow.

The page draws the browser port (``simulate/inrush.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers or worked by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import filament_inrush as engine

_URL_BULB = "https://en.wikipedia.org/wiki/Incandescent_light_bulb"
_URL_HEAT = "https://bibliotekanauki.pl/articles/1113541.pdf"
_CITE_HEAT = (
    "D. C. Agrawal, “Heating-times of tungsten filament incandescent lamps”, World News of Natural Sciences 15 "
    "(2017) 86–97"
)

_COLD = Source(
    cite="Wikipedia, “Incandescent light bulb”, on the filament's resistance",
    url=_URL_BULB,
    quote="The cold resistance of tungsten-filament lamps is about 1⁄15 the resistance when operating. For example, a "
    "100-watt, 120-volt lamp has a resistance of 144 ohms when lit, but the cold resistance is much lower (about 9.5 "
    "ohms).",
)
_NOTCH = Source(
    cite="Wikipedia, “Incandescent light bulb”, §Reducing filament evaporation",
    url=_URL_BULB,
    quote='Small variations in resistivity along the filament cause "hot spots" to form at points of higher '
    "resistivity; a variation of diameter of only 1% will cause a 25% reduction in service life.",
)
_VAPOUR = Source(
    cite="Wikipedia, “Tungsten”, the box of properties: heat of vaporization",
    url="https://en.wikipedia.org/wiki/Tungsten",
    quote="774 kJ/mol",
)
_POWER_LAW = Source(
    cite=f"{_CITE_HEAT}, §2",
    url=_URL_HEAT,
    quote="The index 1.214 is obtained by making a least-square fit to the available data on the resistivity of "
    "tungsten [4] in the range 293–3000 K.",
)
_BURNS = Source(
    cite=f"{_CITE_HEAT}, Table IIb, columns power, steady-state temperature and shadow factor",
    url=_URL_HEAT,
    quote="100 … 2814 … 0.88",
)
_BALANCE = Source(
    cite=f"{_CITE_HEAT}, §2",
    url=_URL_HEAT,
    quote="This fact modifies the steady-state temperature, slowdowns the rise of temperature and there is a drop in "
    "the light output; the steady-state temperature 𝑇𝑆 will be governed by the following relation for uncoiled "
    "filament",
)
_LIT = Source(
    cite=f"{_CITE_HEAT}, abstract",
    url=_URL_HEAT,
    quote="These are average times required for the filament to warm up to 90 per cent light output after the circuit "
    "is closed, or to cool down to 10 per cent after the circuit is opened, respectively.",
)
_LIT_TABLE = Source(
    cite=f"{_CITE_HEAT}, Table IIb, columns power and observed heating time",
    url=_URL_HEAT,
    quote="100 … 0.13 … 1000 … 0.67",
)

#: The sources' numbers, written out again by hand.
_HOT_OHM, _COLD_OHM = 144.0, 9.5
_BURNS_K = 2814.0
_LIT_S = {100: 0.13, 1000: 0.67}
_LOST = 0.25
#: The page's thin place, a tenth thinner.
_LEFT = 0.9


def _hotter() -> float:
    """How many times as hot as the wire the thin place is in steady light: heated
    ``r^1.214/d²`` times as hard, it shines ``d·r⁴·r^1.0748`` times as much. Halved
    between once and twice as hot until both agree."""
    low, high = 1.0, 2.0
    for _ in range(60):
        r = (low + high) / 2
        low, high = (r, high) if r**1.214 / _LEFT**2 > _LEFT * r**4 * r**1.0748 else (low, r)
    return low


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the hundred-watt lamp, an even wire, cold, the
    whole voltage at once, and what the case changes."""
    return {"power_w": 100.0, "thinner": 0.0, "ramp_s": 0.0, "start_k": 293.0} | values


CASES: tuple[Case, ...] = (
    Case(
        key="cold",
        unit="",
        # 144/9.5 = 15.2: the lamp's resistance lit over cold.
        expected=lambda: _HOT_OHM / _COLD_OHM,
        measured=lambda: (lambda f: f.hot_ohm / f.cold_ohm)(engine.figures(engine.Setup(thinner=0.0))),
        # "About 9.5 ohms", two digits.
        tolerance=0.05,
        sources=(_COLD, _POWER_LAW),
        setting=_setting(),
    ),
    Case(
        key="burns",
        unit="K",
        expected=lambda: _BURNS_K,
        measured=lambda: engine.figures(engine.Setup(thinner=0.0)).steady_k,
        # The source gives the shadow factor to two digits, which shifts the temperature by some K.
        tolerance=2e-3,
        sources=(_BURNS, _BALANCE),
        setting=_setting(),
    ),
    Case(
        key="lit",
        unit="s",
        expected=lambda: _LIT_S[100],
        measured=lambda: engine.figures(engine.Setup(thinner=0.0)).lit_s or 0.0,
        # A measured average, to two digits; the model leaves out the gas and the leads.
        tolerance=0.2,
        sources=(_LIT, _LIT_TABLE),
        setting=_setting(),
    ),
    Case(
        key="lit_large",
        unit="s",
        expected=lambda: _LIT_S[1000],
        measured=lambda: engine.figures(engine.Setup(1000, 0.0)).lit_s or 0.0,
        # The lamp the model meets worst of the four.
        tolerance=0.25,
        sources=(_LIT, _LIT_TABLE),
        setting=_setting(power_w=1000.0),
    ),
    Case(
        key="service",
        unit="",
        expected=lambda: _LOST,
        measured=lambda: 1 - engine.figures(engine.Setup(thinner=0.01)).life,
        # A rule of thumb in round numbers, against the vapour's heat.
        tolerance=0.1,
        sources=(_NOTCH, _VAPOUR),
        setting=_setting(thinner=0.01),
    ),
    Case(
        key="spot",
        unit="",
        # r^3.8608 = 1/0.9³, r = 1.0853: 3054 K where the wire has 2814 K.
        expected=_hotter,
        measured=lambda: (lambda f: f.spot_steady_k / f.steady_k)(engine.figures(engine.Setup(thinner=0.1))),
        # Halved by hand, a power in the engine: rounding only.
        tolerance=1e-9,
        sources=(_POWER_LAW, _BALANCE),
        derived=True,
        setting=_setting(thinner=0.1),
    ),
)

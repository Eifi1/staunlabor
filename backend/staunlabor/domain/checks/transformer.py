"""Two coils and no wire between, checked: OpenStax's transformer on the pole (fifty
times the turns, fifty times the voltage), its rule for the currents and the
resistance the source sees behind the turns; the transformer's EMF equation for the
flux; the left coil's current with a gap in the iron, by the magnetic circuit
(derived); and the height of the lamp's flash after the battery is switched on, by
small steps (derived), of which Faraday's ring of 1831 has the sense: a push of the
needle, then rest.

The task's references were written from memory; Wikipedia's "Mutual inductance" is
"Inductance" today. The sources' transformers lose nothing; the page's coils have
the wire's resistance and some flux through the air, so it is off them by a per
cent or two.

There is no time loop: the page draws the browser port (``simulate/transformer.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the engine's
:func:`mains` and :func:`battery`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import coupled_coils as engine

_OPENSTAX = "https://openstax.org/books/university-physics-volume-2/pages/15-6-transformers"
_WIKI = "https://en.wikipedia.org/wiki/Transformer"

_POLE = Source(
    cite="OpenStax, “University Physics Volume 2”, section 15.6, A Step-Down Transformer",
    url=_OPENSTAX,
    quote="A transformer on a utility pole steps the rms voltage down from 12 kV to 240 V. … the primary winding has "
    "50 times the number of turns in the secondary winding.",
)
_CURRENTS = Source(
    cite="OpenStax, “University Physics Volume 2”, section 15.6",
    url=_OPENSTAX,
    quote="If the voltage is stepped up, the current is stepped down, and vice versa.",
)
_SEEN = Source(
    cite="Wikipedia, “Transformer”, §Ideal transformer",
    url=_WIKI,
    quote="The load impedance referred to the primary circuit is equal to the turns ratio squared times the secondary "
    "circuit load impedance.",
)
_EMF = Source(
    cite="Wikipedia, “Transformer”, §Transformer EMF equation (E = 4.44·f·N·A·B)",
    url=_WIKI,
    quote="If the flux in the core is purely sinusoidal, the relationship for either winding between its rms voltage "
    "Erms of the winding, and the supply frequency f, number of turns N, core cross-sectional area A in m2 and peak "
    "magnetic flux density Bpeak in Wb/m2 or T (tesla) is given by the universal EMF equation",
)
_RELUCTANCE = Source(
    cite="Wikipedia, “Magnetic circuit”, §Reluctance (ℛ = l/(μ·A))",
    url="https://en.wikipedia.org/wiki/Magnetic_circuit",
    quote="The reluctance of a magnetically uniform magnetic circuit element can be calculated as",
)
_FARADAY = Source(
    cite="M. Faraday, “Experimental Researches in Electricity”, vol. 1, §28 (1831)",
    url="https://www.gutenberg.org/ebooks/14986",
    quote="but though the contact was continued, the effect was not permanent, for the needle soon came to rest in its "
    "natural position, as if quite indifferent to the attached electro-magnetic arrangement.",
)

#: The page's coils, written out again by hand, not taken from the engine: a turn's
#: resistance, the iron's cross-section, its length over its permeability, and what
#: one turn has through the air.
_TURN_OHM, _AREA, _IRON, _AIR = 0.012, 16e-4, 0.48e-3, 3e-8
_MU_0 = 4e-7 * math.pi


def _setting(setup: engine.Setup, source: str = "mains") -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "source": source,
        "n1": setup.n1,
        "n2": setup.n2,
        "gap_mm": setup.gap_mm,
        "load_ohm": setup.load_ohm,
    }


_FIFTY = engine.Setup(n1=1000.0, n2=20.0, load_ohm=10_000.0)
_BRIGHT = engine.Setup(load_ohm=100.0)
_EMPTY = engine.Setup(n2=600.0, load_ohm=10_000.0)
_APART = engine.Setup(n2=600.0, gap_mm=1.0, load_ohm=10_000.0)


def _current_ratio() -> float:
    f = engine.mains(_BRIGHT)
    return f.i1_a / f.i2_a


def _idle_ma() -> float:
    """6 V over the left coil's resistance and its reactance at 50 Hz, its lamp's side open."""
    one_turn = _MU_0 * _AREA / (_IRON + 2 * 1e-3) + _AIR
    return 6000 / math.hypot(600 * _TURN_OHM, 2 * math.pi * 50 * 600**2 * one_turn)


def _stepped_flash_v(until: float = 0.01, steps: int = 2000) -> float:
    """The lamp's highest voltage, the page's two circuits worked through by midpoint steps of 5 µs from
    the moment of switching on."""
    shared = _MU_0 * _AREA / _IRON
    l1, l2, m = 600**2 * (shared + _AIR), 1200**2 * (shared + _AIR), 600 * 1200 * shared
    r1, r2 = 600 * _TURN_OHM, 1200 * _TURN_OHM + 1000

    def slope(i1: float, i2: float) -> tuple[float, float]:
        left, right = 6 - r1 * i1, -r2 * i2
        return (l2 * left + m * right) / (l1 * l2 - m * m), (m * left + l1 * right) / (l1 * l2 - m * m)

    i1 = i2 = most = 0.0
    dt = until / steps
    for _ in range(steps):
        a, b = slope(i1, i2)
        a, b = slope(i1 + a * dt / 2, i2 + b * dt / 2)
        i1, i2 = i1 + a * dt, i2 + b * dt
        most = max(most, i2)
    return 1000 * most


CASES: tuple[Case, ...] = (
    Case(
        key="pole",
        unit="",
        # 12 kV to 240 V: a fiftieth of the turns, a fiftieth of the voltage.
        expected=lambda: 12_000 / 240,
        measured=lambda: engine.VOLTS / engine.mains(_FIFTY).lamp_v,
        # The page's second coil misses the 0.7 % of the flux that closes through the air.
        tolerance=0.01,
        sources=(_POLE,),
        setting=_setting(_FIFTY),
    ),
    Case(
        key="currents",
        unit="",
        # Twice the turns on the right: the left current is twice the right one.
        expected=lambda: 1200 / 600,
        measured=_current_ratio,
        # The left coil also needs a little current to magnetise the iron.
        tolerance=0.02,
        sources=(_CURRENTS,),
        setting=_setting(_BRIGHT),
    ),
    Case(
        key="seen",
        unit="W",
        # Behind twice the turns 1000 ohms look like 250: (6 V)²/250 Ω = 0.144 W.
        expected=lambda: 6**2 / (1000 * (600 / 1200) ** 2),
        measured=lambda: engine.mains(engine.Setup()).source_w,
        # The wire's own resistance keeps some of the 6 V from the lamp.
        tolerance=0.06,
        sources=(_SEEN,),
        setting=_setting(engine.Setup()),
    ),
    Case(
        key="emf",
        unit="µWb",
        # 6 V/(4.44 · 50 Hz · 600) = 45.0 µWb.
        expected=lambda: 6 / (4.44 * 50 * 600) * 1e6,
        measured=lambda: engine.mains(_EMPTY).flux_uwb,
        tolerance=0.01,
        sources=(_EMF,),
        setting=_setting(_EMPTY),
    ),
    Case(
        key="idle",
        unit="mA",
        expected=_idle_ma,
        measured=lambda: 1000 * engine.mains(_APART).i1_a,
        # By hand the right coil carries nothing; on the page a lamp of 10 kΩ.
        tolerance=0.01,
        sources=(_RELUCTANCE,),
        derived=True,
        setting=_setting(_APART),
    ),
    Case(
        key="flash",
        unit="V",
        expected=_stepped_flash_v,
        measured=lambda: engine.battery(engine.Setup()).flash_v,
        tolerance=1e-4,
        sources=(_FARADAY,),
        derived=True,
        setting=_setting(engine.Setup(), "battery"),
    ),
)

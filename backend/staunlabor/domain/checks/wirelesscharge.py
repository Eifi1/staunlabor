"""Charging without a plug, checked: two round turns set side by side, against
Grover's handbook as Poletkin and Korvink print it; the share that arrives, against
WiTricity's formula; the coupling of the two whole coils, against Neumann's integral
summed over short straight pieces (derived); the best share without a capacitor,
against the circuit solved for one load after another (derived); and the coupling
Philips Research measured on coils of 30 mm, read off its published graph (derived:
all lengths grown to the page's coil).

Read on 2026-12-26. The Wireless Power Consortium's pages of 2015 stand in the
Internet Archive; Grover's handbook itself was not read, only the numbers the
article quotes from it. The task's "half the power is gone two centimetres aside"
has no source: it depends on what the charger holds, and the page works out both.

There is no time loop: the page draws the browser port
(``simulate/wirelesscharge.ts``), held to this engine by ``simulate/cases``. The
expected values are worked out here, never by the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import resonant_coupling as engine

_URL_IND = "https://en.wikipedia.org/wiki/Inductance"
_WPC = "https://web.archive.org/web/20150113074917/http://www.wirelesspowerconsortium.com/technology/"

_GROVER = Source(
    cite="K. V. Poletkin, J. G. Korvink, “Efficient calculation of the mutual inductance of arbitrarily oriented circular "
    "filaments via a generalisation of the Kalantarov-Zeitlin method”, arXiv:1903.10207, Example 7",
    url="https://arxiv.org/abs/1903.10207",
    quote="Example 7 (Example 63, page 178 in Grover's book [4]) Two circles of the same diameter of 2a = 2A = 48 in = "
    "121.92 cm are arranged so that the distance between their planes d = 15 in = 38.1 cm and the distance between their "
    "axes is ρ = 47.7 in = 121.158 cm … Grover's book −24.56, The Babič formula −24.5728, This work, Eq. (16) −24.5728 "
    "[M, nH]",
)
_WITRICITY = Source(
    cite="M. Kesler, “Highly Resonant Wireless Power Transfer: Safe, Efficient, and over Distance”, WiTricity Corporation "
    "(2017), p. 9, on its equations 6 and 9, in the Internet Archive",
    url="https://web.archive.org/web/20231104175815/https://witricity.com/wp-content/uploads/2016/12/White_Paper_20161218.pdf",
    quote="Note that the best possible efficiency of a wireless power transmission system only depends on the system "
    "figure-of-merit, which can also be written in terms of the magnetic coupling coefficient between the resonators, k, "
    "and the unloaded resonator quality factors, Qs and Qd",
)
_OPT = Source(
    cite="Wikipedia, “Resonant inductive coupling”, §WiTricity type resonant inductive coupling system",
    url="https://en.wikipedia.org/wiki/Resonant_inductive_coupling",
    quote="It can be shown that a figure of merit for the efficiency is: U = k √(Q₁Q₂) … And the maximum achievable "
    "efficiency is: η_opt = U² / (1 + √(1 + U²))²",
)
_NEUMANN = Source(
    cite="Wikipedia, “Inductance”, §Mutual inductance of two wire loops",
    url=_URL_IND,
    quote="The mutual inductance by a filamentary circuit m on a filamentary circuit n is given by the double integral "
    "Neumann formula: L_{m,n} = μ₀/4π ∮_{C_m} ∮_{C_n} dx_m·dx_n / |x_m − x_n|",
)
_LOOP = Source(
    cite="Wikipedia, “Inductance”, §Self-inductance of thin wire shapes",
    url=_URL_IND,
    quote="Circular loop: L = μ₀r [ln(8r/a) − 2 + Y/4 + O(a²/r²)]; r: loop radius; a: wire radius",
)
_K = Source(
    cite="Wikipedia, “Inductance”, §Coupling coefficient",
    url=_URL_IND,
    quote="M = k √(L₁L₂) where k is the coupling coefficient, L₁ is the inductance of the first coil, and L₂ is the "
    "inductance of the second coil.",
)
_RESONANT = Source(
    cite="Wireless Power Consortium, “Resonant coupling” (2015), in the Internet Archive",
    url=_WPC + "resonant-coupling.html",
    quote="Especially for systems with a low coupling factor, a resonant receiver can improve the power transfer.",
)
_PRINCIPLE = Source(
    cite="Wireless Power Consortium, “Basic principle of inductive power transmission” (2015), in the Internet Archive",
    url=_WPC + "basic-principle-of-inductive-power-transmission.html",
    quote="An alternating current in the transmitter coil generates a magnetic field which induces a voltage in the "
    "receiver coil. This voltage can be used to power a mobile device or charge a battery. The efficiency of the power "
    "transfer depends on the coupling (k) between the inductors and their quality (Q).",
)
_MEASURED = Source(
    cite="E. Waffenschmidt (Philips Research), “Qi Coupling Factor”, Wireless Power Consortium (2015), in the Internet "
    "Archive; the value read off the graph, at 5 mm and no displacement, to about 0.01",
    url=_WPC + "coupling-factor.html",
    quote="Figure 6 shows this effect for an ideal arrangement of planar coils with 30 mm diameters. It shows the measured "
    "and calculated coupling factor for parallel coils at different misalignment distances at the horizontal axis.",
)

#: The page's coils, written out again: ten turns from 19 to 40 mm across, the wire 1 mm thick.
_RADII = [(19 + 21 * n / 9) / 2000 for n in range(10)]
_WIRE_M = 0.0005
_PIECES = 64


def _shared(a: float, b: float, gap: float, offset: float) -> float:
    """Neumann's double integral over two rings of :data:`_PIECES` pieces each."""
    turn = [2 * math.pi * n / _PIECES for n in range(_PIECES)]
    total = 0.0
    for s in turn:
        x, y = a * math.cos(s), a * math.sin(s)
        for t in turn:
            away = math.hypot(offset + b * math.cos(t) - x, b * math.sin(t) - y, gap)
            total += a * b * math.cos(s - t) / away
    return 1e-7 * total * (2 * math.pi / _PIECES) ** 2


def _beside(a: float, b: float) -> float:
    """The same for two rings in one plane round one middle: one ring's integral is 2π, the other's summed finely."""
    n = 1024
    turn = (2 * math.pi * k / n for k in range(n))
    return (
        1e-7
        * 2
        * math.pi
        * sum(a * b * math.cos(t) / math.sqrt(a * a + b * b - 2 * a * b * math.cos(t)) for t in turn)
        * (2 * math.pi / n)
    )


def _coupling_by_pieces(gap: float, offset: float) -> float:
    own = sum(4e-7 * math.pi * r * (math.log(8 * r / _WIRE_M) - 2 + 0.25) for r in _RADII)
    own += sum(_beside(a, b) for a in _RADII for b in _RADII if a != b)
    # Two unequal turns share the same whichever of them lies in the table.
    both = sum((1 if a == b else 2) * _shared(a, b, gap, offset) for i, a in enumerate(_RADII) for b in _RADII[: i + 1])
    return both / own


def _best_by_trying(k: float, quality: float) -> float:
    """The largest share over all loads, the phone's coil without a capacitor: 1 A in the
    charger's coil, both coils' ``ωL`` one ohm, the load closed in on by thirds."""
    own = 1 / quality

    def share(load: float) -> float:
        phone = abs(1j * k / (own + load + 1j)) ** 2
        return phone * load / (own + phone * (own + load))

    low, high = 1e-4, 1e4
    for _ in range(200):
        third = (high / low) ** (1 / 3)
        if share(low * third) < share(high / third):
            low *= third
        else:
            high /= third
    return share(low)


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {"gap_mm": 4.0, "offset_mm": 0.0, "quality": 100.0, "capacitor": "with"}
    out.update(values)
    return out


def _best(u: float) -> float:
    return u * u / (1 + math.sqrt(1 + u * u)) ** 2


_ASIDE = engine.Setup(offset_mm=20.0)
_BARE = engine.Setup(offset_mm=20.0, tuned=False)
_LIFTED = engine.Setup(gap_mm=10.0, offset_mm=15.0)
#: Philips' coils of 30 mm, 5 mm apart, grown to the page's 40 mm.
_GROWN = engine.Setup(gap_mm=5 * 40 / 30)

CASES: tuple[Case, ...] = (
    Case(
        key="turns",
        unit="nH",
        # The article's −24.5728 nH: the second turn lies in the field that comes back.
        expected=lambda: -24.5728,
        measured=lambda: engine.mutual_h(0.6096, 0.6096, 0.381, 1.21158) * 1e9,
        # The article prints six digits.
        tolerance=3e-6,
        sources=(_GROVER, _NEUMANN),
        setting=_setting(offset_mm=30.0),
    ),
    Case(
        key="share",
        unit="",
        # U = 10.345: 107.02/(1 + 10.393)² = 0.8245.
        expected=lambda: _best(engine.figures(_ASIDE).merit),
        measured=lambda: engine.figures(_ASIDE).share,
        # The same formula in another shape: rounding only.
        tolerance=1e-12,
        sources=(_OPT, _WITRICITY),
        setting=_setting(offset_mm=20.0),
    ),
    Case(
        key="coils",
        unit="",
        # A hundred pairs of turns, each summed over 64 × 64 pieces: 0.1612.
        expected=lambda: _coupling_by_pieces(0.010, 0.015),
        measured=lambda: engine.figures(_LIFTED).coupling,
        # 10 mm apart, 64 pieces a ring are enough for more digits than this.
        tolerance=1e-9,
        sources=(_NEUMANN, _LOOP, _K),
        derived=True,
        setting=_setting(gap_mm=10.0, offset_mm=15.0),
    ),
    Case(
        key="bare",
        unit="",
        # 0.3451, at a load of about the coil's own ωL.
        expected=lambda: _best_by_trying(engine.figures(_BARE).coupling, 100.0),
        measured=lambda: engine.figures(_BARE).share,
        # At its top the share is flat: the load found by thirds is good to eight digits, the share to more.
        tolerance=1e-9,
        sources=(_PRINCIPLE, _RESONANT),
        derived=True,
        setting=_setting(offset_mm=20.0, capacitor="without"),
    ),
    Case(
        key="measured",
        unit="",
        # The graph's triangle for 5 mm at no displacement.
        expected=lambda: 0.43,
        measured=lambda: engine.figures(_GROWN).coupling,
        # A measurement read off a graph, on coils whose turns and inner width the source does not give.
        tolerance=0.12,
        sources=(_MEASURED,),
        derived=True,
        setting=_setting(gap_mm=_GROWN.gap_mm),
    ),
)

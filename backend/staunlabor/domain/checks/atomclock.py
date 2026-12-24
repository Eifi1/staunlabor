"""The clock whose pendulums are all alike, checked: how long a cloud of caesium is away from the
box in Braunschweig's fountain, and how wide its middle fringe is; what one flash and two make of
a microwave that is a little off; what chance leaves open in the Paris fountain; and by how much a
clock runs faster for standing higher.

The expected values are the sources' own numbers, or worked by hand from their formulas, never
taken from the engine.
"""

from __future__ import annotations

import math
import statistics

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import atomic_clock as engine

_PTB = Source(
    cite="S. Weyers et al., “Advances in the accuracy, stability, and reliability of the PTB primary fountain "
    "clocks”, Metrologia 55 (2018), p. 789 (arXiv:1809.03362), §2",
    url="https://arxiv.org/abs/1809.03362",
    quote="the cylindrical TE011 Ramsey cavity after 179 ms, 63.5 cm above the cooling region. The maximum height of "
    "the ballistic trajectory is 1.00 m and the Ramsey interrogation time is TR = 545 ms, yielding an 0.92 Hz FWHM "
    "central Ramsey fringe.",
)
_RABI = Source(
    cite="Wikipedia, “Ramsey interferometry”, §The Rabi method",
    url="https://en.wikipedia.org/wiki/Ramsey_interferometry",
    quote="P(Δ,v,L,Ω⊥) = 1/(1 + (Δ/Ω⊥)²) · sin²(L/(2v) · √(Ω⊥² + Δ²)). This probability will be at its maximum when "
    "Ω⊥τ = π.",
)
_RAMSEY = Source(
    cite="Wikipedia, “Ramsey interferometry”, §Ramsey method",
    url="https://en.wikipedia.org/wiki/Ramsey_interferometry",
    quote="P(T,Δ) = cos²(ΔT/2) = cos²(ΔL/(2v)). This probability function describes the well-known Ramsey fringes.",
)
_PARIS = Source(
    cite="J. Guéna et al., “Progress in atomic fountains at LNE-SYRTE”, IEEE Trans. UFFC 59 (2012), p. 391 "
    "(arXiv:1204.3621), §II and Fig. 1",
    url="https://arxiv.org/abs/1204.3621",
    quote="133Cs and 87Rb atoms are captured, launched, state selected, probed and detected simultaneously at each "
    "fountain cycle of 1.6 s. … The black points are obtained for a high atom number: Nat = 5 × 10⁶ detected atoms. "
    "… The blue line corresponds to 1.6 × 10⁻¹⁴ τ^(−1/2).",
)
_HEIGHT = Source(
    cite="T. Bothwell et al., “Resolving the gravitational redshift within a millimeter atomic sample”, Nature 602 "
    "(2022), p. 420 (arXiv:2109.12238)",
    url="https://arxiv.org/abs/2109.12238",
    quote="The gravitational redshift at Earth's surface corresponds to a fractional frequency gradient of "
    "−1.09×10⁻¹⁹/mm in the coordinate system of Fig. 1a.",
)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Braunschweig's toss, on the pitch, and what the case changes."""
    out: dict[str, float | str] = {"flashes": 2, "height_cm": 36.5, "atoms": 10_000, "offset_hz": 0.0}
    out.update(values)
    return out


def _scatter_at_one_second() -> float:
    """Paris's cloud, the clock left to itself: how far its readings scatter, as a share of the
    caesium's pitch. A reading takes a pair of tosses, and the scatter falls with the root of the time."""
    track = engine.regulate(engine.Setup(atoms=5_000_000), engine.MOST_PAIRS, engine.EXHIBIT_SEED)
    scatter = statistics.pstdev(track[engine.SETTLING + 1 :]) / engine.CAESIUM_HZ
    return scatter * math.sqrt(2 * engine.CYCLE_S)


def _one_by_hand() -> float:
    """5 Hz off, a flash of 10 ms: b = 314.16, Δ = 31.42, so Δ/b = 1/10."""
    return math.sin(math.pi / 2 * math.sqrt(1.01)) ** 2 / 1.01


CASES: tuple[Case, ...] = (
    Case(
        key="toss",
        unit="s",
        expected=lambda: 0.545,
        # 1.00 m less 63.5 cm: 36.5 cm above the box.
        measured=lambda: engine.waiting_s(36.5),
        tolerance=0.005,
        sources=(_PTB,),
        setting=_setting(),
    ),
    Case(
        key="width",
        unit="Hz",
        expected=lambda: 0.92,
        measured=lambda: engine.width_hz(engine.Setup()),
        # The flash is assumed to last 10 ms; hard, short flashes would give 1/(2T) = 0.917.
        tolerance=0.02,
        sources=(_PTB,),
        setting=_setting(),
    ),
    Case(
        key="one",
        unit="",
        # sin²(π/2 · √1.01)/1.01 = 0.99004.
        expected=_one_by_hand,
        measured=lambda: engine.share(engine.Setup(flashes=1), 5.0),
        tolerance=1e-9,
        sources=(_RABI,),
        setting=_setting(flashes=1, offset_hz=5.0),
    ),
    Case(
        key="two",
        unit="",
        # cos²(π · 0.5 · 0.545) = 0.4295; the flashes' 10 ms make it 0.4243.
        expected=lambda: math.cos(math.pi * 0.5 * 0.545) ** 2,
        measured=lambda: engine.share(engine.Setup(), 0.5),
        tolerance=0.02,
        sources=(_RAMSEY, _PTB),
        setting=_setting(offset_hz=0.5),
    ),
    Case(
        key="chance",
        unit="",
        expected=lambda: 1.6e-14,
        measured=_scatter_at_one_second,
        # Paris does not give its height there; Braunschweig's stands in for it.
        tolerance=0.2,
        sources=(_PARIS,),
        setting=_setting(atoms=5_000_000),
    ),
    Case(
        key="height",
        unit="",
        expected=lambda: 1.09e-19,
        measured=lambda: engine.redshift(0.001),
        # The source gives three digits.
        tolerance=0.005,
        sources=(_HEIGHT,),
        setting=_setting(),
    ),
)

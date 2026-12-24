"""The clock that runs slow in flight, checked: the factor at 0.8 of light's
speed, against the 0.6 of Wikipedia's travelling twin; at 0.98, against
Stewart's "about five times longer"; on Mount Washington, against Wikipedia's
"approximately 10.2"; the way as the muons have it, against the formula of the
length contraction; how far half of them would come if all clocks ran alike,
against Wikipedia's 456 m; and the mean life in CERN's storage ring, against the
64.419 µs measured there.

The task named Wikipedia's articles, Frisch and Smith and the PDG, and they hold.
Of Bailey's paper the abstract was read, not the text; Frisch and Smith's abstract is
quoted as ``checks/cloud.py`` has it.
Wikipedia's "only 27 muons" an hour without time dilation does not follow from the
563 an hour, 6.4 µs and 2.2 µs it stands beside (they give 31), so neither the page nor
a case uses it. Their count at sea level, for which the muons' slowing in the air
is needed, is checked at the cloud chamber (``checks/cloud.py``).

There is no route: what is measured is the engine's :func:`figures`, which the
browser port (``simulate/muon.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import time_dilation as engine

_DILATION = "https://en.wikipedia.org/wiki/Time_dilation"
_TESTS = "https://en.wikipedia.org/wiki/Experimental_testing_of_time_dilation"

_FORMULA = Source(
    cite="Wikipedia, “Time dilation”, §Simple inference",
    url=_DILATION,
    quote="Keeping the speed of light constant in the observer's frame and the clock's frame requires a lengthening "
    "(that is dilation) of the time period between the ticks of this clock Δt′ from the observer's perspective. … "
    "By the Pythagorean theorem, the length of the half path is D = √((½vΔt′)² + L²). … "
    "Δt′ = Δt/√(1 − v²/c²) = γΔt.",
)
_TWIN = Source(
    cite="Wikipedia, “Twin paradox”, §Specific example",
    url="https://en.wikipedia.org/wiki/Twin_paradox",
    quote="Consider a space ship travelling from Earth to the nearest star system: a distance d = 4 light years away, "
    "at a speed v = 0.8c (i.e., 80% of the speed of light). … In this case α = 0.6 and the travellers will have aged "
    "only 0.6 × 10 = 6 years when they return.",
)
_FIVE = Source(
    cite="Wikipedia, “Time dilation”, §Experimental testing, after J. V. Stewart, Intermediate Electromagnetic "
    "Theory (2001), p. 705",
    url=_DILATION,
    quote="Taking the muon lifetime at rest as the laboratory value of 2.197 μs, the lifetime of a "
    "cosmic-ray-produced muon traveling at 98% of the speed of light is about five times longer, in agreement with "
    "observations.",
)
_SUMMIT = Source(
    cite="Wikipedia, “Experimental testing of time dilation”, §Frisch–Smith experiment",
    url=_TESTS,
    quote="The time dilation factor for muons on Mount Washington traveling at 0.995 c to 0.9954 c is approximately "
    "10.2. Their kinetic energy and thus their velocity was diminished until they reached the elevation of Cambridge "
    "to 0.9881 c and 0.9897 c due to the interaction with the atmosphere, reducing the dilation factor to 6.8.",
)
_FRISCH = Source(
    cite="D. H. Frisch and J. H. Smith, “Measurement of the Relativistic Time Dilation Using μ-Mesons”, "
    "Am. J. Phys. 31, 342–355 (1963), abstract",
    url="https://doi.org/10.1119/1.1969508",
    quote="μ-mesons incident on top of Mt. Washington, New Hampshire, were selected to have speeds in the range "
    "between 0.9950 c and 0.9954 c.",
)
_CONTRACTION = Source(
    cite="Wikipedia, “Experimental testing of time dilation”, §Theory",
    url=_TESTS,
    quote="The contraction formula is given by L = L₀/γ, where L₀ is the proper length of the atmosphere and L its "
    "contracted length.",
)
_HALF = Source(
    cite="Wikipedia, “Muon”, §Muon sources",
    url="https://en.wikipedia.org/wiki/Muon",
    quote="Although their lifetime without relativistic effects would allow a half-survival distance of only about "
    "456 m (2.197 μs × ln(2) × 0.9997 c) at most (as seen from Earth), the time dilation effect of special relativity "
    "(from the viewpoint of the Earth) allows cosmic ray secondary muons to survive the flight to the Earth's surface",
)
_RING = Source(
    cite="J. Bailey et al., “Measurements of relativistic time dilatation for positive and negative muons in a "
    "circular orbit”, Nature 268, 301–305 (1977), abstract",
    url="https://doi.org/10.1038/268301a0",
    quote="The lifetimes of both positive and negative relativistic (γ = 29.33) muons have been measured in the CERN "
    "Muon Storage Ring with the results τ+ = 64.419 (58) µs, τ− = 64.368 (29) µs The value for positive muons is in "
    "accordance with special relativity and the measured lifetime at rest: the Einstein time dilation factor agrees "
    "with experiment with a fractional error of 2×10−3 at 95% confidence.",
)
_LIFE = Source(
    cite="Particle Data Group, S. Navas et al., Phys. Rev. D 110, 030001 (2024), listing of the muon, mean life",
    url="https://pdg.lbl.gov/2024/listings/rpp2024-list-muon.pdf",
    quote="µ MEAN LIFE τ … VALUE (10−6 s) … 2.1969811±0.0000022 OUR AVERAGE",
)

#: The sources' numbers, written out again, not taken from the engine.
_SUMMIT_SPEED = (0.9950 + 0.9954) / 2
_SUMMIT_M = 1917.0
_LIGHT = 299_792_458.0
#: 2.197 µs · ln 2 · 0.9997 c.
_HALF_SPEED = 0.9997
_HALF_M = 2.197e-6 * math.log(2) * _HALF_SPEED * _LIGHT
#: The speed whose factor is the ring's 29.33.
_RING_SPEED = math.sqrt(1 - 1 / 29.33**2)


def _flight(speed: float, height_m: float = _SUMMIT_M) -> engine.MuonFigures:
    return engine.figures(engine.Setup(speed, height_m, 1.0))


def _setting(speed: float, height_m: float = _SUMMIT_M) -> dict[str, float | str]:
    """What "Set it up" sets: the speed, the height, the muons arrived."""
    return {"speed": speed, "height_m": height_m, "flown": 1.0}


CASES: tuple[Case, ...] = (
    Case(
        key="twin",
        unit="",
        # The traveller ages 0.6 of our years: our clock runs 1/0.6 = 1.6667 times as fast.
        expected=lambda: 1 / 0.6,
        measured=lambda: _flight(0.8).gamma,
        tolerance=1e-9,
        sources=(_TWIN, _FORMULA),
        setting=_setting(0.8),
    ),
    Case(
        key="five",
        unit="",
        expected=lambda: 5.0,
        measured=lambda: _flight(0.98).gamma,
        # "About five": a figure of one digit; the page's is 5.03.
        tolerance=0.1,
        sources=(_FIVE, _FORMULA),
        setting=_setting(0.98),
    ),
    Case(
        key="summit",
        unit="",
        expected=lambda: 10.2,
        measured=lambda: _flight(_SUMMIT_SPEED).gamma,
        # Over the speeds chosen, 0.9950 to 0.9954 c, the factor runs from 10.01 to 10.44.
        tolerance=0.025,
        sources=(_SUMMIT, _FRISCH, _FORMULA),
        setting=_setting(_SUMMIT_SPEED),
    ),
    Case(
        key="way",
        unit="m",
        # 1917 m · √(1 − 0.9952²) = 187.6 m.
        expected=lambda: _SUMMIT_M * math.sqrt(1 - _SUMMIT_SPEED**2),
        measured=lambda: _flight(_SUMMIT_SPEED).way_m,
        tolerance=1e-9,
        sources=(_CONTRACTION, _FORMULA, _SUMMIT),
        setting=_setting(_SUMMIT_SPEED),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: _flight(_HALF_SPEED, _HALF_M).share_alike,
        # The source's 2.197 µs is the PDG's 2.1969811 µs rounded.
        tolerance=1e-5,
        sources=(_HALF, _LIFE),
        setting=_setting(_HALF_SPEED, _HALF_M),
    ),
    Case(
        key="ring",
        unit="s",
        expected=lambda: 64.419e-6,
        measured=lambda: _flight(_RING_SPEED).life_s,
        # The measurement's own fractional error at 95 % confidence.
        tolerance=2e-3,
        sources=(_RING, _LIFE),
        setting=_setting(_RING_SPEED),
    ),
)

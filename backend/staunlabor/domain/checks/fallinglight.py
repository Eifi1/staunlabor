"""Falling light, checked: the Harvard tower's shift, down and up together, the speed that undoes a metre, the two clocks a third of a
metre apart and the two in Tokyo's tower (all sourced); the two counters' difference by the line's own formula (derived).

Pound and Rebka's paper of 1960 itself could not be read (the publisher's page refuses a program): its numbers are Wikipedia's and
HyperPhysics's. HyperPhysics gives 4.92·10⁻¹⁵ as "the" shift of 22.6 m; its own next lines show that it is the difference between down and up.
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gravitational_redshift as engine
from staunlabor.domain.experiments.gravitational_redshift import Setup

_POUND = "https://en.wikipedia.org/wiki/Pound%E2%80%93Rebka_experiment"
_REDSHIFT = "https://en.wikipedia.org/wiki/Gravitational_redshift"

_TOWER = Source(
    cite="Wikipedia, “Pound–Rebka experiment”, “Experimental setup” and “Modulation technique to detect small shifts”",
    url=_POUND,
    quote="The distance between the source and absorber was 22.5 meters (74 ft). … the anticipated gravitational frequency shift was only "
    "2.5×10−15.",
)
_BOTH = Source(
    cite="R. Nave, HyperPhysics, “Harvard Tower Experiment”",
    url="https://hyperphysics.gsu.edu/hbase/Relativ/gratim.html",
    quote="In just 22.6 meters, the fractional gravitational red shift given by is just 4.92 x 10 -15 … Comparing the energy shifts on "
    "the upward and downward paths gives a predicted difference",
)
_METRE = Source(
    cite="Wikipedia, “Gravitational redshift”, “Uniform gravitational field or acceleration”",
    url=_REDSHIFT,
    quote="On Earth's surface (or in a spaceship accelerating at 1 g), the gravitational redshift is approximately 1.1×10−16, the "
    "equivalent of a 3.3×10−8 m/s Doppler shift for every 1 m of altitude.",
)
_NIST = Source(
    cite="NIST, “NIST Pair of Aluminum Atomic Clocks Reveal Einstein's Relativity at a Personal Scale” (2010)",
    url="https://www.nist.gov/news-events/news/2010/09/nist-pair-aluminum-atomic-clocks-reveal-einsteins-relativity-personal-scale",
    quote="physicists at the National Institute of Standards and Technology (NIST) have measured this effect at a more down-to-earth "
    "scale of 33 centimeters, or about 1 foot … adding up to approximately 90 billionths of a second over a 79-year lifetime",
)
_TOKYO = Source(
    cite="Wikipedia, “Gravitational redshift”, “Terrestrial tests”",
    url=_REDSHIFT,
    quote="The measurement took place at Tokyo Skytree where the clocks were separated by approximately 450 m and connected by telecom "
    "fibers. … By Ramsey spectroscopy of the strontium-87 optical clock transition (429 THz, 698 nm) the group determined the "
    "gravitational redshift between the two optical clocks to be 21.18 Hz",
)
_LINE = Source(
    cite="Wikipedia, “Pound–Rebka experiment”, “Modulation technique to detect small shifts”",
    url=_POUND,
    quote="Although the 14.4 keV recoilless emission line of 57Fe had a half-width of 1.13×10−12 … maximum velocity amplitude "
    "corresponding to the maximum change of absorption with velocity of the resonance curve for a given combination of source and "
    "absorber (typically around 0.10 mm/s). … They typically achieved a fractional absorbance maximum depth of about 0.3",
)

_PAGE = Setup()
_NAVE = Setup(height_m=22.6)
_ONE = Setup(height_m=1.0)
_STEP = Setup(height_m=0.33)
_SKYTREE = Setup(height_m=450.0)


def _by_hand_ppm() -> float:
    """What gets through on each flank, ``1 − D/(1 + (2δ/W)²)``, the shift added to one side and taken from the other."""
    shift = 9.80665 * 22.5 / 299_792_458**2
    shake = 1e-4 / 299_792_458
    towards = 1 - 0.3 / (1 + (2 * (shake + shift) / 1.13e-12) ** 2)
    away = 1 - 0.3 / (1 + (2 * (shake - shift) / 1.13e-12) ** 2)
    return 1e6 * (towards - away) / (towards + away)


CASES: tuple[Case, ...] = (
    Case(
        key="tower",
        unit="",
        expected=lambda: 2.5e-15,
        measured=lambda: engine.figures(_PAGE).shift,
        # The source rounds to two digits.
        tolerance=0.02,
        sources=(_TOWER,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="both",
        unit="",
        expected=lambda: 4.92e-15,
        measured=lambda: engine.figures(_NAVE).shift - engine.figures(replace(_NAVE, light="climbs")).shift,
        # HyperPhysics takes 9.8 m/s² and 3·10⁸ m/s.
        tolerance=5e-3,
        sources=(_BOTH,),
        setting=dict(asdict(_NAVE)),
    ),
    Case(
        key="metre",
        unit="µm/s",
        expected=lambda: 0.033,
        measured=lambda: engine.figures(_ONE).undo_um_s,
        # The source rounds to two digits.
        tolerance=0.01,
        sources=(_METRE,),
        setting=dict(asdict(_ONE)),
    ),
    Case(
        key="step",
        unit="ns",
        expected=lambda: 90.0,
        measured=lambda: 79 * engine.figures(_STEP).ahead_ns_a,
        # "Approximately 90 billionths".
        tolerance=0.01,
        sources=(_NIST,),
        setting=dict(asdict(_STEP)),
    ),
    Case(
        key="skytree",
        unit="Hz",
        expected=lambda: 21.18,
        measured=lambda: 429e12 * engine.figures(_SKYTREE).shift,
        # A measurement; the source gives the height as "approximately 450 m".
        tolerance=0.01,
        sources=(_TOKYO,),
        setting=dict(asdict(_SKYTREE)),
    ),
    Case(
        key="flanks",
        unit="",
        expected=_by_hand_ppm,
        measured=lambda: engine.figures(_PAGE).more_ppm,
        tolerance=1e-6,
        sources=(_LINE,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)

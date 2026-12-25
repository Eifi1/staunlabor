"""Junk that makes junk, checked: the number of satellites from which the fragments run away, against Kessler and
Anz-Meador's equation 7 worked by hand, and the ceiling under it, against their equation 6; their own run for 900 to
1000 km, in which the fragments of 1999 double "in about 100 years"; their "best case" without rocket stages, which
settles at "about twice the current environment"; the chance of a collision within ten years, from their collision rate
and Poisson's law (derived); and the air 525 km up, against the U.S. Standard Atmosphere's own row for it.

Two cases compare with words, not with digits, and are held loosely. The authors' run counts collisions singly, takes
the air of NASA SP-8021 at 980 K and says "about": the page's box doubles in 72 years, and settles at 318 fragments,
1.6 times the 200 of the start.

There is no route: the page draws the browser port (``simulate/spacejunk.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' own figures, or their formulas worked by hand, never the
engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import debris_cascade as engine

_CITE = (
    "D. J. Kessler, P. D. Anz-Meador, “Critical number of spacecraft in low Earth orbit: using satellite fragmentation "
    "data to evaluate the stability of the orbital debris environment”, Third European Conference on Space Debris, "
    "ESA SP-473 (2001)"
)
_URL = "https://conference.sdo.esoc.esa.int/proceedings/sdc3/paper/97/SDC3-paper97.pdf"

_THRESHOLD = Source(
    cite=f"{_CITE}, §3.2, equation 7",
    url=_URL,
    quote="the critical number of intact objects above h1 producing a runaway environment is given by "
    "RNi = 4π a³ Vo ρa CD / (N0 W (m/A)a V σf)",
)
_VALUES = Source(
    cite=f"{_CITE}, §4",
    url=_URL,
    quote="the following values represent the most realistic values based on hypervelocity impact data and the current "
    "catalogue of objects in orbit for the regions of space below 1020 km: N0 = 90, (m/A)a = 125 kg/m2, σf = 14 m2, "
    "σi = 53 m2, W=1.1, CD =2.2, and k=2.",
)
_CEILING = Source(
    cite=f"{_CITE}, §3.2, equation 6",
    url=_URL,
    quote="Combining Eqs. 1 and 2 gives the equilibrium spatial density of fragments as "
    "SB = Si² σi V ∆U ∫ S1dt / (1-Si σf V∆U ∫ S1dt )",
)
_RUN = Source(
    cite=f"{_CITE}, §5 and Fig. 8",
    url=_URL,
    quote="The number of fragments in Fig. 8 only doubles in about 100 years; however they are shown to continue to "
    "increase with time, without limits, as expected for a runaway environment. … Intact population =400 initial "
    "fragments =200",
)
_BEST = Source(
    cite=f"{_CITE}, §5 and Fig. 9",
    url=_URL,
    quote="This “best case’ environment is shown to reach an equilibrium of about twice the current environment after "
    "a few thousand years. … payload population =250 initial fragments =200",
)
_PAYLOADS = Source(
    cite=f"{_CITE}, §4.1",
    url=_URL,
    quote="If they were ignored, since upper stages are larger than payloads, average collision cross-sections would "
    "be reduced to σf = 4.9 m2, σi = 18.6 m2 for the region below 1020 km.",
)
_RATE = Source(
    cite=f"{_CITE}, §3.1, equation 2",
    url=_URL,
    quote="dB/dt = Si² σi V ∆U + Si Sf σf V ∆U (2) where it is assumed that when two intact objects collide, two "
    "breakups occur. … V is the average relative velocity that transforms spatial density into flux and has a value of "
    "about 7.5 km/sec.",
)
_POISSON = Source(
    cite="D. J. Kessler, N. L. Johnson, J.-C. Liou, M. Matney, “The Kessler Syndrome: Implications to Future Space "
    "Operations”, AAS 10-016 (2010), p. 7",
    url="https://aquarid.physics.uwo.ca/kessler/Kessler%20Syndrome-AAS%20Paper.pdf",
    quote="Or to be more exact using Poisson statistics, if the past linear growth continues, then there is a 63% "
    "probability that by the year 2012, one or more additional collisions will have occurred between catalogued "
    "objects.",
)
_AIR = Source(
    cite="U.S. Standard Atmosphere, 1976 (NOAA, NASA, USAF; NASA-TM-X-74335), Table I, Geometric Altitude, p. 72",
    url="https://ntrs.nasa.gov/citations/19770009539",
    quote="Z (m) 525000 … T (K) 999.50 … ρ (kg/m³) 3.509- 13",
)


def _shell(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {"altitude_km": 900.0, "satellites": 200.0, "fragments": 200.0, "fleet": "all_1999"}
    out.update(values)
    return out


def _figures(**values: float | str) -> engine.ShellFigures:
    s = _shell(**values)
    fleet: engine.Fleet = "payloads_1999" if s["fleet"] == "payloads_1999" else "all_1999"
    return engine.figures(engine.Shell(float(s["altitude_km"]), int(s["satellites"]), float(s["fragments"]), fleet))


#: 900 km up, by hand: a = 7271 km, Vo = √(μ/a) = 7404 m/s, ρ = 5.759e-15 kg/m³ (the atmosphere's Table I, p. 73).
_A = 7.271e6
_VO = math.sqrt(3.986004e14 / _A)


def _threshold() -> float:
    """Equation 7 at 900 km with the values of 1999: 349."""
    return 4 * math.pi * _A**3 * _VO * 5.759e-15 * 2.2 / (90 * 1.1 * 125 * 7500 * 14)


def _ceiling() -> float:
    """Equation 6 for 200 satellites: with x = 200/349, Si·σf·V·ΔU·∫S₁dt, it is 200·(σi/σf)·x/(1 − x)."""
    x = 200 / _threshold()
    return 200 * 53 / 14 * x / (1 - x)


def _chance() -> float:
    """Equation 2 with 400 satellites and 200 fragments, in collisions: half the breakups among the intact, and those
    by a fragment; over a band 100 km thick; then one less the chance of none in ten years, in percent."""
    volume = 4 * math.pi * _A**2 * 1e5
    each_second = 7500 / volume * (53 * 400**2 / 2 + 14 * 400 * 200)
    return 100 * (1 - math.exp(-each_second * 10 * 365.25 * 86400))


CASES: tuple[Case, ...] = (
    Case(
        key="runaway",
        unit="",
        expected=_threshold,
        measured=lambda: _figures(satellites=400.0).critical,
        tolerance=1e-6,
        sources=(_THRESHOLD, _VALUES),
        setting=_shell(satellites=400.0),
    ),
    Case(
        key="ceiling",
        unit="",
        expected=_ceiling,
        measured=lambda: _figures().ceiling or math.inf,
        tolerance=1e-6,
        sources=(_CEILING, _VALUES),
        setting=_shell(),
    ),
    Case(
        key="doubling",
        unit="a",
        expected=lambda: 100.0,
        measured=lambda: _figures(satellites=400.0).double_years or math.inf,
        # "About 100 years", in a run that counts collisions singly; the page's mean box takes 72.
        tolerance=0.35,
        sources=(_RUN,),
        setting=_shell(satellites=400.0),
    ),
    Case(
        key="best_case",
        unit="",
        # "About twice" the 200 fragments of the start.
        expected=lambda: 400.0,
        measured=lambda: _figures(satellites=250.0, fleet="payloads_1999").ceiling or math.inf,
        # A word, not a digit, and another table of the air: the page's box settles at 318.
        tolerance=0.25,
        sources=(_BEST, _PAYLOADS),
        setting=_shell(satellites=250.0, fleet="payloads_1999"),
    ),
    Case(
        key="ten_years",
        unit="%",
        expected=_chance,
        measured=lambda: 100 * _figures(satellites=400.0).chance,
        tolerance=1e-6,
        sources=(_RATE, _POISSON),
        derived=True,
        setting=_shell(satellites=400.0),
    ),
    Case(
        key="air",
        unit="mg/km³",
        expected=lambda: 350.9,
        measured=lambda: _figures(altitude_km=525.0).air_mg_km3,
        # The page keeps every 50 km of the table and interpolates between.
        tolerance=1e-2,
        sources=(_AIR,),
        setting=_shell(altitude_km=525.0),
    ),
)

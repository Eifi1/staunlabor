"""The pattern behind the crystal, checked: three dots of rock salt against the powder table
of the National Bureau of Standards, whose rays were copper's; the width of a dot
made by twenty rows against Scherrer's equation for a stack of planes; the first
and the second ring of graphite's honeycomb against the sum over the two atoms of its
cell; and two neighbouring rings of the ordered pattern without repetition against the
golden ratio.

The row was written from memory. Its angles hold (31.7° and 45.4°). RRUFF's page of halite is
behind a check for robots and was left alone; the table of 1953, a public report, is
older and says how it was made. The Braggs' papers of 1913 are behind a wall too; what the page
says of them is from the younger Bragg's Nobel lecture.

The expected values are worked by hand from the sources' numbers, never by the
engine; what is measured is the top of a dot in the engine's sum over the grain's atoms
(:func:`climb`), which the page's port is held to, not the engine's own formula for its angle.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import crystal_diffraction as engine

_CITE_NBS = (
    "H. E. Swanson, R. K. Fuyat, “Standard X-ray Diffraction Powder Patterns”, National Bureau of Standards "
    "Circular 539, vol. II (1953), p. 41–43, sodium chloride"
)
_URL_NBS = "https://nvlpubs.nist.gov/nistpubs/Legacy/circ/nbscircular539v2.pdf"
_URL_SCHERRER = "https://en.wikipedia.org/wiki/Scherrer_equation"


def _table(line: str) -> Source:
    return Source(
        cite=f"{_CITE_NBS}, last column",
        url=_URL_NBS,
        quote=f"Swanson and Fuyat, Cu, 1.5405 A, 26°C … hkl {line}",
    )


_BRAGG = Source(
    cite="W. L. Bragg, “The diffraction of X-rays by crystals”, Nobel lecture (1922), p. 372",
    url="https://www.nobelprize.org/uploads/2018/06/wl-bragg-lecture.pdf",
    quote="In this expression, n is an integer, λ is the wavelength of the X-rays, d the spacing of the planes, and ϑ "
    "the glancing angle at which the X-rays are reflected.",
)
_LAW = Source(
    cite="Wikipedia, “Bragg's law”, §Bragg condition",
    url="https://en.wikipedia.org/wiki/Bragg%27s_law",
    quote="The glancing angle θ …, the wavelength λ, and the “grating constant” d of the crystal are connected by the "
    "relation: nλ = 2d sin θ",
)
_STACK = Source(
    cite="Wikipedia, “Scherrer equation”, §Determination of the profile near the peak",
    url=_URL_SCHERRER,
    quote="τ = Na = 5.56λ/(2πβ cos(θ)) = 0.88λ/(β cos(θ)) which is the Scherrer equation with K = 0.88. This only "
    "applies to a perfect 1D set of planes.",
)
_FACTOR = Source(
    cite="Wikipedia, “Structure factor”, §Definition of F_hkl",
    url="https://en.wikipedia.org/wiki/Structure_factor",
    quote="F_hkℓ is the vector sum of waves from all atoms within the unit cell. An atom at any lattice point has the "
    "reference phase angle zero for all hkℓ since then (hx_j + ky_j + ℓz_j) is always an integer.",
)
_GRAPHITE = Source(
    cite="Wikipedia, “Graphite”, §Structure",
    url="https://en.wikipedia.org/wiki/Graphite",
    quote="In each layer, each carbon atom is bonded to three other atoms forming a continuous layer of sp² bonded "
    "carbon hexagons, like a honeycomb lattice with a bond length of 0.142 nm",
)
_GOLDEN = Source(
    cite="The Nobel Prize in Chemistry 2011, press release",
    url="https://www.nobelprize.org/prizes/chemistry/2011/press-release/",
    quote="In quasicrystals, for instance, the ratio of various distances between atoms is related to the golden mean.",
)
_PENROSE = Source(
    cite="Wikipedia, “Penrose tiling”",
    url="https://en.wikipedia.org/wiki/Penrose_tiling",
    quote="Penrose tilings are self-similar … Several properties and common features of the Penrose tilings involve the "
    "golden ratio φ = (1 + √5)/2 (approximately 1.618).",
)


def _angle(rows_a: float) -> float:
    """By hand: ``2θ`` from the table's own distance of the planes and its own wave, both in Å."""
    return math.degrees(2 * math.asin(1.5405 / (2 * rows_a)))


def _dot(setup: engine.Setup, rows_pm: float, way_deg: float) -> engine.Spot:
    """The top of the dot that the sum over the grain's atoms has near a place on the film."""
    way = math.radians(way_deg)
    place = math.cos(way) / rows_pm, math.sin(way) / rows_pm
    return engine.climb(engine.atoms(setup), setup.wavelength_pm, *place)


def _salt(rows_pm: float, way_deg: float) -> float:
    # Started 2 pm beside the table's rounded distance, so that the climb has to find the top.
    return _dot(engine.Setup(), rows_pm + 2, way_deg).deflection_deg


def _stack_width() -> float:
    """The width at half height of the dot made by twenty rows of salt, as an angle in degrees."""
    rows = engine.rows("salt")[0]
    wave = engine.COPPER_PM

    def leaves(phase: float) -> float:
        turned = engine.deflection_deg(rows / phase, wave)
        assert turned is not None
        return turned

    def half(low: float, high: float) -> float:
        """Between a phase below half the height and one above it, the one at half."""
        for _ in range(60):
            middle = (low + high) / 2
            low, high = (low, middle) if engine.stack(20, middle) > 0.5 else (middle, high)
        return low

    return leaves(half(1.049, 1.0)) - leaves(half(0.951, 1.0))


def _setting(arrangement: str = "salt") -> dict[str, float | str]:
    return {"arrangement": arrangement, "wavelength_pm": engine.COPPER_PM, "width_nm": 4.0}


def _brightness(ring: int, way_deg: float) -> float:
    return _dot(engine.Setup("graphite"), engine.rows("graphite")[ring], way_deg).brightness


def _quasi(ring: int, way_deg: float) -> float:
    return _dot(engine.Setup("quasi"), engine.rows("quasi")[ring], way_deg).rows_pm


#: The table gives four digits: half of the last, and the wave's 1.5405 for 1.54059 Å, make under a thousandth.
_TABLE = 0.001

CASES: tuple[Case, ...] = (
    Case(
        key="first",
        unit="°",
        expected=lambda: _angle(2.821),
        measured=lambda: _salt(282.1, 0),
        tolerance=_TABLE,
        sources=(_BRAGG, _LAW, _table("200: d = 2.821, I = 100")),
        setting=_setting(),
    ),
    Case(
        key="second",
        unit="°",
        expected=lambda: _angle(1.994),
        measured=lambda: _salt(199.4, 45),
        tolerance=_TABLE,
        sources=(_LAW, _table("220: d = 1.994, I = 55")),
        setting=_setting(),
    ),
    Case(
        key="fourth",
        unit="°",
        expected=lambda: _angle(1.261),
        measured=lambda: _salt(126.1, math.degrees(math.atan2(1, 2))),
        tolerance=_TABLE,
        sources=(_LAW, _table("420: d = 1.261, I = 11")),
        setting=_setting(),
    ),
    Case(
        key="width",
        unit="°",
        expected=lambda: math.degrees(0.88 * 1.5405 / (20 * 2.821 * math.sqrt(1 - (1.5405 / 5.642) ** 2))),
        measured=_stack_width,
        # K = 0.88 has two digits.
        tolerance=0.01,
        sources=(_STACK, _table("200: d = 2.821, I = 100")),
        setting=_setting(),
    ),
    Case(
        key="honey",
        unit="",
        # The second atom of the cell is a third of the way along both sides: |1 + exp(2πi/3)|² = 1 of 4.
        expected=lambda: (1 + 2 * math.cos(2 * math.pi / 3) + 1) / (1 + 2 * math.cos(2 * math.pi) + 1),
        measured=lambda: _brightness(0, 30) / _brightness(1, 0),
        tolerance=0.001,
        sources=(_FACTOR, _GRAPHITE),
        setting=_setting("graphite"),
        derived=True,
    ),
    Case(
        key="golden",
        unit="",
        expected=lambda: ((1 + math.sqrt(5)) / 2) ** 2,
        measured=lambda: _quasi(0, 18) / _quasi(2, 18),
        # A grain 4 nm wide has dots wide enough for a neighbour to pull at their tops.
        tolerance=0.01,
        sources=(_GOLDEN, _PENROSE),
        setting=_setting("quasi"),
        derived=True,
    ),
)

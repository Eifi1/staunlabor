"""The zinc that gives itself up, checked: a microampere of iron as a depth in a year;
bare iron under the page's drop, from the oxygen that gets through (derived); the iron
beside zinc in sea water, where one balance over the whole drop can be worked by hand
(derived); the scratch in tin, ten times bare iron's loss by the areas alone (derived); the
widest scratch zinc protects under a drop of rain, against the width studies found in town
air; and how long a zinc coat lasts in the open, from the measured loss.

The galvanizers' width is a finding of exposure tests, the page's follows from a drop
chosen a millimetre deep and grows with that depth: the case shows the order of size, no
more. The fits for zinc and steel were read in the Nippon Steel report itself, in full.

There is no time loop: the page draws the browser port (``simulate/rust.ts``), held to
this engine by ``engine-cases.json``. The expected values are worked here from the
sources' numbers, never by the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import corrosion_cell as engine

_OKADA_CITE = (
    "N. Okada, K. Nishihara, M. Matsumoto, “Numerical Analysis Study for Corrosion Near Cut Edge of Galvanized "
    "Sheet”, Nippon Steel & Sumitomo Metal Technical Report 120 (2018) 60"
)
_OKADA_URL = "https://www.nipponsteel.com/en/tech/report/nssmc/pdf/120-09.pdf"

_KFUPM = Source(
    cite="King Fahd University of Petroleum & Minerals, Corrosion Engineering, §3.3 “Corrosion Penetration Rate”",
    url="https://faculty.kfupm.edu.sa/ME/hussaini/Corrosion%20Engineering/03.03.01.htm",
    quote="0.129 (55.8 x 1)/(2 x 7.86) = 0.457 mpy … Thus, for iron 1 μA/cm2 of current is equivalent to a corrosion "
    "rate of 0.46 mpy for iron.",
)
_OXYGEN = Source(
    cite=f"{_OKADA_CITE}, pp. 61–62, with Table 1",
    url=_OKADA_URL,
    quote="the cathodic current density is determined by the flux of oxygen that reaches a unit surface area of the "
    "metal in a unit time … Jc = 4FNO2 … CO (T, c) = 8.18 × 10−2 exp (−1.92 × 10−2 T) . 10−ks . c",
)
_FICK = Source(
    cite="University of Cambridge, DoITPoMS, “Kinetics of Aqueous Corrosion”, §Diffusion Limited Corrosion",
    url="https://www.doitpoms.ac.uk/tlplib/aqueous_corrosion/oxygen.php",
    quote="Since each oxygen molecule consumes 4 electrons, according to the reaction above, this maximum rate of "
    "diffusion corresponds to a maximum current density that the oxygen reduction reaction can sustain and, hence, a "
    "maximum corrosion rate for the anode",
)
_TAFEL = Source(
    cite=f"{_OKADA_CITE}, p. 61",
    url=_OKADA_URL,
    quote="Tafel constant α is determined as: αzinc = 1.2, αsteel = 0.38, Ja0, zinc = 0.25 (A/m2) and Ja0, steel = "
    "0.18 (A/m2). These are the values obtained by fitting the calculation result of the polarization model to the "
    "measurement result of the polarization in the NaCl 5%wt solution.",
)
_ALONE = Source(
    cite="“Galvanic or two-metal corrosion”, a notice at asti.com.au, taken from Sandvik Materials Technology, Table 1",
    url="https://www.asti.com.au/uploads/Galvanic%20or%20two%20metal%20corrosion.pdf",
    quote="Approximate EMF-values in sea water Material Free corrosion potential / volts SCE* … Zinc -1.0 … Mild "
    "steel, cast iron -0.65 … The larger the cathode area is compared to the anode area the faster the corrosion will "
    "be.",
)
_TIN = Source(
    cite="University of Cambridge, DoITPoMS, “Kinetics of Aqueous Corrosion”, §Corrosion Control",
    url="https://www.doitpoms.ac.uk/tlplib/aqueous_corrosion/control.php",
    quote="Tin is the usual barrier, as it does not react in most aqueous solutions. It is used in food cans and has "
    "the useful property that if the barrier fails, then the steel in the can corrodes. If zinc were used instead it "
    "would begin to act as a sacrificial anode should the barrier fail.",
)
_WIDTH = Source(
    cite="American Galvanizers Association, “Cathodic Protection on Bare Spots of Galvanized Steel”",
    url="https://galvanizeit.org/knowledgebase/article/cathodic-protection-on-bare-spots-of-galvanized-steel",
    quote="various studies have found in atmospheric exposure in urban environments, bare areas up to 2 millimeters in "
    "width will be completely cathodically protected. Larger bare areas can receive partial cathodic protection. "
    "Another study found the width of full cathodic protection to be up to 5 millimeters in industrial-marine climates.",
)
_RAIN = Source(
    cite="Repubblica e Cantone Ticino, “Acidifying Deposition in Southern Switzerland 1983–2022”, Table A2",
    url="https://m4.ti.ch/fileadmin/DT/temi/aria/monitoraggio/Acidifying_Deposition_in_Southern_Switzerland_1983-2022.pdf",
    quote="Mean annual rainwater concentrations at the Swiss wet deposition sampling sites from 2018 to 2022. … "
    "Cond 20°C µS cm-1 … Acquarossa 2018 … 8",
)
_EMPA = Source(
    cite="Staatssekretariat für Bildung, Forschung und Innovation, news of the Empa on the network «ICP Materials»",
    url="https://www.sbfi.admin.ch/de/newnsb/1nkMCTT0K267tbw2qOFg9",
    quote="Zink, das weniger stark korrodiert, büsste vor 40 Jahren an Industriestandorten noch rund 15 Gramm pro "
    "Quadratmeter ein; heute sind es bei allen Standorten nur noch um die 7 Gramm.",
)
_COAT = Source(
    cite="Galvanizers Association (UK and Ireland), “Know your Microns”",
    url="https://galvanizing.org.uk/?p=20057",
    quote="to be standards compliant, for example 7mm steel requires an average coating thickness of ‘85 microns’. … "
    "a galvanized coating of just 85 microns can provide 60–100 years of corrosion protection in many UK and Ireland "
    "atmospheric conditions.",
)
_DENSITY = Source(
    cite="Wikipedia, “Zinc”",
    url="https://en.wikipedia.org/wiki/Zinc",
    quote="Density (at 20° C) 7.140 g/cm3",
)

#: The sources' numbers, written out again by hand.
_F = 96_485.33212
_OXYGEN_MOL_M3 = 1000 * 8.18e-2 * math.exp(-1.92e-2 * 298.15)
#: 4·F·D·c/d for a drop a millimetre deep, A/m².
_LIMIT = 4 * _F * 1.9e-9 * _OXYGEN_MOL_M3 / 0.001
_VOLT = 2 * _F / (8.314462618 * 298.15)


def _beside_zinc() -> float:
    """Iron's share beside zinc if the whole drop had one potential: 18 mm of zinc give
    for 20 mm of oxygen, and iron gives at that potential what Tafel's equation says."""
    potential = -1.0 + math.log(_LIMIT * 20 / 18 / 0.25) / (1.2 * _VOLT)
    return 0.18 * math.exp(0.38 * _VOLT * (potential + 0.65)) / _LIMIT


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {"coat": "zinc", "water": "tap", "scratch_mm": 2.0, "days": 0.0}
    out.update(values)
    return out


def _at(coat: str, water: str, scratch_mm: float) -> engine.RustFigures:
    return engine.figures(engine.Sheet(coat, water, scratch_mm), engine.solve(coat, water, scratch_mm))


CASES: tuple[Case, ...] = (
    Case(
        key="faraday",
        unit="µm",
        # 0.457 mil a year · 25.4 µm = 11.61 µm; the page has 11.60 with a density of 7.874.
        expected=lambda: 0.457 * 25.4,
        measured=lambda: 1e6 * engine.depth_m("iron", 0.01, engine.YEAR_S),
        tolerance=0.003,
        sources=(_KFUPM,),
        setting=_setting(coat="none"),
    ),
    Case(
        key="bare",
        unit="mm",
        # 0.1958 A/m² for a year: 0.2272 mm.
        expected=lambda: 1000 * _LIMIT * 365.25 * 86_400 * 0.055845 / (2 * _F * 7874),
        measured=lambda: _at("none", "sea", 2.0).iron_mm_year,
        tolerance=1e-8,
        sources=(_OXYGEN, _FICK),
        derived=True,
        setting=_setting(coat="none", water="sea"),
    ),
    Case(
        key="beside_zinc",
        unit="",
        # One potential for the whole drop: 0.0000281 of bare iron's loss.
        expected=_beside_zinc,
        measured=lambda: _at("zinc", "sea", 2.0).middle_share,
        # Sea water is no perfect conductor: the scratch's middle lies a millivolt higher.
        tolerance=0.03,
        sources=(_TAFEL, _ALONE),
        derived=True,
        setting=_setting(water="sea"),
    ),
    Case(
        key="tin",
        unit="",
        # The oxygen of 20 mm of drop, the electrons of 2 mm of iron: ten times.
        expected=lambda: 20 / 2,
        measured=lambda: _at("tin", "sea", 2.0).times,
        tolerance=0.005,
        sources=(_TIN, _ALONE),
        derived=True,
        setting=_setting(coat="tin", water="sea"),
    ),
    Case(
        key="width",
        unit="mm",
        # Found: full protection up to 2 mm in town air. The page's drop of rain: 2.36 mm.
        expected=lambda: 2.0,
        measured=lambda: engine.widest_mm("rain") or 0.0,
        tolerance=0.25,
        sources=(_WIDTH, _RAIN),
        setting=_setting(water="rain"),
    ),
    Case(
        key="air",
        unit="",
        # 85 µm · 7.14 g/cm³ = 606.9 g/m²; at 7 g/m² a year 86.7 years.
        expected=lambda: 85 * 7.14 / 7,
        measured=engine.air_years,
        tolerance=1e-9,
        sources=(_EMPA, _COAT, _DENSITY),
        setting=_setting(),
    ),
)

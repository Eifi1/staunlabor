"""Feeling a current, checked: Thompson's 70 together at the fingertip against
the review's own average; women's thresholds against men's, against Dalziel's
"approximately two-thirds"; the voltage at which the first may feel it with dry
fingertips and every one does with wet ones (derived: Ohm's law over Lee's
contact resistances, Fish and Geddes's inside and Thompson's thresholds);
Biegelmeier's two dry fingertips at 25 V, as German Wikipedia gives them; and
the voltage from which wet fingertips may pass the standard's "not or nearly
not perceived" 0.5 mA (derived: EMF-Portal's line through Lee's least wet
contacts).

The task's references were written from memory. Dalziel's own papers were not
read (his *IEEE Spectrum* article of 1972 is behind a paywall): his and
Mansfield's, Thompson's and Carter and Coulter's figures are read from H. S.
Turner's review for NASA (1972), its tables checked against the scan's page
images, and Dalziel's 60 Hz table from Hubbell's reproduction. IEC TS 60479-1
was read only where it is free: its preview (definitions, the 15 to 100 Hz,
women lower than men) and EMF-Portal's account of its zones. Its tables of the
body's impedance were not; Biegelmeier's fingertips stand in, from German
Wikipedia. Freiberger (1934) was not read.

There is no time loop: the page draws the browser port (``simulate/feel.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows, and the functions its
text and its chart's line quote. The expected values are the sources' numbers worked by hand,
never the engine's functions.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import feel_current as engine

_TURNER_URL = "https://ntrs.nasa.gov/api/citations/19730001338/downloads/19730001338.pdf"
_TURNER = (
    "H. S. Turner, “Human responses to electricity: a literature review”, NASA-CR-128422 (Ohio State University, 1972)"
)
_KUPHALDT_URL = "https://www.allaboutcircuits.com/textbook/direct-current/chpt-3/ohms-law-again/"
_KUPHALDT = "T. R. Kuphaldt, Lessons in Electric Circuits, vol. I, ch. 3, “Ohm’s Law (again!)”"

_THOMPSON = Source(
    cite=f"{_TURNER}, p. 12, Table 5 (from Thompson)",
    url=_TURNER_URL,
    quote="Thompson investigated the perception thresholds for 60 Hz AC of 70 adult subjects. Each subject's left "
    "hand was immersed in a weak saline solution. The subject's right hand made contact with the appropriate end of "
    "the circuit in four different methods: (1) tapping a metallic surface with the tip of the forefinger, … "
    "Table 5: Threshold Values (mA) for perception of 60 Hz AC … Type of Contact, 28 Women (Avg., Max., Min.), "
    "42 Men (Avg., Max., Min.), Avg. for All … Tap 0.27 0.40 0.20 0.40 0.80 0.20 0.35",
)
_TWO_THIRDS = Source(
    cite=f"{_TURNER}, p. 2 (from Dalziel, “The threshold of perception currents”, 1954)",
    url=_TURNER_URL,
    quote="In later discussing this same problem, Dalziel made several additional obersvations. Except at point "
    "contracts, the current required to produce a sensation increases with the area in contact with normal skin; "
    "however, this area effect is fairly small. … Thirdly, the threshold for women is approximately two-thirds that "
    "for men.",
)
_HUBBELL = Source(
    cite="Hubbell Power Systems, “Effects of Current on the Human Body”, section 2, Table 2-1 (after Dalziel)",
    url="https://hubbellcdn.com/literature/07-0801-02.pdf",
    quote="Effect Men Women … Slight Tingling (Perception Threshold) 1.1 0.7 … All values are milliampere RMS at "
    "60 Hz. Reaction to Various Currents By the “Average” Body",
)
_IEC_WOMEN = Source(
    cite="IEC TS 60479-1:2005, Introduction, p. 10 (the free preview)",
    url="https://cdn.standards.iteh.ai/samples/34455/5ab66e069472416283ef22e1a02a4e5f/SIST-TS-IEC-TS-60479-1-2006.pdf",
    quote="Some measurements indicate that the thresholds of perception and let-go for women are lower than for men. "
    "This may also be the case for children.",
)
_LEE = Source(
    cite=f"{_KUPHALDT}, after Ralph H. Lee",
    url=_KUPHALDT_URL,
    quote="Research has provided an approximate set of figures for electrical resistance of human contact points "
    "under different conditions … Wire touched by finger: 40,000 Ω to 1,000,000 Ω dry, 4,000 Ω to 15,000 Ω wet.",
)
_INSIDE = Source(
    cite="R. M. Fish, L. A. Geddes, “Conduction of electrical current to and through the human body: a review”, "
    "Eplasty 9:e44 (2009), “Skin resistance protects the body from electricity”",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC2763825/",
    quote="The “total body resistance” of the person is composed of the very low (approximately 300 Ω) internal body "
    "resistance plus the 2 skin contact resistances. The skin contact resistance will usually be between 1000 and "
    "100,000 Ω, depending on contact area, moisture, condition of the skin, and other factors.",
)
_OHM = Source(
    cite=_KUPHALDT,
    url=_KUPHALDT_URL,
    quote="With water sprinkled on my fingers to simulate sweat, I was able to measure a hand-to-hand resistance of "
    "only 17,000 ohms (17 kΩ). … Recalculating the voltage required to cause a current of 20 milliamps, we obtain "
    "this figure: E = IR E = (20 mA)(17 kΩ) E = 340 volts",
)
_BIEGELMEIER = Source(
    cite="Wikipedia (de), “Körperwiderstand”, §Zahlenwerte (after Biegelmeier, Kieback, Kiefer, Krefter, "
    "Schutz in elektrischen Anlagen, vol. 1, 2003)",
    url="https://de.wikipedia.org/wiki/K%C3%B6rperwiderstand",
    quote="Spannung in V | Betrag der Körperimpedanz in kΩ … 25 || 67,3 … Die rechte Tabelle zeigt die "
    "Gesamtkörperimpedanz für den Stromweg von einer Fingerspitze des linken zu einer Fingerspitze des rechten Arms "
    "bei einem Anpressdruck von 22 N, einer Kontaktfläche von ca. 250 mm², trockener Haut, Durchströmungsdauer 20 ms "
    "mit einer Wechselspannung mit 50 Hz und Einschaltzeitpunkt im Spannungsnulldurchgang.",
)
_EMF = Source(
    cite="EMF-Portal (RWTH Aachen University), “Background information for limit values”, after IEC TS 60479-1 (2005)",
    url="https://emf-portal.org/en/cms/page/home/more/electrical-injuries/background-information-for-limit-values",
    quote="AC -1: perception possible, however usually no startle reaction (up to 0.5 mA, curve a) … The figure "
    "with the different hazard areas shows that currents up to 0.5 mA are not or nearly not perceived independent "
    "of the duration of current flow.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_INSIDE_OHM = 300.0
_DRY_LEAST = 40_000.0
_WET_LEAST = 4_000.0
_WET_MOST = 15_000.0
#: Thompson's tap: the most sensitive (women and men alike) and the least sensitive man, mA.
_TAP_LOWEST = 0.20
_TAP_HIGHEST = 0.80


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the knob at naught, dry fingertips,
    alternating current, and what the case changes."""
    out: dict[str, float | str] = {"volts": 0.0, "skin": "dry", "kind": "ac"}
    out.update(values)
    return out


def _dry_first() -> float:
    """0.20 mA through the inside and two of Lee's least dry contacts."""
    return _TAP_LOWEST / 1000 * (_INSIDE_OHM + 2 * _DRY_LEAST)


def _wet_all() -> float:
    """0.80 mA through the inside and two of Lee's most wet contacts."""
    return _TAP_HIGHEST / 1000 * (_INSIDE_OHM + 2 * _WET_MOST)


def _ac_groups(skin: str, volts: float) -> tuple[engine.GroupFigures, ...]:
    return engine.figures(engine.Touch(volts=volts, skin=skin, kind="ac")).groups


CASES: tuple[Case, ...] = (
    Case(
        key="pooled_tap",
        unit="mA",
        # Thompson's "Avg. for All" for a tap: 0.35 mA; the engine weighs 28 women at 0.27 and 42 men at 0.40.
        expected=lambda: 0.35,
        measured=lambda: engine.figures(engine.Touch()).pooled_ma,
        # The source gives hundredths: 0.35 stands for 0.345 to 0.355, 1.43 % either way.
        tolerance=0.015,
        sources=(_THOMPSON,),
        setting=_setting(),
    ),
    Case(
        key="two_thirds",
        unit="",
        # Dalziel's two-thirds; Thompson's fingertips: 0.27/0.40 = 0.675.
        expected=lambda: 2 / 3,
        measured=lambda: _ac_groups("dry", 0.0)[0].mean_ma / _ac_groups("dry", 0.0)[1].mean_ma,
        # "Approximately": Dalziel's own 60 Hz table has 0.7 against 1.1, 0.636, 4.5 % under two-thirds.
        tolerance=0.05,
        sources=(_TWO_THIRDS, _HUBBELL, _THOMPSON, _IEC_WOMEN),
        setting=_setting(),
    ),
    Case(
        key="dry_first",
        unit="V",
        # 0.20 mA · (300 Ω + 2 · 40 kΩ) = 16.06 V: below it no one of the 70 can feel it with dry fingertips.
        expected=_dry_first,
        measured=lambda: _ac_groups("dry", 16.1)[0].first_v,
        # The same product by another hand.
        tolerance=1e-12,
        sources=(_THOMPSON, _LEE, _INSIDE, _OHM),
        derived=True,
        setting=_setting(volts=16.1),
    ),
    Case(
        key="wet_all",
        unit="V",
        # 0.80 mA · (300 Ω + 2 · 15 kΩ) = 24.24 V: from there every one of the 70 feels it with wet fingertips.
        expected=_wet_all,
        measured=lambda: _ac_groups("wet", 24.3)[1].all_v,
        # The same product by another hand.
        tolerance=1e-12,
        sources=(_THOMPSON, _LEE, _INSIDE, _OHM),
        derived=True,
        setting=_setting(volts=24.3, skin="wet"),
    ),
    Case(
        key="fingertips_25",
        unit="mA",
        # 25 V across Biegelmeier's 67.3 kΩ: 0.3715 mA, more than Lee's least dry pair lets through at 25 V.
        expected=lambda: 25.0 / 67_300.0 * 1000,
        measured=lambda: 25.0 / engine.fingertips_ohm(25.0) * 1000,
        # The table's own value, by Ohm's law: only the last bits may differ.
        tolerance=1e-12,
        sources=(_BIEGELMEIER, _OHM),
        setting=_setting(volts=25.0),
    ),
    Case(
        key="iec_wet",
        unit="V",
        # 0.5 mA · (300 Ω + 2 · 4 kΩ) = 4.15 V: from there the wettest fingertips may pass the standard's line.
        expected=lambda: 0.5e-3 * (_INSIDE_OHM + 2 * _WET_LEAST),
        measured=lambda: engine.volts_to_feel(engine.IEC_LINES_MA[0], engine.resistance_ohm("wet")[0]),
        # The same product by another hand.
        tolerance=1e-12,
        sources=(_EMF, _LEE, _INSIDE, _OHM),
        derived=True,
        setting=_setting(volts=4.2, skin="wet"),
    ),
)

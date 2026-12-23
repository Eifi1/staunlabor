"""Where does the wax go, checked: the carbon dioxide of an hour's burning
against the general equation for alkanes; that carbon weighs 6 parts of 22 in it,
as Faraday told his audience; the balance with a catcher, heavier by the oxygen
(derived); the flame's heat against Hamins, Bundy and Dillon's 77 W; a stearin
candle's heat, reckoned from its oxygen, against its measured heat of combustion
(derived); and how long a tealight lasts under a beaker, against a school
experiment's stopwatch.

The task's references were written from memory. Faraday's lectures hold, and so
does Hamins et al. 2005, which has the wax's formula, its rate and its heat. "The
flame goes out at 16 to 17 % of oxygen" did not: Kempa (1967), as the Royal
Society of Chemistry reports him, has about 14, the University of Bayreuth 10 to
14, and the page lets the reader set it. Kempa himself was not read, and of Birk
and Lawson (1999) only the closing passage another page quotes; both articles
of the Journal of Chemical Education stand behind a paywall.

There is no time loop: the page draws the browser port (``simulate/candle.ts``),
held to this engine by ``engine-cases.json``. The expected values are the
sources' numbers worked by hand, never the engine's ``per_gram``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import candle_flame as engine

_CITE_NIST = "A. Hamins, M. Bundy & S. E. Dillon, Characterization of Candle Flames, J. Fire Prot. Eng. 15, 265 (2005)"
_URL_NIST = "https://ws680.nist.gov/publication/get_pdf.cfm?pub_id=101159"
_CITE_FARADAY = "M. Faraday, The Chemical History of a Candle (1861)"
_URL_FARADAY = "https://www.gutenberg.org/ebooks/14474"

_WAX = Source(
    cite=f"{_CITE_NIST}, §Paraffin Wax",
    url=_URL_NIST,
    quote="The molecular formula for paraffin is CnH2n+2, where the value of n ranges from 19 to 36 and the average "
    "value is 25",
)
_RATE = Source(
    cite=f"{_CITE_NIST}, §Candle Flames",
    url=_URL_NIST,
    quote="From measurements of the mean mass loss rate (0.105 g/min) and hc,eff (43.8 kJ/g), the steady-state heat "
    "release rate from the candle was calculated as 77 ± 9 W.",
)
_PER_OXYGEN = Source(
    cite=f"{_CITE_NIST}, §Heat of Combustion",
    url=_URL_NIST,
    quote="the heat of combustion per gram of oxygen (hc/ro) was taken as 12.7 ± 0.1 MJ/kg, consistent with other "
    "species with molecular formula CnH2n+2, or equivalently 43.8 ± 0.7 MJ/kg of fuel",
)
_NET = Source(
    cite=f"{_CITE_NIST}, §Heat of Combustion",
    url=_URL_NIST,
    quote="The average (n = 5) gross heat of combustion (hc,gross) was measured … as 46.5 kJ/g … The net heat of "
    "combustion (Hc) … was calculated using a hydrogen mass fraction of 0.1477 for paraffin, yielding Hc = 43.3 ± 0.3 "
    "kJ/g",
)
_BURNING = Source(
    cite="Wikipedia, “Alkane”, §Reactions with oxygen (combustion reaction)",
    url="https://en.wikipedia.org/wiki/Alkane",
    quote="The general equation for complete combustion is: CnH2n+2 + (3/2 n + 1/2) O2 → (n + 1) H2O + n CO2",
)
_WEIGHTS = Source(
    cite="IUPAC Commission on Isotopic Abundances and Atomic Weights, Abridged Standard Atomic Weights 2024",
    url="https://www.ciaaw.org/abridged-atomic-weights.htm",
    quote="1 H hydrogen 1.0080 ± 0.0002 … 6 C carbon 12.011 ± 0.002 … 8 O oxygen 15.999 ± 0.001",
)
_PARTS = Source(
    cite=f"{_CITE_FARADAY}, Lecture VI",
    url=_URL_FARADAY,
    quote="By putting together 6 parts of carbon by weight (whether it comes from the flame of a candle or from "
    "powdered charcoal) and 16 parts of oxygen by weight, we have 22 parts of carbonic acid",
)
_CATCHER = Source(
    cite="G. Lange, Feuer und Flamme: Experimente und Informationen rund um die Kerze (Universität Rostock 2008), "
    "Versuch 18",
    url="https://www.didaktik.chemie.uni-rostock.de/storages/uni-rostock/Alle_MNF/Chemie_Didaktik/Forschung/"
    "Sekundarstufe_I/6._Feuer_und_Flamme.pdf",
    quote="Ermittelt wird eine kontinuierliche Massenzunahme. Das heißt, dass die Verbrennungsprodukte eine größere "
    "Masse haben als die Kerze. … Der bei der Verbrennung aus der Luft aufgenommene Sauerstoff geht in die Masse der "
    "Reaktionsprodukte ein und verursacht somit die Massenzunahme auf der Waage.",
)
_STEARIC = Source(
    cite="Wikipedia, “Stearic acid”, infobox",
    url="https://en.wikipedia.org/wiki/Stearic_acid",
    quote="Chemical formula C18H36O2 … Enthalpy of combustion (ΔcH) −11342.4 kJ/mol",
)
_BEAKERS = Source(
    cite="W. Wagner, Experimente für den Chemieunterricht: Brennende Kerze im abgeschlossenen Luftraum (Universität "
    "Bayreuth 2006, after Häusler, Rampf & Reichelt 1991)",
    url="https://web.archive.org/web/20070927185418/http://www.uni-bayreuth.de/departments/ddchemie/experimente/"
    "04_kerze_abgeschlossen.htm",
    quote="3 Bechergläser 150, 250, 400ml Teelicht Stoppuhr … Zeiten ca. 6, 9, 13 Sekunden. … Kerze hinterlässt noch "
    "etwa 10-14% Sauerstoff, verbraucht also NIE den gesamten Sauerstoff!",
)
_TEALIGHT = Source(
    cite="Wikipedia (Deutsch), „Teelicht“, §Größe, Brenndauer, Heizleistung",
    url="https://de.wikipedia.org/wiki/Teelicht",
    quote="Handelsübliche Teelichte aus Paraffin haben – je nach Beschaffenheit des Dochtes oder der Flamme – eine "
    "Heizleistung von etwa 30 bis 40 Watt.",
)
_FOURTEEN = Source(
    cite="Royal Society of Chemistry, The candle in the bell-jar (on R. F. Kempa, Science teaching techniques 12, 1967)",
    url="https://edu.rsc.org/resources/the-candle-in-the-bell-jar/605.article",
    quote="the combustion of a candle cannot be supported by an atmosphere containing less than about 14 per cent "
    "oxygen by volume",
)

#: The sources' numbers, written out again by hand.
_C, _H, _O = 12.011, 1.008, 15.999
_PARAFFIN = 25 * _C + 52 * _H
_STEARIN = 18 * _C + 36 * _H + 2 * _O
_HOUR_G = 60 * 0.105
#: A tealight of 35 W, the middle of 30 to 40, at 43.8 kJ a gram: 2.88 g an hour.
_TEALIGHT_G_H = 2.88


def _setting(way: str, wax: str = "paraffin", **other: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the candle of 50 g, an hour alight but for what is said."""
    return {
        "wax": wax,
        "way": way,
        "rate_g_h": 6.3,
        "candle_g": 50.0,
        "glass_l": 3.0,
        "limit_pct": 14.0,
        "time_s": 3600.0,
        **other,
    }


def _shown(way: str, wax: str = "paraffin", **other: float) -> engine.CandleFigures:
    values = {"rate_g_h": 6.3, "time_s": 3600.0, **other}
    return engine.figures(engine.Candle(wax=wax, way=way, **values))


def _faraday() -> float:
    """The carbon dioxide for each gram of carbon in the wax burnt."""
    shown = _shown("caught")
    return shown.co2_g / (shown.burnt_g * engine.per_gram("paraffin").carbon)


def _stearin_w() -> float:
    """The measured heat less that of the water, which leaves as vapour: by Hamins'
    two values 3.2 kJ for the 0.1477 g of hydrogen in a gram of paraffin."""
    vapour_kj_per_h = (46.5 - 43.3) / 0.1477
    net_kj_g = 11342.4 / _STEARIN - 36 * _H / _STEARIN * vapour_kj_per_h
    return net_kj_g * 1000 * _HOUR_G / 3600


CASES: tuple[Case, ...] = (
    Case(
        key="co2",
        unit="g",
        # 6.3 g / 352.691 g/mol = 0.017863 mol of wax, 25 of CO₂ for each, 44.009 g/mol: 19.65 g.
        expected=lambda: _HOUR_G / _PARAFFIN * 25 * (_C + 2 * _O),
        measured=lambda: _shown("open").co2_g,
        tolerance=1e-9,
        sources=(_WAX, _BURNING, _WEIGHTS),
        setting=_setting("open"),
    ),
    Case(
        key="faraday",
        unit="",
        # 22/6 = 3.667; with today's weights 44.009/12.011 = 3.664.
        expected=lambda: 22 / 6,
        measured=_faraday,
        # His parts are whole numbers: 12.011 for 12 and 15.999 for 16, 0.07 %.
        tolerance=1e-3,
        sources=(_PARTS,),
        setting=_setting("caught"),
    ),
    Case(
        key="gain",
        unit="g",
        # 38 O₂ of 31.998 g/mol for each molecule of wax: 21.72 g.
        expected=lambda: _HOUR_G / _PARAFFIN * 38 * 2 * _O,
        measured=lambda: _shown("caught").shown_g,
        tolerance=1e-9,
        sources=(_CATCHER, _BURNING, _WEIGHTS),
        derived=True,
        setting=_setting("caught"),
    ),
    Case(
        key="heat",
        unit="W",
        expected=lambda: 77.0,
        measured=lambda: _shown("open").power_w,
        # The source's own ± 9 W.
        tolerance=9 / 77,
        sources=(_RATE, _PER_OXYGEN),
        setting=_setting("open"),
    ),
    Case(
        key="stearin",
        unit="W",
        # 39.87 − 0.1276·21.67 = 37.11 kJ/g, 64.94 W; from its oxygen 2.924·12.7 = 37.14 kJ/g.
        expected=_stearin_w,
        measured=lambda: _shown("open", "stearin").power_w,
        # The oxygen's 12.7 and the paraffin's 43.3 are given to ± 0.1 and ± 0.3.
        tolerance=0.01,
        sources=(_STEARIC, _NET, _PER_OXYGEN),
        derived=True,
        setting=_setting("open", "stearin"),
    ),
    Case(
        key="beaker",
        unit="s",
        # The stopwatch: "ca. 13" s under 400 mL.
        expected=lambda: 13.0,
        measured=lambda: _shown("closed", rate_g_h=_TEALIGHT_G_H, glass_l=0.4, time_s=13.0).end_s,
        # The tealight's 30 to 40 W alone are 14 %, a second on the stopwatch 8 %.
        tolerance=0.2,
        sources=(_BEAKERS, _TEALIGHT, _FOURTEEN),
        setting=_setting("closed", rate_g_h=_TEALIGHT_G_H, glass_l=0.4, time_s=13.0),
    ),
)

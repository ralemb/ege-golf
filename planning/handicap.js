// Vorbereitung, noch nicht in die produktive App eingebunden.
const HOME_COURSE = {
  "club": "Vestischer Golfclub Recklinghausen",
  "tee": "Gelb",
  "category": "Herren",
  "variants": [
    {
      "id": "re-18",
      "holes": 18,
      "label": "1–18",
      "par": 72,
      "cr": 71.7,
      "slope": 131
    },
    {
      "id": "re-9a",
      "holes": 9,
      "label": "1–9",
      "par": 35,
      "cr": 35.5,
      "slope": 130
    },
    {
      "id": "re-9b",
      "holes": 9,
      "label": "10–18",
      "par": 37,
      "cr": 36.1,
      "slope": 134
    }
  ],
  "status": "DGV formula selected; rating values from club tables; pending integration tests"
};
function calculateCourseHandicap(hcpi, course) {
  if (typeof hcpi !== 'number' || !Number.isFinite(hcpi) || hcpi > 54 || Math.abs(hcpi*10-Math.round(hcpi*10))>1e-8) throw new Error('Ungültiger HCPI');
  if (!course || ![9,18].includes(course.holes) || !Number.isFinite(course.cr) || !Number.isFinite(course.par) || !Number.isFinite(course.slope) || course.slope<55 || course.slope>155) throw new Error('Ungültige Platzdaten');
  const index = course.holes === 9 ? Math.round(hcpi*5)/10 : hcpi;
  return Math.round(index*course.slope/113 + course.cr-course.par + 1e-10);
}

// Entscheidung: DGV Regel 6.1a/b ist maßgeblich; Clubtabellen nur als Vergleich.
// 100% Course Handicap für EGE-Netto; keine SD-/HCPI-Fortschreibung.

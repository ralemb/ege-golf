const CONFIG = {

  // Feste Spieler (ein fünfter kann einfach ergänzt werden)
  PLAYERS: ['Marc', 'Ramon', 'Ralf', 'Claus'],

  // So viele beste Spieltage zählen für die Platzierungspunkte
  BEST_N: 8,

  // Platzierungspunkte je Anzahl Spieler (Index 0 = 1. Platz)
  PLACE_POINTS: {
    2: [6, 2],
    3: [6, 2, 0],
    4: [6, 4, 2, 0],
    5: [6, 5, 3, 2, 0]
  },

  // Punkte pro gewonnener Sonderwertung je Anzahl Spieler (bei 2 Spielern keine)
  SPECIAL_POINTS: { 2: 0, 3: 2, 4: 2, 5: 2 },
  SPECIAL_COUNT: 2,

  // false = Sonderwertungen gehören zu den Spieltagspunkten (können gestrichen werden)
  // true  = Sonderwertungen zählen immer, wie Bonus/Malus
  SPECIALS_ALWAYS_COUNT: false,

  // Bonus und Malus – zählen immer, auch an gestrichenen Spieltagen
  EXTRAS: [
    { key: 'birdie',   label: 'Birdies',            short: 'Birdie',  pts: 2 },
    { key: 'eagle',    label: 'Eagles',             short: 'Eagle',   pts: 6 },
    { key: 'ass',      label: 'Hole-in-One', short: 'Hole-in-One', pts: 20 },
    { key: 'lady',     label: 'Ladies',             short: 'Lady',    pts: -2 },
    { key: 'vierputt', label: 'Vierputts',          short: 'Vierputt',pts: -2 },
    { key: 'strafe',   label: 'Andere Strafen',     short: 'Strafe',  pts: -2 }
  ]
};


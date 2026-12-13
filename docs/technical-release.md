# Technischer Betrieb

## Veröffentlichung
GitHub main ist die Quelle für Frontend und Backend. Frontend-Releases laufen nach Syntax- und Funktionstests über GitHub Pages; die veröffentlichten JS/CSS-Dateien erhalten Inhalts-Hashes als Cache-Kennung. Backend-Releases verwenden die bestehende Apps-Script-Bereitstellung und prüfen vorher Google HEAD gegen die veröffentlichte Version. Keine Geheimnisse im Repository.

## Fehler und Rückfall
Bei fehlgeschlagener Backend-Gesundheitsprüfung wird versucht, die bisherige veröffentlichte Version wiederherzustellen. Google HEAD kann danach noch den fehlgeschlagenen Stand enthalten. Vor einer erneuten Bereitstellung HEAD und veröffentlichte Version vergleichen und nach Prüfung bewusst angleichen; nicht blind überschreiben. Ein Programm-Rollback setzt keine Daten zurück. Frontend-Rückfall: fehlerhafte Commits gezielt revertieren, Tests und Pages-Veröffentlichung prüfen. Keine echten Daten zur Rollback-Probe verändern.

## Daten
2026 ist Testbereich, 2027 erste offizielle Saison. Keine Massenlöschung notwendig. Backups vor und nach Änderungen; Wiederherstellung ersetzt den gesamten fachlichen Datenbestand. Kandidaten-Sicherungen sind nicht in der normalen Auswahlliste. Zugang zum Admin-Bereich mit eigenem Passwort; normales Lesen und Schreiben ist absichtlich öffentlich für jeden mit Link. Der Link ist keine Zugriffskontrolle. Keine vertraulichen Informationen erfassen.

## Noch offene Abnahme
- Auf iPhone und Desktop: neuen Testspieltag 2026 speichern, ändern, löschen; danach 2027 ohne Testdaten prüfen.
- Admin-Spieleränderungen mit Testdaten und Wiederherstellung einer geeigneten Sicherung gezielt prüfen; keine Wiederherstellung ohne ausdrückliche Zustimmung.
- Backend-Rollback wurde noch nicht absichtlich ausgelöst.
- Google-Autorisierung regelmäßig prüfen; GitHub-Zeitpläne können bei längerer Inaktivität ausgesetzt werden. Bei Widerruf erneute Autorisierung nötig.
- Saisonabhängige Regelverwaltung zurückgestellt; keine Regelmigration.

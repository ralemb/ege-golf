# EGE Golf 0.3 – Datenbankmigration (Entwurf)
## Festgelegte Anforderungen
Netto, Heimatplatz 18 Loch und aktive Teilnehmer als Standard; mehrere Runden am gleichen Datum. Herren Gelb, keine Abschlagsauswahl. HCPI öffentlich änderbar, Platzverwaltung adminpflichtig. DGV 6.1a/b, 100 % Course Handicap, manuelle Korrektur möglich. LIVE später nur Platzierungen und Ereignisse.
## Schema v2 (Spalten hinten anhängen; bestehende Indizes unverändert)
- Spieler: hcpi (leer = unbekannt, Zahl mit einer Nachkommastelle; Plus-Handicap intern negativ).
- Spieltage: platz_id, platz_snapshot_json (Name, Variante, Lochzahl, Par, CR, Slope, Rating-Kategorie, Formelversion).
- Ergebnisse: hcpi_snapshot, vorgabe_berechnet, vorgabe_manuell (boolean oder leer bei Altdaten). Bestehende Spalte vorgabe bleibt verbindlich für Netto.
- Golfplätze: id, anlage, variante, lochzahl, par, cr, slope, aktiv.
- Einstellungen: standard_platz_id = re-18; schema_version = 2.
- Änderungen: bestehende Auditstruktur beibehalten, zusätzliche Aktionsnamen.
## Initiale Platzdaten
re-18: Recklinghausen, 1–18, 18, 72, 71.7, 131.
re-9a: Recklinghausen, 1–9, 9, 35, 35.5, 130.
re-9b: Recklinghausen, 10–18, 9, 37, 36.1, 134.
Alle Herren Gelb. Keine fiktiven HCPI-Werte für bestehende Spieler oder Altrunden.
## Migration und Betrieb
1. Aktuellen Stand unter ScriptLock lesen, v1 Header und Revision prüfen; vollständiges v1 Backup vor Änderung.
2. V2 Zustand im Speicher erzeugen; neue Felder leer, Platzstammdaten initialisieren. Kandidaten-Backup erstellen.
3. Neue Tabelle, Header, neue Werte und Audit in einer atomaren Sheets batchUpdate-Operation schreiben; Revision erhöhen. Wiederholte Migration ist No-op.
4. Backend muss v1 und v2 erkennen, alte Backups beim Restore in v2 überführen; v1 Restore darf neue Felder nicht ausdenken. Bestehende Audit-Historie beibehalten. Rollback alter Programmversion nach Schemawechsel ist nicht ohne kompatiblen Reader möglich.
5. API additiv erweitern, alte Clients dürfen neue Felder nicht löschen. Bei Änderungen eines v2 Spieltags durch alte Clients explizit ablehnen, falls Snapshots sonst inkonsistent würden.
6. updateHandicap ohne Admin, mit Revision und Backup. updateCourses mit Admin, Validierung und stabilen IDs, keine Löschung historisch referenzierter Plätze. saveDay validiert/rechnet Vorgabe serverseitig anhand Snapshot; manuelle Vorgabe ausdrücklich kennzeichnen. Historische Snapshots bei gewöhnlichen Edits erhalten.
7. Frontend erst nach erfolgreichem Backend- und Migrationscheck aktivieren.
## Freigabetests
- V1 Altdaten bleiben inhaltlich identisch; keine erfundenen HCPI.
- V1 Backup in v2 wiederherstellbar; v2 Backup vollständig wiederherstellbar.
- Wiederholung der Migration, Fehler vor Commit, konkurrierende Änderung, Revision, Adminschutz.
- Änderung aktueller HCPI oder Rating-Werte verändert alte Nettoergebnisse nicht.
- Zwei Runden am selben Datum mit verschiedenen Varianten und Teilnehmern.
- DGV Rundung 9/18 Loch, Plus-Handicap, Null, Grenzwerte, fehlende Daten, manuelle Korrektur.
- Altclient darf keine historischen Zusatzdaten verlieren.
## Status
Entwurf; weder Produktivschema noch Backend geändert. Implementierung und Tests vor Freigabe erforderlich.

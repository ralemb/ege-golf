# Datenmodell v1

Eine private Google-Tabelle, sechs Blätter. IDs sind stabile interne Schlüssel, keine Benutzerkonten. UTC-Zeitstempel als ISO-Text; Spieltagdatum YYYY-MM-DD. JSON-Spalten enthalten validiertes JSON, keine Formeln. Tabellen nicht manuell bearbeiten.

| Blatt | Spalten (Reihenfolge verbindlich) |
|---|---|
| Spieltage | id, datum, golfplatz, modus, sonderwertungen_json, regelversion, revision, erstellt_utc, geaendert_utc, geloescht_utc |
| Ergebnisse | spieltag_id, spieler_id, brutto, vorgabe, birdie, eagle, ass, lady, vierputt, strafe |
| Spieler | id, anzeigename, aktiv |
| Regeln | version, schluessel, wert_json |
| Einstellungen | schluessel, wert |
| Änderungsprotokoll | revision, zeit_utc, aktion, spieltag_id, backup_vorher, backup_nachher, status |

Regelversionen unveränderlich; neue Version bei Admin-Änderung. Saisonübergreifende Regeländerung fachlich vor Implementierung klären. Spieler-ID bleibt stabil bei Namensänderung. Gelöschte Spieltage werden zunächst als gelöscht markiert, nicht physisch entfernt. Sonderwertungen referenzieren Spieler-IDs. Keine alten Spieltage importiert.

## Konfiguration
Spreadsheet-ID, Backup-Ordner-ID und Admin-Geheimnis ausschließlich in Apps Script Script Properties; keine Produktionswerte im Repo. Der öffentliche API-Endpunkt ist kein Geheimnis. Admin-Geheimnis nicht im Browser speichern oder in URLs/Logs schreiben. Tabellen und Backup-Ordner nicht öffentlich freigeben.

## Geplante API
Öffentlich: list, saveDay, deleteDay (einzelner Spieltag). Admin: updateRules, updatePlayers, listBackups, restoreBackup. Keine generische Dateischnittstelle oder öffentliche Bulk-Löschung. Mutationen unter ScriptLock mit erwarteter Revision; vollständiges Vorher-Backup, anschließendes Nachher-Backup, Fehlerbehandlung und Wiederherstellung testen. Keine Erfolgsmeldung bei nicht dauerhaft bestätigtem Schreibvorgang. Quoten und Missbrauchsschutz einplanen.

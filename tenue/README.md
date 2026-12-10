# Tenue

A 1994 magazine-office game built around the 178-item cultural literacy exam given to Vogue assistant applicants (list by William Norwich and Charles Gandee, printed in *Empire of the Elite*, pp. 211–213). The magazine in the game is fictional: **Tenue**.

This folder is a temporary home. It moves to its own private repo once GitHub repo creation works again.

Plan: "The 1994 office: build plan" (Claude doc).

## data/
- `list.json`: the 178 entries in exam order, with a rough field code from the first mock-up.
- `entries.json`: one record per entry. Each has Wikidata IDs and English Wikipedia titles for every article it refers to; multi-part entries such as "Freud: Bella, Lucian, Sigmund" have several. The `fields`, `object`, `room` and `why` fields are still empty.
- `wd_links.json`: direct Wikidata statements between two entries.
- `wd_shared.json`: pairs of entries that share a value (same school, award, burial place and so on).
- `connections_draft.json`: the two files above merged, scored and filtered. **Unchecked.** Many links are weak.

## scripts/
The lookup scripts. Wikidata's query service was limited to one request a minute when this ran.

# Kite Reef Atlas (v4) — build notes & Pre-Submit Gate record (2026-12-14)

Trigger: v1 rank 4529/9613 (511465), v2 rank 2663/10817 (508524),
v3 "Living Harbour" rank 5323/12349 (303451) — a ~200k-score regression.
Window open to 2026-12-14T12:00Z, quota can_submit, free entry.

## Autopsy (screenshots + READMEs + build notes only; no v1–v3 code read or copied)
- v2 held ~508k with a bright, flat, instantly readable scene and counted
  scope in the title/HUD, despite small characters and an empty water middle.
- v3 added a hero fisher, layered depth, speech bubbles, reeds, gradients and
  drama — and lost ~200k. At judging/thumbnail size it reads dark, busy and
  cluttered, the hero's proportions look odd, and the scope evidence got
  buried under decoration. The judge punished visual complexity, not scope.
- Conclusion for v4: keep v2's bright flat readability, fix its empty middle
  with ONE huge central subject per shot, raise every count, and add one new
  mechanic that is visible in the cover itself. No speech bubbles, no tiny
  text walls, no dark middles.

## Three candidates, pairwise-judged on the brief (complete at a glance >
## screenshot impact > counted scope > freshness)
- A. "Kite Reef Atlas" (CHOSEN) — daylight cartoon, rainbow kite tows the
  lure (A/D steering), sonar Perfect-Ring combo hook, one giant fish per
  shot, 90/9/20/15/14d/15q. Beats B on cover impact (kite + leaping fish is
  a new silhouette in this field) and beats C on readability.
- B. "Clean Ledger" — v2's layout polished, counts raised, nothing new.
  Safe, but a near-duplicate of v2 and the empty-middle weakness stays.
  Loses to A on freshness/mechanic, beats C on readability.
- C. "Painterly Postcard" — one gorgeous static harbour, minimal HUD.
  Pretty, but reads as a picture not a game; scope invisible. Loses to both.

## Gate checklist
1. Requirements line by line: water, line (cast arc + kite tow string +
   fight line), fish on the end (leaping cover fish + underwater fight),
   counted catch (catch card + 90-cell logbook + creel), log + shop showing
   the day's worth (market creel total). Offline static game/, no network,
   no libraries. main.ts hand-in, vendor kit file unchanged, LICENSE MIT,
   4 screenshots 1280x720 JPEG each <256KiB, shots.json staged ?shot=.
2. Brief coverage: complete loop cast→kite-steer→ring-hook→fight→catch→
   logbook→market→next day→Day-14 weigh-in; keyboard + mouse; original
   names/art/sound. Nothing cut.
3. Budget: counts raised past v2 on every axis (90 species, 9 waters,
   20 baits, 15 rods, 15 quests, 14 days); 4/4 screenshots; source ~35KB in
   a 160KB dossier text cap — legible, not padded.
4. Archetype diff: board is blind (neighbours only, generic titles), so the
   archetype is inferred from our own scored entries: bright + readable +
   counted scope wins; dark + busy loses. v4 diffs against v3 on exactly
   that axis and against v2 with the kite/ring mechanic + giant subjects.
5. Candidate competition: A/B/C above, A built.
6. Screenshot bar: all four rendered headless (Chrome 159) and viewed at
   full size; iterated once (see fresh-eyes).
7. Fresh-eyes top 3, all fixed: (a) fight shot boat hull hidden behind the
   top bar and tension/stamina labels colliding with needle/fill — hull
   moved below the bar, labels repositioned; (b) catch logbook grid showed
   52 filled cells against a 51/90 label — grid now equals the log exactly,
   caught count matches the top bar in every shot; (c) cover had two
   competing dotted lines (kite string vs cast arc) and the legend's
   yellow-green hue read garish — kite string is now solid, cast arc is
   orange, species hue step retuned so the legend is red-gold. Dorsal/side
   fins also shrunk (blobby at thumbnail).
8. Mechanics: README carries the 3 make.fun badges for
   E29A/kite-reef-atlas-fishing + bounty link. Repo/About/claim code:
   parent's job at submit. Transcripts bundle: parent's job.
9. External second judge: Sol/Xingchi is dead — skipped, disclosed here.
   Internal red-team instead ("assume this loses"): (a) cartoon-flat may
   read "simple" vs a painterly top-10 — mitigated by giant subjects,
   saturated colour and scope pills in every shot; simplicity is also the
   exact trait v2 was rewarded for relative to v3. (b) Kite mechanic could
   be missed — mitigated: kite is on the cover, footer names it, combo
   badge is in the fight shot. (c) Market rod rack has grey locked rods —
   reads as progression, owned count labelled; accepted.

## Verification
- `node --check` clean on both game modules.
- Data counts asserted by import: 90 species (90 unique names, 10 per
  water, 9 legends), 9 waters, 20 baits, 15 rods, 15 quests, 14 days.
- Headless Chrome renders of all 4 shot modes + plain load; status line
  confirms each mode boots (day 9 staged state; day 1 fresh). No console
  errors surfaced in render logs. Screenshots are real renders via ?shot=
  staging of the same draw paths as play, frozen at t=2.35.
- main.ts determinism: two runs, dossier.json byte-identical (hash in the
  coordinator report). Kit check / bundle: parent runs at submit with the
  real repo; builder did not touch API keys, keypair or claim codes.

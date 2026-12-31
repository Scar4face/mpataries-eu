#!/bin/bash
# Τρέχει στον server του GitHub σε κάθε αλλαγή και κάθε 45 λεπτά: εφαρμόζει αλλαγές, δοκιμάζει, δημοσιεύει τη σελίδα, ελέγχει τιμές.
{ set -uo pipefail
export TZ=Europe/Athens; BAD=0
URL="https://x-access-token:${GH_TOKEN}@github.com/${REPO}.git"
export GIT_AUTHOR_NAME="mpataries-eu" GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"; export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"

# Βγάζει έναν φάκελο ως μοναδική έκδοση ενός κλάδου, ώστε το αποθετήριο να μη φουσκώνει
publish() { (cd "$1" && rm -rf .git && git init -q -b "$2" && git add -A && git commit -qm "$3" && for i in 1 2 3; do git push -qf "$URL" "$2" && exit 0; sleep 5; done; exit 1); }

# Τα δεδομένα που έχουμε, και πόσα λεπτά πέρασαν από τον τελευταίο έλεγχο
rm -rf /tmp/data; git clone -q --depth 1 -b data "$URL" /tmp/data 2>/dev/null || mkdir -p /tmp/data
AGE=$(node -p "let n = 9999; try { n = Math.floor((Date.now() - JSON.parse(require('fs').readFileSync('/tmp/data/state.json', 'utf8')).at) / 60000) } catch (e) { } n")
# Μια αλλαγή που περιμένει περνά ακόμα κι αν το ξεκίνημα ήρθε από το χρονόμετρο
if [ "${WHY:-}" = "schedule" ] && [ -n "$(git ls-files updates)" ]; then export WHY=push; fi
if [ "${WHY:-}" = "schedule" ] && [ "$AGE" -lt 35 ]; then echo "Έγινε έλεγχος πριν $AGE λεπτά, δεν χρειάζεται ακόμα."; exit 0; fi

# Ο επόμενος έλεγχος: το timer.yml περιμένει 45 λεπτά και ξαναξεκινά αυτόν εδώ. Μπαίνει από την αρχή, ώστε να έρθει ακόμα κι αν κάτι σπάσει πιο κάτω.
# Κάθε καινούργιο χρονόμετρο ακυρώνει το προηγούμενο. Αν κάποτε κοπεί η αλυσίδα, την ξαναπιάνει το πρόγραμμα (schedule) του check.yml.
gh workflow run timer.yml -R "$REPO" --ref main || echo "::warning::Δεν ξεκίνησε το χρονόμετρο για τον επόμενο έλεγχο"

# 0. Εργασίες που γίνονται μία φορά
if [ "${WHY:-}" != "schedule" ] && [ -f cloud/once.sh ]; then . cloud/once.sh; fi

# 1. Αλλαγές που ήρθαν ως μικρά αρχεία. Αν κάποια δεν ταιριάζει ή σπάει δοκιμή, δεν δημοσιεύεται τίποτα από αυτήν.
if [ "${WHY:-}" != "schedule" ]; then
  START=$(git rev-parse HEAD); shopt -s nullglob
  for p in updates/*.patch; do if git apply --whitespace=nowarn "$p"; then rm -f "$p"; else echo "::error::Δεν ταιριάζει το $p"; BAD=1; fi; done
  if [ -f cloud/apply.js ]; then node cloud/apply.js || BAD=1; fi
  if [ $BAD = 0 ] && node test/classify.test.js && node test/engine.test.js; then
    git add -A; if ! git diff --cached --quiet; then git commit -qm "Ενημέρωση εφαρμογής"; git push -q "$URL" HEAD:main || { echo "::error::Δεν ανέβηκε η αλλαγή"; BAD=1; }; fi
  else echo "::error::Η αλλαγή δεν πέρασε τις δοκιμές, μένει η προηγούμενη έκδοση"; BAD=1; git reset -q --hard "$START"; git clean -fdq
    # Η αλλαγή που απορρίφθηκε φεύγει από τη μέση, για να μην μπλοκάρει τις επόμενες
    if [ -n "$(git ls-files updates)" ]; then git rm -rq updates && git commit -qm "Απορρίφθηκε μια αλλαγή που δεν πέρασε τις δοκιμές" && git push -q "$URL" HEAD:main || true; fi
  fi
fi

# 2. Η σελίδα και το κανάλι ενημερώσεων του κινητού
if [ $BAD = 0 ]; then
  rm -rf /tmp/old /tmp/site; git clone -q --depth 1 -b gh-pages "$URL" /tmp/old 2>/dev/null || mkdir -p /tmp/old
  node cloud/site.js /tmp/site /tmp/old/update.json && if ! diff -rq -x .git /tmp/site /tmp/old >/dev/null 2>&1; then publish /tmp/site gh-pages "Σελίδα" && echo "Δημοσιεύτηκε η σελίδα"; else echo "Η σελίδα δεν άλλαξε"; fi
fi

# 3. Τιμές, κουπόνια, νέες μπαταρίες και νέα καταστήματα
node cloud/run.js /tmp/data && [ -s /tmp/data/state.json ] && publish /tmp/data data "Τιμές" || echo "::warning::Ο έλεγχος τιμών δεν ολοκληρώθηκε"

# 4. Το GitHub σταματά το πρόγραμμα αν δεν κουνηθεί τίποτα για 60 ημέρες
gh api -X PUT "repos/${REPO}/actions/workflows/check.yml/enable" >/dev/null 2>&1 || true
exit $BAD; }

#!/usr/bin/env bash
# Builds tests/emu/firestore.rules for the local test database from the template in firebase/,
# filling in the emergency admin code from an environment variable (the real code is never stored in the repo).
#   ADMIN_CODE=... ./make-rules.sh
# All other codes live in the database (Admin -> Codes); for tests, node emu/seed-codes.js puts TEST-... codes in.
set -euo pipefail
cd "$(dirname "$0")"
: "${ADMIN_CODE:?set ADMIN_CODE}"
sed -e "s/__ADMIN_CODE__/${ADMIN_CODE}/" ../../firebase/firestore.rules > firestore.rules
echo "wrote tests/emu/firestore.rules"

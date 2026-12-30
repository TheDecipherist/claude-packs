#!/usr/bin/env bash
# One stable code-signing identity for this Mac's builds, so macOS keeps the answers it was given (the microphone, a folder)
# across builds. A build signed ad-hoc has a new signature each time, and macOS asks again at every launch. Made once per
# machine, in the login keychain; nothing is written into the project. It asks for the login password (the keychain's trust
# setting), so the user runs it: `! bash .claude/tools/make-dev-signing.sh`. sign-dev.cmake signs each build with it from then
# on; without it a build stays ad-hoc. SIGN_IDENTITY names another identity.
set -euo pipefail

name="${SIGN_IDENTITY:-Local Dev Signing}"
keychain="$HOME/Library/Keychains/login.keychain-db"

if security find-identity -v -p codesigning | grep "\"$name\"" >/dev/null; then
    echo "already made: $name"
    exit 0
fi

work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT
pass=$(/usr/bin/openssl rand -hex 16)

# the certificate's code-signing extensions
cat > "$work/req.cnf" <<'CNF'
[req]
distinguished_name = dn
[dn]
[codesign]
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
basicConstraints = critical,CA:false
CNF

# the macOS LibreSSL, whose PKCS#12 the keychain reads
/usr/bin/openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=$name" \
    -keyout "$work/key.pem" -out "$work/cert.pem" -config "$work/req.cnf" -extensions codesign
/usr/bin/openssl pkcs12 -export -inkey "$work/key.pem" -in "$work/cert.pem" -name "$name" \
    -out "$work/identity.p12" -passout "pass:$pass"

security import "$work/identity.p12" -k "$keychain" -P "$pass" -T /usr/bin/codesign
security add-trusted-cert -p codeSign -k "$keychain" "$work/cert.pem"
# codesign may use the key with no dialog: without this each signing asks for the login password again, one dialog per build,
# and several builds at once look like a dialog that keeps coming back
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -l "$name" "$keychain" >/dev/null

security find-identity -v -p codesigning | grep "\"$name\""
echo "made: $name (builds are signed with it from the next build on)"

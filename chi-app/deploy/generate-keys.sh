#!/usr/bin/env bash
# Generates ANON_KEY and SERVICE_ROLE_KEY JWTs from your JWT_SECRET.
# Usage: JWT_SECRET=your_secret bash generate-keys.sh

set -euo pipefail

if [ -z "${JWT_SECRET:-}" ]; then
  echo "ERROR: JWT_SECRET env var is required"
  echo "Usage: JWT_SECRET=your_secret bash generate-keys.sh"
  exit 1
fi

b64url() {
  printf '%s' "$1" | openssl base64 -A | tr '+/' '-_' | tr -d '='
}

header=$(b64url '{"alg":"HS256","typ":"JWT"}')

make_jwt() {
  local payload
  payload=$(b64url "$1")
  local sig
  sig=$(printf '%s.%s' "$header" "$payload" \
    | openssl dgst -sha256 -hmac "$JWT_SECRET" -binary \
    | openssl base64 -A | tr '+/' '-_' | tr -d '=')
  printf '%s.%s.%s\n' "$header" "$payload" "$sig"
}

# Tokens valid for 10 years — rotate periodically in production
IAT=$(date +%s)
EXP=$((IAT + 315360000))

ANON_KEY=$(make_jwt "{\"role\":\"anon\",\"iss\":\"supabase\",\"iat\":${IAT},\"exp\":${EXP}}")
SERVICE_ROLE_KEY=$(make_jwt "{\"role\":\"service_role\",\"iss\":\"supabase\",\"iat\":${IAT},\"exp\":${EXP}}")

echo ""
echo "Add these to your .env file:"
echo ""
echo "ANON_KEY=${ANON_KEY}"
echo "SERVICE_ROLE_KEY=${SERVICE_ROLE_KEY}"

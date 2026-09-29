# Deployment defaults for the generic VPS wizard (quantum/scripts/vps-host.sh),
# sourced automatically when this repo is deployed with `/srv/vps-host.sh` (run as a normal user, not with sudo).
# See CLAUDE.md Section 0 for the contract these values mirror.
#
# Project name at the wizard prompt: third-party
# Domain: providers.saida.gov.lb
#
# Static SPA, no database, no migrations, no uploads. VITE_API_BASE_URL is
# asked for during the .env.example walk and passed to the build by
# compose.prod.yaml.

DEPLOY_APP_SERVICE="app"
DEPLOY_APP_PORT="80"
DEPLOY_USE_DB="N"

DEPLOY_BUILD_TARGET=""
DEPLOY_BUILD_ARGS="VITE_API_BASE_URL"
DEPLOY_UPLOAD_PATH=""

DEPLOY_MIGRATION_CMD=""
DEPLOY_MIGRATION_SERVICE=""

DEPLOY_SEED_CMD=""
DEPLOY_SEED_SERVICE=""

DEPLOY_PROXY_ALIAS="third-party-app"

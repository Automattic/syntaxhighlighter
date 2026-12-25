.DEFAULT_GOAL := help
SHELL := /bin/bash

# wp-env mounts the plugin under the checkout's directory name, so a worktree
# or a clone with another name lands somewhere else.
PLUGIN_NAME := $(notdir $(CURDIR))

# Ports: the development site uses 8890 and the test site 8891, from
# .wp-env.json and .wp-env.tests.json. wp-env gives each checkout its own
# containers, so a second checkout running at the same time needs other ports.
# Put them in .wp-env.override.json and .wp-env.tests.override.json (both
# gitignored), e.g. { "port": 8892 } and { "port": 8893 }, and every make
# target uses them. For a one-off, WP_ENV_PORT and WP_ENV_TESTS_PORT override
# the files, from the environment or as make arguments. Plugin Check has a site
# too, on port 8894 from .wp-env.plugin-check.json. It only runs during
# `make plugin-check`, and .wp-env.plugin-check.override.json changes its port.

# Use the locally installed @wordpress/env (a devDependency) rather than
# fetching it with npx on every call. Run `make install` once to populate it.
WP_ENV_BIN := node_modules/.bin/wp-env
# Only pass WP_ENV_PORT when it's set, so the config files decide otherwise.
WP_ENV := $(if $(WP_ENV_PORT),WP_ENV_PORT=$(WP_ENV_PORT) )$(WP_ENV_BIN)
# The tests run in their own environment, with its own database, so the test
# suite never touches the development site. wp-env reads WP_ENV_PORT for any
# config, so drop an exported one here or the test site would take the
# development site's port.
WP_ENV_TESTS := $(if $(WP_ENV_TESTS_PORT),WP_ENV_PORT=$(WP_ENV_TESTS_PORT),env -u WP_ENV_PORT) $(WP_ENV_BIN) --config=.wp-env.tests.json
# scripts/plugin-check.sh starts and stops this one.
WP_ENV_PLUGIN_CHECK := env -u WP_ENV_PORT $(WP_ENV_BIN) --config=.wp-env.plugin-check.json

# Every wp-env target depends on this. If the binary is missing the recipe runs
# and stops with a hint; if it exists, the recipe is skipped.
$(WP_ENV_BIN):
	@echo "Error: wp-env is not installed. Run 'make install' first." >&2
	@exit 1

# The same guard for the Composer packages the test and lint targets need.
VENDOR := vendor/autoload.php
$(VENDOR):
	@echo "Error: Composer packages are not installed. Run 'make install' first." >&2
	@exit 1

## Development environment
install: ## Install PHP (Composer) and JS (npm) dependencies
	composer install
	npm install

up: $(WP_ENV_BIN) ## Start WordPress in Docker (http://localhost:8890, admin/password)
	$(WP_ENV) start

down: $(WP_ENV_BIN) ## Stop the development, test and Plugin Check containers
	@# Any site may never have been started (the test site only exists after
	@# `make test`). wp-env exits 1 when asked to stop a site it never created,
	@# so don't fail on it: stopping nothing is still success.
	-$(WP_ENV) stop
	-$(WP_ENV_TESTS) stop
	-$(WP_ENV_PLUGIN_CHECK) stop

destroy: $(WP_ENV_BIN) ## Remove the development, test and Plugin Check containers and their databases
	@# As with `make down`, carry on if a site was never started.
	-$(WP_ENV) destroy
	-$(WP_ENV_TESTS) destroy
	-$(WP_ENV_PLUGIN_CHECK) destroy

status: $(WP_ENV_BIN) ## Show this checkout's sites: URLs, ports, and the install path named after its containers
	@echo "Development site:"
	-@$(WP_ENV) status
	@echo "Test site:"
	-@$(WP_ENV_TESTS) status
	@echo "Plugin Check site:"
	-@$(WP_ENV_PLUGIN_CHECK) status

logs: $(WP_ENV_BIN) ## Tail the WordPress container logs
	$(WP_ENV) logs

cli: $(WP_ENV_BIN) ## Open a shell inside the cli container
	$(WP_ENV) run cli bash

wp: $(WP_ENV_BIN) ## Run a wp-cli command, e.g. `make wp CMD="plugin list"`
	$(WP_ENV) run cli wp $(CMD)

## Test
# wp-env sets WP_TESTS_DIR in its cli container to a WordPress test library
# that matches the WordPress it runs, so the tests always use the same version.
test: $(WP_ENV_BIN) $(VENDOR) ## Run the PHPUnit suite in Docker (starts the test site). Filter with ARGS="--filter name"
	$(WP_ENV_TESTS) start
	$(WP_ENV_TESTS) run cli --env-cwd=wp-content/plugins/$(PLUGIN_NAME) \
		vendor/bin/phpunit --colors=always $(ARGS)

test-js: ## Run the JavaScript tests with Node's built-in test runner
	node --test tests/js/

## Lint
lint: $(VENDOR) ## Run PHP CodeSniffer on lines changed since trunk (BASE_REF=... to change)
	bin/lint-changed.sh

lint-all: $(VENDOR) ## Run PHP CodeSniffer on every file (the main file has many old violations)
	vendor/bin/phpcs

lint-fix: $(VENDOR) ## Auto-fix PHP CodeSniffer issues in every file (review the diff)
	vendor/bin/phpcbf

## Build
start: ## Build the block in development mode and watch for changes
	npm start

build: ## Build the block and build/syntaxhighlighter.zip
	npm run build

plugin-check: $(WP_ENV_BIN) build ## Build the plugin and run WordPress.org's Plugin Check on it, into plugin-check.csv
	scripts/plugin-check.sh

## Release
release: ## Prepare a release PR. Usage: make release VERSION=x.y.z
	@test -n "$(VERSION)" || { echo "Usage: make release VERSION=x.y.z"; exit 1; }
	node scripts/prepare-release.mjs $(VERSION)

i18n: ## Regenerate translation files (no-op: translations come from translate.wordpress.org)
	@echo "No POT generation step for SyntaxHighlighter."

## Help
help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-12s\033[0m %s\n", $$1, $$2}'

.PHONY: install up down destroy status logs cli wp test test-js lint lint-all lint-fix start build plugin-check release i18n help

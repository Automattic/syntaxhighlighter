.DEFAULT_GOAL := help
SHELL := /bin/bash

PLUGIN_NAME := syntaxhighlighter
# Use the locally installed @wordpress/env (a devDependency) rather than
# fetching it with npx on every call. Run `make install` once to populate it.
WP_ENV_BIN := node_modules/.bin/wp-env
WP_ENV := COMPOSE_PROJECT_NAME=$(PLUGIN_NAME) $(WP_ENV_BIN)

# Every wp-env target depends on this. If the binary is missing the recipe runs
# and stops with a hint; if it exists, the recipe is skipped.
$(WP_ENV_BIN):
	@echo "Error: wp-env is not installed. Run 'make install' first." >&2
	@exit 1

## Development environment
install: ## Install PHP (Composer) and JS (npm) dependencies
	composer install
	npm install

up: $(WP_ENV_BIN) ## Start WordPress in Docker (http://localhost:8890, admin/password)
	$(WP_ENV) start

down: $(WP_ENV_BIN) ## Stop the WordPress containers
	$(WP_ENV) stop

destroy: $(WP_ENV_BIN) ## Remove the WordPress containers and database
	$(WP_ENV) destroy

logs: $(WP_ENV_BIN) ## Tail the WordPress container logs
	$(WP_ENV) logs

cli: $(WP_ENV_BIN) ## Open a shell inside the cli container
	$(WP_ENV) run cli bash

wp: $(WP_ENV_BIN) ## Run a wp-cli command, e.g. `make wp CMD="plugin list"`
	$(WP_ENV) run cli wp $(CMD)

## Test
PLUGIN_DIR_IN_CONTAINER := /var/www/html/wp-content/plugins/$(PLUGIN_NAME)

test: $(WP_ENV_BIN) ## Run the PHPUnit suite in Docker (starts wp-env). Filter with ARGS="--filter name"
	$(WP_ENV) start
	$(WP_ENV) run tests-cli --env-cwd=wp-content/plugins/$(PLUGIN_NAME) \
		env WP_PHPUNIT__TESTS_CONFIG=$(PLUGIN_DIR_IN_CONTAINER)/tests/wp-tests-config.php \
		vendor/bin/phpunit --colors=always $(ARGS)

## Lint
lint: ## Run PHP CodeSniffer on lines changed since master (BASE_REF=... to change)
	bin/lint-changed.sh

lint-all: ## Run PHP CodeSniffer on every file (the main file has many old violations)
	vendor/bin/phpcs

lint-fix: ## Auto-fix PHP CodeSniffer issues in every file (review the diff)
	vendor/bin/phpcbf

## Build
start: ## Build the block in development mode and watch for changes
	npm start

build: ## Build the block and the plugin zip
	npm run build

## Help
help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-12s\033[0m %s\n", $$1, $$2}'

.PHONY: install up down destroy logs cli wp test lint lint-all lint-fix start build help

# SyntaxHighlighter Evolved

[![WordPress Plugin Version](https://img.shields.io/wordpress/plugin/v/syntaxhighlighter.svg?style=flat-square)](https://wordpress.org/plugins/syntaxhighlighter/)
[![WordPress Tested](https://img.shields.io/wordpress/v/syntaxhighlighter.svg?style=flat-square)](https://wordpress.org/plugins/syntaxhighlighter/)
[![WordPress Plugin Downloads](https://img.shields.io/wordpress/plugin/dt/syntaxhighlighter.svg?style=flat-square)](https://wordpress.org/plugins/syntaxhighlighter/advanced/)
[![WordPress Plugin Rating](https://img.shields.io/wordpress/plugin/r/syntaxhighlighter.svg?style=flat-square)](https://wordpress.org/support/plugin/syntaxhighlighter/reviews/)


Easily post syntax-highlighted code to your WordPress site without having to modify the code at all. As seen on WordPress.com.

Supports the new Gutenberg editor!

## Development

You need Docker, Node and Composer. Run `make help` to list every target.

* `make install` installs the Composer and npm dependencies.
* `make up` starts WordPress with the plugin active at http://localhost:8890 (log in with admin/password). `make down` stops it.
* `make test` runs the PHPUnit suite in a separate test site on port 8891, so it never touches your development site. Pass `ARGS="--filter test_name"` to run some of it.
* `make test-js` runs the JavaScript tests in `tests/js` with Node's built-in test runner.
* `make status` shows whether this checkout's sites are running, their URLs, and the install path, whose name the containers start with.
* Each checkout gets its own containers, named after its directory. To run a second checkout, such as a git worktree, at the same time, give it other ports in two gitignored files, which every `make` target then uses:

  ```
  echo '{ "port": 8892 }' > .wp-env.override.json
  echo '{ "port": 8893 }' > .wp-env.tests.override.json
  ```

  For a one-off, `WP_ENV_PORT` and `WP_ENV_TESTS_PORT` override them, e.g. `WP_ENV_PORT=8895 make up`.
* `make plugin-check` builds the plugin and runs WordPress.org's [Plugin Check](https://wordpress.org/plugins/plugin-check/) on it, in a site of its own on port 8894. The results go in `plugin-check.csv`, and it fails if there are any. If that port is taken, put another in `.wp-env.plugin-check.override.json`.
* `make lint` runs PHP CodeSniffer on the lines you changed since `trunk`. `make lint-all` checks every file.

### Releasing

The release scripts are shared with other plugins, so `scripts/prepare-release.mjs`, `scripts/create-release.mjs` and `scripts/RELEASE_PR_TEMPLATE.md.mjs` are the same in all of them. Settings for this plugin are in `release.config.json`.

1. Create a milestone named after the version, and add the merged pull requests to it.
2. Check "Tested up to" in `readme.txt`, and run `make plugin-check`.
3. Run `make release VERSION=x.y.z` on `trunk`. It updates the version and opens a release pull request.
4. Edit the release notes in the pull request's description. They become the changelog entry.
5. Merge it. **That publishes the plugin:** the workflow writes the changelog, creates the tag and the GitHub release, and commits the plugin to WordPress.org.

`readme.txt` keeps the five newest changelog entries, and the workflow deletes the oldest one. Copy that one to `changelog.txt` in the release pull request to keep it.

The workflow needs two repository secrets: `WORDPRESSORG_SVN_USERNAME` and `WORDPRESSORG_SVN_PASSWORD`.

### Block Development Workflow

Source code is located in the `src` folder.

When making changes to the block:

* Run `make start` (`npm start`) to build a development version with file watching.
* Run `make build` (`npm run build`) to build a minified production file.

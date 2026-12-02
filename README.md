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

  For a one-off, `WP_ENV_PORT` and `WP_ENV_TESTS_PORT` override them, e.g. `WP_ENV_PORT=8894 make up`.
* `make lint` runs PHP CodeSniffer on the lines you changed since `master`. `make lint-all` checks every file.

### Block Development Workflow

Source code is located in the `src` folder.

When making changes to the block:

* Run `make start` (`npm start`) to build a development version with file watching.
* Run `make build` (`npm run build`) to build a minified production file.

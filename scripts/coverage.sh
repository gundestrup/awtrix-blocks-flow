#!/bin/sh
# Run all tests with coverage: coverage/python.xml and coverage/js.lcov.
# Needs Python with "coverage" (pip install coverage) and Node 22 or newer.
set -eu
cd "$(dirname "$0")/.."
mkdir -p coverage
python3 -m coverage run --data-file=coverage/.coverage --include=serve.py -m unittest discover -s tests
python3 -m coverage xml --data-file=coverage/.coverage -o coverage/python.xml
python3 -m coverage report --data-file=coverage/.coverage
node --test --experimental-test-coverage --test-coverage-include=web/demo.js \
  --test-reporter=spec --test-reporter-destination=stdout \
  --test-reporter=lcov --test-reporter-destination=coverage/js.lcov tests/*.test.cjs

.PHONY: ci check fix build test dev

# Non-mutating final verification: lint + format + type check + production build.
ci: check
	pnpm build

# Safe autofix pass; review the diff it produces before committing.
fix:
	vp check --fix --continue-on-error

check:
	vp check

build:
	pnpm build

# E2E needs a running server (defaults to http://localhost:5174, override with EATWHAT_URL).
test:
	pnpm test:e2e

dev:
	vp dev

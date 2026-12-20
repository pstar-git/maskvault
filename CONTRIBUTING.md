# Contributing to MaskVault

Thank you for your interest in contributing to **MaskVault**!

## Development Setup

```bash
git clone https://github.com/pstar-git/maskvault.git
cd maskvault
npm install
npm test
npm run build
```

## Guidelines

1. **Zero-upload privacy guarantee**: All detection, masking, restoration, CLI scanning, and MCP tools must remain 100% local with zero outbound telemetry or payload requests.
2. **Zero runtime dependencies for CLI/MCP**: Keep `src/core/`, `src/cli/`, and `src/mcp/` free of third-party runtime dependencies so `npx -y maskvault` stays lightweight and auditable.
3. **Tests required**: Add or update unit/integration tests under `tests/` when adding new entity validators, redaction rules, CLI flags, or MCP tools.
4. **Pull Requests**: Open a focused PR against `main` with a clear summary and passing `npm test` and `npm run build`.

## Security Reports

If you discover a detection bypass, path-traversal issue in `maskvault mcp --root`, or any other security concern, please open a GitHub Security Advisory or an issue with minimal synthetic test data (never include real secrets or PII).

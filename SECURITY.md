# Security Policy

## Local-First Privacy Guarantee

MaskVault is designed so that sensitive plaintext, files, and session mapping vaults never leave your local machine:

- **Web Workbench**: Executes 100% client-side in browser RAM with zero backend endpoints, zero telemetry, and zero third-party tracking scripts.
- **CLI & Scanner**: Operates strictly on local stdin/stdout and local files. Scan reports emit only asterisk-redacted previews so raw secrets are not accidentally printed into CI logs.
- **MCP Privacy Firewall Server**: Enforces strict workspace root containment (`--root`) to block path traversal outside your project directory, and provides `safe_write_restored_file` so restored secrets are written directly to local disk without ever echoing real values back into an LLM's context window.

## Reporting a Vulnerability

If you discover a security bug (for example, a path boundary bypass in the MCP server or a regex catastrophic backtracking issue), please report it responsibly via GitHub Security Advisories or by opening a minimal non-exploitative issue so it can be patched promptly.

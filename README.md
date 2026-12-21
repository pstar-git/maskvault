# MaskVault

**Local-First AI Privacy Firewall — Web Workbench + Unix CLI + CI Secret Scanner + Zero-Dependency MCP Server.**

[![CI](https://github.com/pstar-git/maskvault/actions/workflows/ci.yml/badge.svg)](https://github.com/pstar-git/maskvault/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/maskvault?color=111111)](https://www.npmjs.com/package/maskvault)
[![License: MIT](https://img.shields.io/badge/License-MIT-111111.svg)](LICENSE)
[![Zero Upload](https://img.shields.io/badge/Privacy-Zero_Upload_Local_Only-346538.svg)](#verifiable-zero-upload-privacy)
[![MCP Ready](https://img.shields.io/badge/MCP-Stdio_Privacy_Firewall-1F6C9F.svg)](#mcp-privacy-firewall-server)
[![Glama MCP Server](https://glama.ai/mcp/servers/pstar-git/maskvault/badges/score.svg)](https://glama.ai/mcp/servers/pstar-git/maskvault)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-pstar-git-maskvault-04a548c4/badge.svg)](https://www.tensorblock.co/mcp/servers/github-pstar-git-maskvault-04a548c4)

**[Live Web Workbench (Zero-Upload Demo)](https://pstar-git.github.io/maskvault/)** · **[npm Package](https://www.npmjs.com/package/maskvault)** · **[中文文档 (README_ZH.md)](./README_ZH.md)**

---

## Live Workbench Preview

![MaskVault Real-Time Local Masking Workbench](./docs/assets/demo-mask-workbench.png)

<details>
<summary>More screenshots: One-Click AI Reply Restore &amp; CLI / MCP Quickstart</summary>

#### One-Click AI Reply Restore
![MaskVault One-Click Restore](./docs/assets/demo-one-click-restore.png)

#### CLI Pipeline &amp; Zero-Dependency MCP Privacy Firewall
![MaskVault CLI and MCP Quickstart](./docs/assets/demo-cli-mcp-quickstart.png)

</details>

---

## Why MaskVault?

Every time you paste a contract, payroll CSV, `.env` file, or production stack trace into ChatGPT, Claude, DeepSeek, or an AI coding agent, you face an ugly tradeoff:
1. Manually scrub every client name, API key, DB password, SSN/ID, and card number — then manually restore them into the AI's reply.
2. Upload confidential files to a cloud redaction SaaS — defeating the whole point of privacy.

**MaskVault solves this with a single zero-dependency TypeScript core powering three surfaces:**

```mermaid
flowchart LR
  A["Sensitive Local File / Logs / Contract"] --> B["MaskVault Local Engine<br/>(Checksum + Secret + Custom Dict)"]
  B -->|"Deterministic Tokens<br/>[SECRET_1], [ORG_1], [CARD_1]"| C["Cloud LLM / AI Coding Agent<br/>(Claude Code, Cursor, ChatGPT, DeepSeek)"]
  B -.->|"Original Values Stay Local"| V["Local Session Vault<br/>(RAM or 0600 JSON)"]
  C -->|"AI Output with Tokens"| R["MaskVault Restore Engine<br/>(Web / CLI / MCP Disk Write)"]
  V -.-> R
  R --> D["Final Restored Output on Local Machine<br/>(Secrets Never Touched Cloud)"]
```

---

## Three Surfaces, One Core

### 1. Browser Workbench (100% Client-Side, Works Offline)
- Real-time side-by-side highlight inspection & deterministic reversible masking (`[TAG_1]`, `{{TAG_1}}`, `<TAG_1>`) or irreversible asterisk masking.
- **One-click Restore tab** tolerant of LLM casing or delimiter variations (`[person_1]`, `{{PERSON_1}}`, `<PERSON_1>`).
- **Local File Sanitizer**: Drag & drop `.csv`, `.json`, `.log`, `.env`, `.md`, `.sql` files — zero bytes uploaded.
- **Anti-shoulder-surf Session Vault**: Blurred original values by default, JSON export/import for multi-day workflows, full English/Chinese UI.

### 2. Unix CLI Pipeline & CI Secret Gate
Run instantly with zero installation (`npx maskvault`) or install globally (`npm i -g maskvault`, 24KB zero dependencies):
```bash
# Mask production logs via stdin/stdout and persist a local mapping vault
cat prod.log | npx maskvault mask --vault ./session.vault.json --preset developer

# Restore an AI-generated debugging report or revised contract
npx maskvault restore ai-reply.md --vault ./session.vault.json --out final.md

# Add custom sensitive terms with independent numbered tags
npx maskvault mask contract.txt --vault ./deal.vault.json --term "Hannah Miller:PERSON" --term "Project Northstar:PROJECT"

# Audit a repository in CI or git pre-commit (exits with code 2 on findings; prints redacted previews only)
npx maskvault scan ./src --preset developer --fail-on-hit
```

### 3. Local MCP Privacy Firewall Server (Zero Runtime Dependencies)
The standout feature for **Claude Code, Cursor, Windsurf, OpenCode, and Antigravity**: run MaskVault as a local stdio MCP server so your AI coding agent can read sensitive configs/logs safely **and write locally rehydrated output straight to disk without real secrets ever entering the LLM context window**.

Add to your MCP config (`claude_desktop_config.json`, `.cursor/mcp.json`, etc.):
```json
{
  "mcpServers": {
    "maskvault": {
      "command": "npx",
      "args": [
        "-y",
        "maskvault",
        "mcp",
        "--root",
        ".",
        "--vault",
        "./.maskvault.vault.json"
      ]
    }
  }
}
```

#### Built-in MCP Tools
| Tool | Description |
| :--- | :--- |
| `safe_read_file` | Reads a local file inside `--root` and replaces secrets/PII with deterministic tokens before returning text to the LLM. |
| `safe_write_restored_file` | Takes AI-generated content containing placeholders, restores real values **locally on disk**, and returns only metadata to the LLM (zero secret echo). |
| `mask_text` | Masks arbitrary text snippets and updates the local session vault. |
| `restore_text` | Resolves placeholders in text back to original values from the session vault. |
| `scan_directory` | Audits a directory for leaked keys/PII and returns only asterisk-redacted previews (`sk-p****ABCD`). |

#### Try on Glama MCP Directory & Inspector
You can also inspect MaskVault on the [Glama MCP Server Directory](https://glama.ai/mcp/servers/pstar-git/maskvault) before installing it locally:
- Browse all built-in MCP tools (`safe_read_file`, `safe_write_restored_file`, `mask_text`, `restore_text`, `scan_directory`) and check its quality score.
- Test the server online with [Glama MCP Inspector](https://glama.ai/mcp/inspector).

<a href="https://glama.ai/mcp/servers/pstar-git/maskvault">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/pstar-git/maskvault/badge" alt="MaskVault MCP server" />
</a>

---

## High-Precision Detection (Low False Positives)

MaskVault pairs curated patterns with mathematical validators so ordinary order IDs or software version strings (`v1.2.3.4`) are not misclassified:

| Category | Tag | Validation / Scope |
| :--- | :--- | :--- |
| Custom Dictionary | `[TERM_n]` / custom | Highest priority, independent numbering per custom label (`[PERSON_1]`, `[PROJECT_1]`) |
| DB Connection Strings | `[CONN_n]` | `postgresql://`, `mysql://`, `mongodb+srv://`, `redis://`, `amqp://`, `mssql://` |
| Secrets & Credentials | `[SECRET_n]` | OpenAI, Anthropic, Stripe, GitHub, GitLab, AWS, Slack, Google, npm, HF tokens, JWT, Bearer, PEM private keys, `.env` passwords |
| National ID / SSN | `[ID_n]` | China 18-digit Resident ID (**GB 11643-1999 check digit**) & US SSN |
| Bank / Payment Cards | `[CARD_n]` | Visa / Mastercard / UnionPay / Amex (**Luhn checksum validated**) |
| Business Reg Code | `[USCC_n]` | China 18-char Unified Social Credit Code (**GB 32100-2015 check digit**) |
| Phone Numbers | `[PHONE_n]` | China mobile (`+86` / spaced) & international/US formats |
| Email Addresses | `[EMAIL_n]` | Standard RFC-style email addresses |
| IP Addresses | `[IP_n]` | Strict IPv4 (excludes `v1.2.3.4` versions) & IPv6 (excludes `HH:MM:SS`) |
| Organizations | `[ORG_n]` | Chinese enterprise, bank, hospital, law/accounting firm suffixes |
| Financial Amounts | `[AMOUNT_n]` | `¥`, `$`, `€`, `£`, `RMB`, `USD`, `万元`, `亿元` |

---

## Quick Start (Local Development)

```bash
git clone https://github.com/pstar-git/maskvault.git
cd maskvault
npm install

# Run Web Workbench locally
npm run dev

# Build both Web bundle (dist/) and CLI/MCP server (dist-cli/)
npm run build

# Run full unit + CLI + MCP integration test suite
npm test

# Optionally link `maskvault` globally on your machine
npm link
maskvault --help
```

---

## Verifiable Zero-Upload Privacy

1. **Audit with DevTools**: Press `F12` → Network tab → Clear → Mask or restore any document. You will observe **0 outbound payload requests**.
2. **Airplane Mode Test**: Once the Web Workbench loads, disconnect Wi-Fi completely — masking, file sanitization, and restoration keep running identically.
3. **Strict MCP Root Sandboxing**: `maskvault mcp --root <dir>` blocks path traversal outside the configured workspace root.

---

## License

Released under the [MIT License](./LICENSE).

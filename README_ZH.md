# MaskVault（隐盾）

**开源本地 AI 隐私防火墙 — Web 工作台 + Unix CLI 管道 + CI 密钥漏扫门禁 + 零依赖本地 MCP Server。**

[![CI](https://github.com/pstar-git/maskvault/actions/workflows/ci.yml/badge.svg)](https://github.com/pstar-git/maskvault/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/maskvault?color=111111)](https://www.npmjs.com/package/maskvault)
[![License: MIT](https://img.shields.io/badge/License-MIT-111111.svg)](LICENSE)
[![Zero Upload](https://img.shields.io/badge/Privacy-0上传_纯本地运行-346538.svg)](#离线零上传可自证)
[![MCP Ready](https://img.shields.io/badge/MCP-本地隐私防火墙-1F6C9F.svg)](#3-本地-mcp-隐私防火墙服务端零外部依赖)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-pstar-git-maskvault-04a548c4/badge.svg)](https://www.tensorblock.co/mcp/servers/github-pstar-git-maskvault-04a548c4)

**[在线 Web 工作台体验（0 上传断网可用）](https://pstar-git.github.io/maskvault/)** · **[npm 官方包](https://www.npmjs.com/package/maskvault)** · **[English README](./README.md)**

---

## 实机效果预览

![MaskVault 实时本地脱敏工作台](./docs/assets/demo-mask-workbench.png)

<details>
<summary>展开查看更多实机截图：AI 回复一键还原 &amp; CLI / MCP 接入面板</summary>

#### AI 回复一键精准还原
![MaskVault AI 回复一键还原](./docs/assets/demo-one-click-restore.png)

#### CLI 管道与零依赖 MCP 隐私防火墙
![MaskVault CLI 与 MCP 接入指南](./docs/assets/demo-cli-mcp-quickstart.png)

</details>

---

## 为什么做 MaskVault？

当你把合同、财务/HR 表格、`.env` 配置或生产报错日志交给 ChatGPT、Claude、DeepSeek、Kimi 或 AI 编程工具（Claude Code / Cursor / OpenCode）时，往往面临两难：
1. 手动打码效率极低，拿到 AI 回复后还要逐条对照改回真名/真数字；
2. 用在线云端脱敏网站，相当于先把机密交给未知第三方服务器，本末倒置。

**MaskVault 用同一套零依赖 TypeScript 内核，同时覆盖浏览器、终端与 AI Agent 三种核心形态：**

```mermaid
flowchart LR
  A["本地敏感合同 / 日志 / .env / CSV"] --> B["MaskVault 本地引擎<br/>(国标/Luhn校验 + 密钥识别 + 自定义词典)"]
  B -->|"一致性占位符<br/>[SECRET_1], [ORG_1], [CARD_1]"| C["云端大模型 / AI Coding Agent<br/>(Claude Code, Cursor, DeepSeek, ChatGPT)"]
  B -.->|"敏感真值严守本地"| V["本地会话保险箱<br/>(浏览器内存或 0600 JSON)"]
  C -->|"含占位符的 AI 回复"| R["MaskVault 还原引擎<br/>(Web / CLI / MCP 本地直写磁盘)"]
  V -.-> R
  R --> D["本地还原最终成品<br/>(真实密钥全程未触碰云端)"]
```

---

## 三合一核心能力

### 1. 浏览器 Web 工作台（100% 纯前端，断网可用）
- **实时双栏高亮审阅**：支持可还原一致性占位符（`[TAG_1]` / `{{TAG_1}}` / `<TAG_1>`）与不可逆星号掩码。
- **AI 回复一键还原**：自动兼容大模型误改占位符大小写或括号格式的情况。
- **本地文件全量脱敏**：直接拖入 `.csv`、`.json`、`.log`、`.env`、`.md`、`.sql` 本地处理并导出，无行数限制、0 字节上传。
- **防窥映射保险箱**：默认高斯模糊遮挡原始敏感值，支持 Vault JSON 导出/导入，完整中英双语切换。

### 2. 终端 CLI 管道与 CI 密钥门禁
免安装一行即用（`npx maskvault`，仅 24KB 零依赖），或全局安装（`npm i -g maskvault`）：
```bash
# 管道式脱敏生产日志并持久化本地映射表
cat prod.log | npx maskvault mask --vault ./session.vault.json --preset developer

# 一键还原 AI 给出的排错报告或修订合同
npx maskvault restore ai-reply.md --vault ./session.vault.json --out final.md

# 自定义敏感词并按标签独立编号（[PERSON_1], [PROJECT_1]）
npx maskvault mask contract.txt --vault ./deal.vault.json --term "林致远:PERSON" --term "北极星项目:PROJECT"

# 目录级密钥与 PII 漏扫（CI / git pre-commit 命中直接以状态码 2 阻断，且仅输出星号预览）
npx maskvault scan ./src --preset developer --fail-on-hit
```

### 3. 本地 MCP 隐私防火墙服务端（零外部依赖）
专为 **Claude Code、Cursor、Windsurf、OpenCode、Antigravity** 打造：AI 编程助手读取敏感文件时自动通过本地脱敏网关；当 AI 生成修订后的配置或合同时，调用 `safe_write_restored_file` **直接在你的本机磁盘上还原写入真实值，不把真实密钥回显给大模型**，真正实现“真实机密一次不进云端上下文”！

MCP 配置示例（`claude_desktop_config.json` / `.cursor/mcp.json`）：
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

#### 内置 5 个 MCP 隐私防火墙工具
| 工具名 | 作用 |
| :--- | :--- |
| `safe_read_file` | 读取工作区内的本地文件并在进入 LLM 前自动脱敏，原值锁入本地 Vault |
| `safe_write_restored_file` | 将 AI 输出的含占位符内容**本地还原并直接写盘**，仅向 AI 返回还原数量摘要（不回显真值） |
| `mask_text` | 对任意文本执行一致性占位符脱敏 |
| `restore_text` | 按本地会话 Vault 将占位符还原为原始值 |
| `scan_directory` | 审计项目目录中的密钥与 PII 泄露，仅返回星号打码后的位置摘要 |

---

## 高精度低误报识别（11 大类）

引入多项数学与国标校验算法，避免把普通订单号或版本号（`v1.2.3.4`）误判为敏感信息：
- **自定义词典**：最高优先级，支持按自定义标签独立从 1 开始编号
- **数据库连接串**：`postgresql://`、`mysql://`、`mongodb+srv://`、`redis://`、`amqp://`、`mssql://`
- **密钥与凭据**：OpenAI / Anthropic / Stripe / GitHub / GitLab / AWS / Slack / Google / npm / HF Token、JWT、Bearer、PEM 私钥块、`.env` 密码键值
- **证件号**：中国 18 位居民身份证（**严格校验 GB 11643-1999 校验码**）与美国 SSN
- **银行卡号**：Visa / Mastercard / 银联 / Amex（**严格通过 Luhn 算法校验**）
- **企业信用代码**：中国 18 位统一社会信用代码（**严格校验 GB 32100-2015 校验位**）
- **联系方式 / 网络 / 实体 / 金额**：国内外手机号、邮箱、IPv4/IPv6、中文企业与机构全称、多币种金额

---

## 本地运行与测试

```bash
git clone https://github.com/pstar-git/maskvault.git
cd maskvault
npm install

# 启动 Web 工作台开发预览
npm run dev

# 同时构建 Web 静态产物 (dist/) 与 CLI/MCP 服务端 (dist-cli/)
npm run build

# 运行全套单测 + CLI 管道 + MCP 服务端端到端测试
npm test

# 可选：全局链接 maskvault 命令
npm link
maskvault --help
```

---

## 离线零上传可自证

1. **浏览器 DevTools 验证**：按 `F12` 打开 Network 面板并清空，粘贴文本或拖入文件脱敏，全程 **0 条数据外发请求**。
2. **断网验证**：页面加载完毕后直接关闭 Wi-Fi，所有脱敏、还原与文件导出功能均正常运作。
3. **MCP 路径沙箱保护**：`maskvault mcp --root <dir>` 严格限制文件读写必须在指定工作区目录内，拦截任何越权路径穿越。

---

## 开源协议

基于 [MIT License](./LICENSE) 开源，欢迎 Star、Fork 与 PR。贡献指南请见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

- MCP 目录与在线调试：可在 [Glama MCP Server Directory](https://glama.ai/mcp/servers/pstar-git/maskvault) 查看工具列表与质量评分，或通过 [Glama MCP Inspector](https://glama.ai/mcp/inspector) 在线测试。

import type { EntityCategory, PresetId } from '../core/types.js';

export type Locale = 'zh' | 'en';

export interface DemoSample {
  id: PresetId;
  label: string;
  input: string;
  customTerms: { value: string; label?: string }[];
  simulatedAiReply: string;
}

export interface TranslationPack {
  brandName: string;
  brandSub: string;
  localBadge: string;
  ossBadge: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  tabs: {
    mask: string;
    restore: string;
    files: string;
  };
  presetsLabel: string;
  presets: Record<PresetId, string>;
  loadDemoBtn: string;
  cliMcpAnchorBtn: string;
  modePlaceholder: string;
  modeAsterisk: string;
  rulesToggle: string;
  categories: Record<EntityCategory, string>;
  customDictTitle: string;
  customDictPlaceholder: string;
  customLabelPlaceholder: string;
  addBtn: string;
  inputHeader: string;
  inputPlaceholder: string;
  outputHeader: string;
  outputEmpty: string;
  viewEdit: string;
  viewHighlight: string;
  copyMasked: string;
  copied: string;
  clearAll: string;
  sendToRestoreDemo: string;
  matchesFound: (n: number) => string;
  noMatches: string;
  restoreTitle: string;
  restoreSubtitle: string;
  restoreInputLabel: string;
  restoreInputPlaceholder: string;
  restoreOutputLabel: string;
  restoreOutputEmpty: string;
  simulateAiBtn: string;
  copyRestored: string;
  restoredCountBadge: (total: number, unique: number) => string;
  unmatchedWarning: (tokens: string[]) => string;
  vaultTitle: string;
  vaultEmpty: string;
  vaultReveal: string;
  vaultHide: string;
  vaultExportJson: string;
  vaultImportJson: string;
  vaultReset: string;
  colPlaceholder: string;
  colOriginal: string;
  colCategory: string;
  colHits: string;
  filesTitle: string;
  filesSubtitle: string;
  dropzoneTitle: string;
  dropzoneHint: string;
  downloadMaskedFile: string;
  fileProcessedStats: (fileName: string, hits: number, lines: number) => string;
  trustModalTitle: string;
  trustModalDesc: string;
  trustChecks: { title: string; detail: string }[];
  archEyebrow: string;
  archTitle: string;
  archCards: { badge: string; title: string; desc: string }[];
  devEyebrow: string;
  devTitle: string;
  devSubtitle: string;
  cliCardTitle: string;
  cliCardDesc: string;
  mcpCardTitle: string;
  mcpCardDesc: string;
  mcpToolsLabel: string;
  mcpTools: { name: string; desc: string }[];
  copyBtn: string;
  faqTitle: string;
  faqs: { q: string; a: string }[];
  footerNote: string;
  demos: Record<PresetId, DemoSample>;
}

export const TRANSLATIONS: Record<Locale, TranslationPack> = {
  zh: {
    brandName: 'MaskVault',
    brandSub: '开源本地 AI 隐私防火墙',
    localBadge: '0 上传 · 断网可用',
    ossBadge: 'MIT 开源 · CLI + MCP',
    heroEyebrow: 'OPEN SOURCE · WEB + CLI + MCP SERVER',
    heroTitle: '发给 AI 之前，先在本地一键脱敏与还原',
    heroSubtitle:
      '同一套零依赖 TypeScript 内核，同时驱动浏览器工作台、终端 CLI 管道、CI 密钥门禁扫描与本地 MCP 隐私防火墙——让 Claude Code、Cursor、DeepSeek 与 ChatGPT 永远触碰不到你的真实密钥与机密数据。',
    tabs: {
      mask: '01 文本脱敏',
      restore: '02 AI 回复还原',
      files: '03 本地文件脱敏',
    },
    presetsLabel: '场景预设',
    presets: {
      general: '综合办公 / 合同',
      developer: '研发 / 运维日志',
      finance: '财务 / HR 表格',
    },
    loadDemoBtn: '填入真实样例',
    cliMcpAnchorBtn: '接入 CLI & MCP Server',
    modePlaceholder: '可还原占位符',
    modeAsterisk: '星号掩码',
    rulesToggle: '识别规则与自定义词典',
    categories: {
      custom: '自定义敏感词',
      secret: '密钥 / Token / 密码',
      conn_str: '数据库连接串',
      id_card: '身份证 / SSN',
      bank_card: '银行卡号',
      phone: '手机号 / 电话',
      email: '电子邮箱',
      credit_code: '统一信用代码',
      ip: 'IP 地址',
      org: '企业 / 机构名',
      amount: '金额 / 薪资',
    },
    customDictTitle: '自定义词典（姓名、项目代号、内部服务名，无数量限制）',
    customDictPlaceholder: '输入要替换的词，例如：林致远 或 北极星项目',
    customLabelPlaceholder: '标签（可选，如 PERSON）',
    addBtn: '添加',
    inputHeader: '原始文本 · 仅留本地内存',
    inputPlaceholder:
      '粘贴合同条款、客户邮件、报错日志、.env 配置或 CSV 数据……\n系统将在本地实时识别并高亮敏感信息。',
    outputHeader: '脱敏结果 · 可安全发给 AI',
    outputEmpty: '在左侧输入或点击「填入真实样例」即可立即查看脱敏效果。',
    viewEdit: '编辑模式',
    viewHighlight: '高亮审阅',
    copyMasked: '复制脱敏文本',
    copied: '已复制',
    clearAll: '清空',
    sendToRestoreDemo: '去体验一键还原',
    matchesFound: (n) => `已拦截 ${n} 处敏感信息`,
    noMatches: '暂未检测到敏感信息',
    restoreTitle: '粘贴 AI 回复，一键还原真实数据',
    restoreSubtitle:
      '将 ChatGPT、DeepSeek、Claude 或 Kimi 返回的含占位符回答贴在左侧，系统自动按下方本地映射保险箱还原为原始信息。',
    restoreInputLabel: 'AI 返回的含占位符内容',
    restoreInputPlaceholder: '粘贴 AI 生成的修订合同、排查方案或分析总结……',
    restoreOutputLabel: '还原后的最终可用版本',
    restoreOutputEmpty: '贴入含占位符的 AI 回复后，此处将自动输出完整还原文本。',
    simulateAiBtn: '填入模拟 AI 回复',
    copyRestored: '复制还原结果',
    restoredCountBadge: (total, unique) => `已精准还原 ${total} 处（涉及 ${unique} 项实体）`,
    unmatchedWarning: (tokens) =>
      `有 ${tokens.length} 个占位符未在当前映射表中找到：${tokens.join(', ')}`,
    vaultTitle: '本地映射保险箱（仅存在于当前浏览器内存）',
    vaultEmpty: '当前尚未生成映射记录。脱敏文本后，占位符与原始值的对应关系将在此显示。',
    vaultReveal: '显示原值',
    vaultHide: '遮挡防窥',
    vaultExportJson: '导出 JSON',
    vaultImportJson: '导入 JSON',
    vaultReset: '销毁映射',
    colPlaceholder: '占位符',
    colOriginal: '原始敏感值',
    colCategory: '类型',
    colHits: '出现次数',
    filesTitle: '本地文件全量脱敏（零上传 · 无行数限制）',
    filesSubtitle:
      '支持 .txt / .md / .csv / .json / .log / .env / .yaml / .sql 等纯文本文件。所有读取、脱敏与导出均在浏览器本地完成。',
    dropzoneTitle: '点击选择文件，或将文件拖放到此处',
    dropzoneHint: '单文件建议 10MB 以内 · 同步写入当前本地映射保险箱以便后续还原',
    downloadMaskedFile: '导出完整脱敏文件',
    fileProcessedStats: (name, hits, lines) =>
      `文件「${name}」（共 ${lines} 行）处理完成，累计脱敏 ${hits} 处敏感信息`,
    trustModalTitle: '零上传 · 离线可验证声明',
    trustModalDesc:
      '安全与隐私工具绝不能只靠口头承诺。MaskVault 所有规则引擎、国标/Luhn 校验算法与映射表均在本地运行，您可以随时用以下方式验证：',
    trustChecks: [
      {
        title: '1. 打开 F12 Network 面板核验零外发',
        detail: '清空网络日志后粘贴文本或拖入文件脱敏，全程 0 条数据外发请求。',
      },
      {
        title: '2. 断开网络依然完整运行',
        detail: '页面加载后可直接断网或开启飞行模式，文本脱敏、文件处理与还原完全不受影响。',
      },
      {
        title: '3. MIT 完全开源，代码逐行可审计',
        detail: 'Web 工作台、CLI 工具与本地 MCP Server 共享同一套零外部依赖的 TypeScript 核心引擎。',
      },
    ],
    archEyebrow: 'THREE SURFACES · ONE ZERO-DEPENDENCY ENGINE',
    archTitle: '为什么普通正则打码不够？三合一架构补齐 AI 时代隐私闭环',
    archCards: [
      {
        badge: 'SURFACE 01 · WEB',
        title: '高精本地工作台 + 一键还原',
        desc: '身份证 GB 11643 校验、银行卡 Luhn 校验与统一信用代码校验大幅压低误报；同实体共用同一编号，拿到 AI 回复后秒级还原。',
      },
      {
        badge: 'SURFACE 02 · CLI',
        title: '终端管道 & CI 密钥漏扫门禁',
        desc: '支持 stdin/stdout 流式脱敏还原（cat prod.log | maskvault mask）与目录级密钥/PII 漏扫（--fail-on-hit 直接拦截 CI 提交）。',
      },
      {
        badge: 'SURFACE 03 · MCP',
        title: 'AI Agent 透明隐私防火墙',
        desc: '零依赖 Stdio MCP Server：AI 读文件自动脱敏，写文件时本地透明还原落盘，真实密钥从头到尾不进入云端大模型上下文！',
      },
    ],
    devEyebrow: 'CLI & MCP SERVER QUICKSTART',
    devTitle: '30 秒接入你的终端、CI 与 AI 编程工具',
    devSubtitle:
      '专为 Claude Code、Cursor、Windsurf、OpenCode 与终端工作流设计，零云端 API、零外部运行时依赖。',
    cliCardTitle: 'CLI 命令行管道与目录漏扫',
    cliCardDesc: '直接对日志文件脱敏、保存本地 Vault、还原 AI 回复，或在 CI/pre-commit 中做密钥门禁检查：',
    mcpCardTitle: 'MCP Server 配置（Claude Code / Cursor / Windsurf）',
    mcpCardDesc: '加入你的 MCP 配置文件后，AI 即可通过隐私防火墙安全读取 `.env`/日志并在写盘时自动本地还原：',
    mcpToolsLabel: '内置 5 个隐私防火墙 MCP 工具',
    mcpTools: [
      { name: 'safe_read_file', desc: '读取本地文件并在进入 LLM 前自动脱敏，原值锁入本地 Vault' },
      { name: 'safe_write_restored_file', desc: '将 AI 生成的含占位符内容本地还原并直接写盘，不向 LLM 回显真值' },
      { name: 'mask_text', desc: '对任意片段执行一致性占位符脱敏' },
      { name: 'restore_text', desc: '按本地会话 Vault 将占位符还原为原始值' },
      { name: 'scan_directory', desc: '审计项目目录中的密钥与 PII 泄露，仅向 AI 返回星号打码摘要' },
    ],
    copyBtn: '复制',
    faqTitle: '常见问题',
    faqs: [
      {
        q: 'safe_write_restored_file 为什么能保证真实密钥一次都不发给大模型？',
        a: '完整闭环是：AI 调用 safe_read_file 读到含 [SECRET_1] 的配置 → AI 基于占位符修改并调用 safe_write_restored_file → MaskVault 在你的本机把 [SECRET_1] 替换回真值直接写入磁盘，只返回“已还原 1 处并写盘成功”给 AI。敏感明文全程停留在本地。',
      },
      {
        q: '如果 AI 回复时改动了占位符大小写或括号格式，还能还原吗？',
        a: '可以。还原引擎自动兼容大小写变化以及 [TAG_1]、{{TAG_1}}、<TAG_1> 三种定界符格式。',
      },
      {
        q: '为什么不会把普通订单号或版本号误判成银行卡或 IP？',
        a: '银行卡强制通过 Luhn 校验，中国 18 位身份证校验 GB 11643 校验码，统一社会信用代码校验 GB 32100 校验位，v1.2.3.4 等版本号也会被 IP 规则自动排除。',
      },
      {
        q: '开源协议是什么？个人与企业可以免费使用吗？',
        a: 'MaskVault 采用宽松的 MIT 开源协议，个人、团队与企业均可免费部署、二次开发及集成到内部工作流中。',
      },
    ],
    footerNote: 'MaskVault · MIT Open Source · Local-First AI Privacy Firewall · 0 Telemetry',
    demos: {
      general: {
        id: 'general',
        label: '合同与客户邮件',
        customTerms: [
          { value: '林致远', label: 'PERSON' },
          { value: '北极星项目', label: 'PROJECT' },
        ],
        input: `主题：关于「北极星项目」技术服务合同修订意见

甲方：星辰智造科技有限公司（统一社会信用代码：91310000775785552L）
乙方：海川数科信息技术有限公司

林致远总您好：
请帮我审阅以下关键条款，确认是否存在付款和违约风险：
1. 合同总金额为 ¥286,000.00，首付款 100,000元 需于签约后 5 个工作日内汇入乙方指定账户 6222021001123456789。
2. 项目主责人林致远（身份证号 11010519491231002X，手机 13812345678，邮箱 zhiyuan.lin@starforge.cn）需在验收单上签字确认。
3. 测试环境授权白名单 IP 为 203.0.113.45，请勿对第三方公开「北极星项目」接口文档。`,
        simulatedAiReply: `以下为针对「[PROJECT_1]」合同关键条款的审阅建议：

1. 付款与验收绑定建议：建议明确向 [ORG_2] 支付的 [AMOUNT_1]（含首付款 [AMOUNT_2]，收款账户 [CARD_1]）需附带阶段性交付清单，避免预付款比例过高且无违约退还机制。
2. 签字权与主体一致性：条款中指定 [PERSON_1]（证件号 [ID_1]，联系方式 [PHONE_1] / [EMAIL_1]）作为 [ORG_1] 验收签字人，建议补充“加盖甲方公章或授权代表签字均具同等效力”，防止人员变动导致验收阻塞。
3. 保密与网络边界：建议将测试白名单 [IP_1] 写入保密协议附件，明确双方在「[PROJECT_1]」终止后 15 日内销毁全部临时凭证。`,
      },
      developer: {
        id: 'developer',
        label: '报错日志与配置',
        customTerms: [{ value: 'order-billing-prod', label: 'SERVICE' }],
        input: `[2026-12-19 09:42:11] ERROR order-billing-prod - Payment webhook timeout
DATABASE_URL="postgresql://svc_billing:P@ssw0rdProd2026!@10.24.18.92:5432/billing_main"
OPENAI_API_KEY=sk-proj-AbCdEfGhIjKlMnOpQrStUvWxYz987654
GITHUB_TOKEN=ghp_7xK9mN2pQ4rS6tU8vW0xY1zA2bC3dE4fG5hI
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOTk4MSIsImV4cCI6MTc5OTk5OTk5OX0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
On-call alert sent to ops.lead@cloudmesh.io (phone: +86 13987654321) from node 192.168.40.15.`,
        simulatedAiReply: `根因排查建议（服务 [SERVICE_1]）：

1. 连接池耗尽排查：请检查 [CONN_1] 所在节点的连接超时与最大连接数配置，并核对来自 [IP_1] 的重试风暴是否占满连接池。
2. 密钥轮换提醒：日志中直接打印了环境变量 [SECRET_2]、[SECRET_3] 以及鉴权凭证 [SECRET_1]，建议立刻接入脱敏中间件，防止告警转发给 [EMAIL_1]（[PHONE_1]）时发生二次泄露。`,
      },
      finance: {
        id: 'finance',
        label: '财务与 HR 明细',
        customTerms: [
          { value: '陈思琪', label: 'EMP' },
          { value: '周明轩', label: 'EMP' },
        ],
        input: `姓名,所属公司,身份证号,银行卡号,手机号,邮箱,年终奖金
陈思琪,云帆数据科技有限公司,11010519491231002X,6222021001123456789,13600112233,siqi.chen@yunfan.cn,¥85,000.00
周明轩,云帆数据科技有限公司,310101199003077637,4532015112830366,13799887766,mingxuan.zhou@yunfan.cn,¥112,500.00`,
        simulatedAiReply: `薪资汇总核对完成（主体：[ORG_1]）：

- [EMP_1]（[EMAIL_1] / [PHONE_1]）：奖金 [AMOUNT_1]，对应打款卡号 [CARD_1]，证件 [ID_1] 格式校验无误。
- [EMP_2]（[EMAIL_2] / [PHONE_2]）：奖金 [AMOUNT_2]，对应打款卡号 [CARD_2]，建议按年终奖单独计税方式做税负对比。`,
      },
    },
  },
  en: {
    brandName: 'MaskVault',
    brandSub: 'Open-Source Local AI Privacy Firewall',
    localBadge: '0 Uploads · Works Offline',
    ossBadge: 'MIT · CLI + MCP',
    heroEyebrow: 'OPEN SOURCE · WEB + CLI + MCP SERVER',
    heroTitle: 'Local-first privacy firewall before anything hits an LLM',
    heroSubtitle:
      'One zero-dependency TypeScript core powering a browser workbench, Unix CLI pipeline, CI secret gate, and local MCP server — keeping real secrets, PII, and client data off cloud models while preserving deterministic one-click restoration.',
    tabs: {
      mask: '01 Mask Text',
      restore: '02 Restore AI Reply',
      files: '03 Local Files',
    },
    presetsLabel: 'Preset',
    presets: {
      general: 'General / Legal',
      developer: 'Dev / Logs & .env',
      finance: 'Finance / HR CSV',
    },
    loadDemoBtn: 'Load Realistic Sample',
    cliMcpAnchorBtn: 'CLI & MCP Setup',
    modePlaceholder: 'Reversible Tokens',
    modeAsterisk: 'Asterisk Mask',
    rulesToggle: 'Detection Rules & Custom Dictionary',
    categories: {
      custom: 'Custom Terms',
      secret: 'API Keys / Secrets / JWT',
      conn_str: 'DB Connection Strings',
      id_card: 'National ID / SSN',
      bank_card: 'Bank / Payment Cards',
      phone: 'Phone Numbers',
      email: 'Email Addresses',
      credit_code: 'Business Reg Code',
      ip: 'IP Addresses',
      org: 'Organizations',
      amount: 'Amounts / Salaries',
    },
    customDictTitle: 'Custom Dictionary (Client names, people, codenames — unlimited)',
    customDictPlaceholder: 'Add sensitive term, e.g. Project Northstar or Hannah Miller',
    customLabelPlaceholder: 'Tag (optional, e.g. PERSON)',
    addBtn: 'Add',
    inputHeader: 'Original Text · Local RAM',
    inputPlaceholder:
      'Paste contracts, emails, production logs, .env files, or CSV rows...\nSensitive entities are detected locally in real time.',
    outputHeader: 'Sanitized Output · Safe for AI',
    outputEmpty: 'Paste text on the left or click "Load Realistic Sample" to test immediately.',
    viewEdit: 'Edit',
    viewHighlight: 'Inspect',
    copyMasked: 'Copy Masked',
    copied: 'Copied',
    clearAll: 'Clear',
    sendToRestoreDemo: 'Try One-Click Restore',
    matchesFound: (n) => `${n} sensitive items masked`,
    noMatches: 'No sensitive entities detected yet',
    restoreTitle: 'Paste AI Response & Restore Original Values',
    restoreSubtitle:
      'Paste the response from ChatGPT, Claude, or DeepSeek containing placeholders. MaskVault resolves them back using your in-memory local vault.',
    restoreInputLabel: 'AI Output with Placeholders',
    restoreInputPlaceholder: 'Paste the AI-revised contract, debug plan, or summary here...',
    restoreOutputLabel: 'Restored Final Output',
    restoreOutputEmpty: 'Restored text with original entities will appear here immediately.',
    simulateAiBtn: 'Load Simulated AI Reply',
    copyRestored: 'Copy Restored',
    restoredCountBadge: (total, unique) =>
      `Restored ${total} occurrences (${unique} unique entities)`,
    unmatchedWarning: (tokens) =>
      `${tokens.length} placeholder(s) not found in current vault: ${tokens.join(', ')}`,
    vaultTitle: 'Local Session Mapping Vault (In-Memory Only)',
    vaultEmpty:
      'No active mappings yet. Once you mask text, placeholder-to-original pairs appear here.',
    vaultReveal: 'Reveal Values',
    vaultHide: 'Blur Values',
    vaultExportJson: 'Export JSON',
    vaultImportJson: 'Import JSON',
    vaultReset: 'Wipe Vault',
    colPlaceholder: 'Token',
    colOriginal: 'Original Value',
    colCategory: 'Category',
    colHits: 'Hits',
    filesTitle: 'Zero-Upload Local File Sanitizer (Unlimited Lines)',
    filesSubtitle:
      'Drop .txt, .md, .csv, .json, .log, .env, .yaml, or .sql files. Processed locally via browser FileReader — zero bytes leave your machine.',
    dropzoneTitle: 'Click to choose a file, or drag & drop here',
    dropzoneHint: 'Recommended up to 10MB · Automatically syncs with your local session vault',
    downloadMaskedFile: 'Download Full Masked File',
    fileProcessedStats: (name, hits, lines) =>
      `Processed "${name}" (${lines} lines) — ${hits} sensitive items masked`,
    trustModalTitle: 'Zero-Upload · Independently Verifiable',
    trustModalDesc:
      'Never trust a privacy claim on faith. Every checksum validator (Luhn, GB 11643, GB 32100, secret scanner) and mapping table runs locally inside your browser:',
    trustChecks: [
      {
        title: '1. Audit via DevTools Network Tab',
        detail: 'Press F12, open the Network tab, clear logs, and mask/restore any text or file — observe 0 outbound payload requests.',
      },
      {
        title: '2. Works Completely Offline',
        detail: 'Once loaded, switch to Airplane Mode. Masking, restoration, and file export keep working seamlessly.',
      },
      {
        title: '3. 100% MIT Open Source',
        detail: 'Web UI, CLI pipeline, and MCP server all share the same clean, auditable, zero-dependency TypeScript core.',
      },
    ],
    archEyebrow: 'THREE SURFACES · ONE ZERO-DEPENDENCY ENGINE',
    archTitle: 'One local privacy kernel for Browser, Terminal, and AI Coding Agents',
    archCards: [
      {
        badge: 'SURFACE 01 · WEB',
        title: 'Zero-Upload Workbench & Restore',
        desc: 'Checksum-validated IDs, Luhn cards, and provider secret rules minimize false positives while deterministic tokens keep LLM context intact.',
      },
      {
        badge: 'SURFACE 02 · CLI',
        title: 'Unix Pipe & CI Secret Gate',
        desc: 'Stream logs through stdin/stdout (`cat prod.log | maskvault mask`) or run `maskvault scan --fail-on-hit` inside CI & git pre-commit hooks.',
      },
      {
        badge: 'SURFACE 03 · MCP',
        title: 'Agent-Native Privacy Firewall',
        desc: 'Zero-dependency Stdio MCP server lets AI read sanitized files and write locally rehydrated output directly to disk — secrets never enter cloud context.',
      },
    ],
    devEyebrow: 'CLI & MCP SERVER QUICKSTART',
    devTitle: 'Wire into your terminal, CI, or AI coding agent in 30 seconds',
    devSubtitle:
      'Built for Claude Code, Cursor, Windsurf, OpenCode, and Unix pipelines. Zero cloud APIs and zero runtime dependencies.',
    cliCardTitle: 'CLI Pipeline & Directory Secret Scanner',
    cliCardDesc: 'Mask logs on the fly, restore AI replies from a local vault, or block secret leaks in CI:',
    mcpCardTitle: 'MCP Server Config (Claude Code / Cursor / Windsurf)',
    mcpCardDesc: 'Add to your MCP config so agents read sensitive files safely and restore placeholders directly on disk:',
    mcpToolsLabel: '5 Built-in Privacy Firewall MCP Tools',
    mcpTools: [
      { name: 'safe_read_file', desc: 'Read local files through the firewall; real secrets stay locked in local vault' },
      { name: 'safe_write_restored_file', desc: 'Rehydrate AI placeholders locally directly to disk without echoing real secrets back to LLM' },
      { name: 'mask_text', desc: 'Sanitize arbitrary text snippets with deterministic tokens' },
      { name: 'restore_text', desc: 'Resolve placeholders back to original values from the local session vault' },
      { name: 'scan_directory', desc: 'Audit directories for leaked keys/PII and return only asterisk-redacted previews' },
    ],
    copyBtn: 'Copy',
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'How does safe_write_restored_file keep real secrets out of LLM context completely?',
        a: 'The agent calls safe_read_file and only ever sees [SECRET_1]. When it produces an updated config or contract and calls safe_write_restored_file, MaskVault swaps [SECRET_1] back to the real value directly on your local disk and only returns a metadata summary to the LLM.',
      },
      {
        q: 'What if an LLM changes placeholder casing or brackets?',
        a: 'The restore engine automatically handles case differences and all three delimiter formats ([TAG_1], {{TAG_1}}, <TAG_1>).',
      },
      {
        q: 'How does MaskVault avoid false positives on regular numbers?',
        a: 'Payment cards must pass Luhn verification, China national IDs validate GB 11643 check digits, business codes validate GB 32100 checksums, and version strings like v1.2.3.4 are excluded from IP matching.',
      },
      {
        q: 'What license is MaskVault released under?',
        a: 'MIT License — 100% free and open source for personal, team, and commercial self-hosted workflows.',
      },
    ],
    footerNote: 'MaskVault · MIT Open Source · Local-First AI Privacy Firewall · 0 Telemetry',
    demos: {
      general: {
        id: 'general',
        label: 'MSA Contract & Email',
        customTerms: [
          { value: 'Hannah Miller', label: 'PERSON' },
          { value: 'Project Northstar', label: 'PROJECT' },
        ],
        input: `Subject: Review request for Project Northstar MSA

Hi Hannah Miller,
Please review the revised payment and liability clauses before we sign:
1. Total contract fee is $48,500.00 (initial deposit $15,000.00 due within 5 days to settlement card 4532 0151 1283 0366).
2. Authorized signatory: Hannah Miller (SSN 123-45-6789, phone +1 (415) 555-0192, email hannah.miller@northstar-labs.io).
3. Staging allowlist IP is 203.0.113.45 — restrict API spec access strictly to Project Northstar staff.`,
        simulatedAiReply: `Contract Review Summary for [PROJECT_1]:

1. Payment Milestone Protection: Tie the [AMOUNT_1] total fee (and [AMOUNT_2] deposit wired to [CARD_1]) to formal milestone sign-off criteria.
2. Signatory Authorization: Confirm whether [PERSON_1] ([EMAIL_1], [PHONE_1], ID [ID_1]) requires dual executive sign-off above $25k.
3. Access Revocation Clause: Require allowlisted endpoint [IP_1] to be revoked within 72 hours after [PROJECT_1] completion.`,
      },
      developer: {
        id: 'developer',
        label: 'Prod Logs & .env',
        customTerms: [{ value: 'checkout-api-prod', label: 'SERVICE' }],
        input: `[2026-12-19T09:42:11Z] ERROR checkout-api-prod - Webhook retry exhausted
DATABASE_URL=postgresql://billing_svc:S3cur3ProdPass!@10.24.18.92:5432/checkout
OPENAI_API_KEY=sk-proj-AbCdEfGhIjKlMnOpQrStUvWxYz987654
GITHUB_TOKEN=ghp_7xK9mN2pQ4rS6tU8vW0xY1zA2bC3dE4fG5hI
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOTk4MSIsImV4cCI6MTc5OTk5OTk5OX0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
PagerDuty escalated to oncall@cloudmesh.io (+1 (650) 555-0148) from node 192.168.40.15.`,
        simulatedAiReply: `Incident Triage for [SERVICE_1]:

1. Connection Pool Saturation: Inspect idle timeout and max connections on [CONN_1] and verify retry spikes originating from [IP_1].
2. Immediate Secret Rotation: Logs exposed [SECRET_2], [SECRET_3], and bearer token [SECRET_1]. Rotate immediately and notify [EMAIL_1] ([PHONE_1]).`,
      },
      finance: {
        id: 'finance',
        label: 'Payroll CSV',
        customTerms: [
          { value: 'Daniel Brooks', label: 'EMP' },
          { value: 'Maya Patel', label: 'EMP' },
        ],
        input: `employee,email,phone,ssn,payout_card,bonus
Daniel Brooks,d.brooks@finbridge.io,+1 (415) 555-0134,123-45-6789,4532015112830366,$18,500.00
Maya Patel,m.patel@finbridge.io,+1 (415) 555-0188,234-56-7890,6222021001123456789,$22,000.00`,
        simulatedAiReply: `Q4 Bonus Audit Complete:

- [EMP_1] ([EMAIL_1], [PHONE_1]): Bonus [AMOUNT_1] mapped to [CARD_1] (tax ID [ID_1] verified).
- [EMP_2] ([EMAIL_2], [PHONE_2]): Bonus [AMOUNT_2] mapped to [CARD_2] (tax ID [ID_2] verified).`,
      },
    },
  },
};

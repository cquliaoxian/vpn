# VPN 客户端资源

| 目录 | 内容 |
| --- | --- |
| [QuantumultX/Scripts](QuantumultX/Scripts) | 订阅解析器与脚本 |
| [QuantumultX/Rules](QuantumultX/Rules) | Quantumult X 分流规则 |
| [ClashVerge/Scripts](ClashVerge/Scripts) | Clash Verge 扩展脚本 |
| [ClashVerge/Rules](ClashVerge/Rules) | Clash Verge 规则集 |

## Quantumult X

在已有的 `[general]` 段替换解析器地址，保留一条有效设置。

```ini
resource_parser_url = https://raw.githubusercontent.com/cquliaoxian/vpn/main/QuantumultX/Scripts/QX-hosts-parser.js
```

使用含 hosts 的 Clash YAML 订阅，在节点资源中启用资源解析器并更新。检查节点服务器域名是否已替换，再移除对应的手动 alias。

本版本基于 [KOP-XIAO/QuantumultX](https://github.com/KOP-XIAO/QuantumultX/blob/master/Scripts/resource-parser.js)，增加 qxApplyNodeHosts 预处理。支持顶层 hosts 中的简单域名映射和 proxies 下单行花括号格式、显式指定 sni 或 servername 的节点。只替换 server，遇到循环映射保留原值。未涵盖所有 YAML 写法。本仓库不会自动同步上游。

公开仓库仅存放可共享资源，请勿提交订阅、密钥或包含凭据的完整配置。

Quantumult X build 921+ 收到未带 hosts 的 YToo AnyTLS 节点时，会以 Clash Verge 标识向原订阅重试一次。显式设置 UA 或 user-agent 时沿用用户选择。无需另行提供订阅地址。

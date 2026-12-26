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

本版本基于 [KOP-XIAO/QuantumultX](https://github.com/KOP-XIAO/QuantumultX/blob/master/Scripts/resource-parser.js)，增加 qxApplyNodeHosts 预处理。支持顶层 hosts 中的简单域名映射和 proxies 下单行花括号格式、显式指定 sni 或 servername 的节点。只替换 server，遇到循环映射保留原值。未涵盖所有 YAML 写法。自定义解析器保留本地改动，原作者版本作为独立镜像更新。

公开仓库仅存放可共享资源，请勿提交订阅、密钥或包含凭据的完整配置。

Quantumult X build 921+ 收到未带 hosts 的 YToo AnyTLS 节点时，会以 Clash Verge 标识向原订阅重试一次。显式设置 UA 或 user-agent 时沿用用户选择。无需另行提供订阅地址。

## 配置备份与镜像

| 路径 | 内容 |
| --- | --- |
| [QuantumultX/Configs/QuantumultX.conf](QuantumultX/Configs/QuantumultX.conf) | 公开版 Quantumult X 配置。导入时在设备上恢复订阅、节点和 MITM 证书 |
| [ClashVerge/Scripts/Global.js](ClashVerge/Scripts/Global.js) | Clash Verge 全局扩展脚本 |
| [Mirrors/Rules](Mirrors/Rules) | 分流规则，按上游站点、项目和原路径归档 |
| [Mirrors/Icons](Mirrors/Icons) | 策略组、规则、重写和配置图标 |
| [Mirrors/Rewrites](Mirrors/Rewrites) | Quantumult X 重写配置 |
| [Mirrors/Scripts](Mirrors/Scripts) | 任务脚本、上游解析器及重写引用的脚本 |
| [Mirrors/sources.json](Mirrors/sources.json) | 上游地址和相应的镜像路径 |

[同步工作流](.github/workflows/sync-vpn-mirrors.yml) 每周一北京时间 04:23 检查上游，也可在 Actions 中手动运行。它会保存成功下载的变更，下载失败时保留上次可用版本并在运行日志中报告。规则提供器和 Quantumult X 远程规则、重写的更新间隔为 604800 秒。

原配置中已注释的 Spotify 分流规则保留最近一次可用副本。该可选来源仍会定期检查，失败时记录警告。

// 应用此脚本前，需要在设置-配置目录-profiles.yaml文件中修改订阅的保存文件名为：日常订阅.yaml和AI订阅.yaml
// 且修改时应关闭clash verge 否则会被覆盖。然后更新两个订阅，生成日常订阅.yaml和AI订阅.yaml两个文件即可
// 在订阅页更新两个订阅，重新应用当前配置，以便 Clash Verge 复制最新文件。
// 删除后重新添加订阅会更换文件名，需对应修改这里。文件名不含订阅密钥。
function main(config) {
  // 直连例外优先于所有远程规则。下方两条网段例外保持注释。
  const directRules = [
    "PROCESS-NAME,ToDesk.exe,DIRECT",
    "DOMAIN,dns.cquliaoxian.top,DIRECT",
    "PROCESS-NAME,openvpn.exe,DIRECT",
    //"IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    //"IP-CIDR6,fd7a:115c:a1e0::/48,DIRECT,no-resolve"
  ];
  const files = {日常订阅:'日常订阅.yaml', AI订阅:'AI订阅.yaml'};
  const url = 'https://www.gstatic.com/generate_204';
  const dns = config.dns || {};
  const local = ['https://223.5.5.5/dns-query','https://223.6.6.6/dns-query'];
  // 全局脚本只能看到当前订阅。file 提供器导入另一机场的节点，不导入 hosts。
  // 每次重建都使用本次输入，不沿用旧机场的映射。
  const hosts = config.hosts;
  const mapped = hosts && typeof hosts === 'object' && !Array.isArray(hosts)
    ? Object.keys(hosts) : [];
  if (!mapped.length) delete config.hosts;
  const domains = [...new Set(mapped.concat(...mapped.map(k => hosts[k]))
    .filter(x => typeof x === 'string' && /^[a-z0-9.-]+$/i.test(x) && /[a-z]/i.test(x)))];
  // 普通节点直接用独立国内 DoH。仅显式映射的入口通过本地解析器处理别名。
  const nodeDns = local.map(s => s+'#DIRECT');
  config.dns = Object.assign({},dns,{
    enable:true,ipv6:false,'use-hosts':mapped.length > 0,listen:'127.0.0.1:7874','enhanced-mode':'fake-ip',
    'default-nameserver':local, 'proxy-server-nameserver':nodeDns,
    'proxy-server-nameserver-policy':Object.fromEntries(mapped.map(d=>[d,['udp://127.0.0.1:7874']])),
    nameserver:['https://1.1.1.1/dns-query#自动选择','https://8.8.8.8/dns-query#自动选择'],
    'direct-nameserver':['https://dns.alidns.com/dns-query#DIRECT','https://doh.pub/dns-query#DIRECT'],
    'nameserver-policy':Object.fromEntries(['dns.cquliaoxian.top',...domains].map(d=>[d,local.map(s=>s+'#DIRECT')])),
    'fake-ip-filter':['dns.cquliaoxian.top',...domains,...(dns['fake-ip-filter']||[])],
    'respect-rules':false,'direct-nameserver-follow-policy':false,'prefer-h3':false,fallback:[]
  });
  config.proxies=[];
  config['proxy-providers']={};
  for(const name of ['AI订阅','日常订阅']){
    config['proxy-providers'][name]={type:'file',path:'./profiles/'+files[name],
      'exclude-filter':'流量|到期|获取|重置|剩余|官网|公告',override:{'additional-prefix':name+' | '},
      'health-check':{enable:true,url,interval:1200,lazy:true,timeout:5000}};
  }
  // 手机配置的选择组。去除自动选择和手动选择原有的相互引用。
  const select=(name,...proxies)=>({name,type:'select',proxies});
  const regions={香港:'香港|HKG|🇭🇰',台湾:'台湾|台灣|TWN|🇹🇼',新加坡:'新加坡|狮城|獅城|SGP|🇸🇬',日本:'日本|JPN|🇯🇵',美国:'美国|美國|USA|🇺🇸'};
  const areas=[...Object.keys(regions),'其它'];
  const common=['自动选择','手动选择',...areas,'DIRECT'];
  config['proxy-groups']=[
    select('自动选择',...areas,'手动选择','DIRECT'),
    select('AI','手动选择','自动选择',...areas,'DIRECT'),
    select('漏网之鱼','手动选择','自动选择',...areas,'DIRECT'),
    select('苹果服务','DIRECT',...common.slice(0,-1)),
    select('国际媒体','台湾',...common.filter(x=>x!=='台湾')),
    select('哔哩哔哩','DIRECT','香港','台湾'),
    select('全球直连','DIRECT','REJECT'),select('全球拦截','REJECT','DIRECT'),
    ...Object.keys(regions).map(name=>({name,type:'url-test',use:['日常订阅'],filter:regions[name],url,interval:1200,tolerance:50,lazy:true})),
    {name:'手动选择',type:'select',proxies:['AI节点'],use:['AI订阅'],'exclude-filter':regions.新加坡},
    {name:'其它',type:'select',use:['日常订阅'],'exclude-filter':Object.values(regions).join('|')},
    {name:'AI节点',type:'select',use:['AI订阅'],filter:regions.新加坡}
  ];
  // 与手机启用的 filter_remote 顺序及 force-policy 对齐，禁用的 Reject 不加载。
  const remote=[['ChinaMax','全球直连'],['规则修正','全球直连'],['广告终结者','全球拦截'],['苹果服务','苹果服务'],['微信直连','全球直连'],['AI主规则','AI'],['AI补充规则','AI'],['国际媒体','国际媒体'],['哔哩哔哩','哔哩哔哩'],['手动选择','手动选择'],['国内网站','DIRECT']];
  // 顺序与上方 remote 一致，直接更新 Mihomo 兼容源。
  const urls=[
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/ChinaMax/ChinaMax.list",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/ddgksf2013/Filter/master/Unbreak.list",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/Cats-Team/AdRules/main/adrules-mihomo.mrs",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/Apple/Apple.list",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Clash/WeChat/WeChat.yaml",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/reallinzc/Surge/main/AI.list",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/ddgksf2013.top/filter/Ai.yaml",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/ddgksf2013/Filter/master/Streaming.list",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/ddgksf2013/Filter/master/StreamingSE.list",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/ConnersHua/RuleGo/master/Surge/Ruleset/Proxy.list",
    "https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Rules/raw.githubusercontent.com/VirgilClyne/GetSomeFries/main/ruleset/ASN.China.yaml"
];
  config['rule-providers']={};
  const rules=remote.map(([name,policy],i)=>{
    config['rule-providers']['qx-'+name]={type:'http',behavior:i===2?'domain':'classical',format:i===2?'mrs':[4,6,10].includes(i)?'yaml':'text',url:urls[i],path:'./ruleset/native/'+i+'.rule',interval:604800};
    return 'RULE-SET,qx-'+name+','+policy;
  });
  config.rules=[...directRules,...rules,'DOMAIN,ad.12306.cn,DIRECT','DOMAIN,sdkapp.uve.weibo.com,DIRECT','DOMAIN-SUFFIX,ddgksf2013.top,自动选择',
    ...['10.0.0.0/8','127.0.0.0/8','172.16.0.0/12','192.168.0.0/16','224.0.0.0/24','182.254.116.0/24'].map(s=>'IP-CIDR,'+s+',DIRECT'),
    'GEOIP,CN,DIRECT','DOMAIN-KEYWORD,.,漏网之鱼','MATCH,漏网之鱼'];
  // 仅设置显示图标，保持组名和分流引用一致。
  const icons = {"自动选择":"Auto","手动选择":"Proxy","苹果服务":"Apple","AI":"ChatGPT","国际媒体":"ForeignMedia","哔哩哔哩":"bilibili","全球直连":"Direct","全球拦截":"Reject","漏网之鱼":"Final","香港":"Hong_Kong","台湾":"Taiwan","新加坡":"Singapore","日本":"Japan","美国":"United_States","其它":"Global","AI节点":"AI"};
  for (const group of config['proxy-groups']) {
    if (icons[group.name]) group.icon = 'https://raw.githubusercontent.com/cquliaoxian/vpn/main/Mirrors/Icons/raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/' + icons[group.name] + '.png';
  }
  return config;
}

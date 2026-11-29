/// <reference path="../../types/mihomo-config.d.ts" />
/// <reference path="../../types/mihomo-script.d.ts" />
/// <reference path="../../types/substore.d.ts" />

import MihomoConfig, { BuiltInProxyConfig, ProxyGroupConfig } from '../../types/mihomo-config'
import { dnsConfig, tunConfig, snifferConfig, ntpConfig, mihomoConfig, allRegionDefinitions, rules } from './lib/config'
import { regionGroupGenerator } from './lib/funcs'
import { serviceConfig } from '../../types/mihomo-script'
import {
  QURE_COLOR_Advertising,
  QURE_COLOR_Amazon,
  QURE_COLOR_ChatGPT,
  QURE_COLOR_Game,
  QURE_COLOR_Heart,
  QURE_COLOR_HKMTMedia,
  QURE_COLOR_JP,
  QURE_COLOR_Mouse,
  QURE_COLOR_Music_Enhance,
  QURE_COLOR_Proxy,
  QURE_COLOR_Streaming_CN,
  QURE_COLOR_StreamingCN,
} from './qure-icons'

type RuleStage = 'pre' | 'ads' | 'service' | 'region' | 'post'

interface FlexibleServiceConfig extends serviceConfig {
  /** 规则排序阶段，决定不同类别规则的先后顺序 */
  stage?: RuleStage
  /** 同阶段内的排序权重，数值越小越靠前，默认 100 */
  priority?: number
  /** 是否启用该业务，默认 true */
  enabled?: boolean
}

const STAGE_ORDER: Record<RuleStage, number> = {
  pre: 10,
  ads: 20,
  service: 30,
  region: 40,
  post: 50,
}

const services: FlexibleServiceConfig[] = [
  {
    key: 'ads',
    name: '广告拦截',
    stage: 'ads',
    priority: 10,
    icon: QURE_COLOR_Advertising,
    url: 'https://www.gstatic.com/generate_204',
    rules: ['GEOSITE,category-ads,广告拦截', 'RULE-SET,AWAvenue,广告拦截'],
    providers: [
      {
        key: 'AWAvenue',
        type: 'http',
        url: 'https://raw.githubusercontent.com/TG-Twilight/AWAvenue-Ads-Rule/main/Filters/AWAvenue-Ads-Rule-Clash.mrs',
        path: './ruleset/TG-Twilight/AWAvenue-Ads-Rule-Clash.mrs',
        format: 'mrs',
        behavior: 'domain',
      },
    ],
  },
  {
    key: 'dmca',
    name: 'DMCA审计',
    stage: 'service',
    priority: 10,
    icon: QURE_COLOR_Mouse,
    url: 'https://www.gstatic.com/generate_204',
    rules: ['RULE-SET,dmca,DMCA审计'],
    providers: [
      {
        key: 'dmca',
        type: 'http',
        url: 'https://github.com/QuixoticHeart/rule-set/raw/refs/heads/ruleset/meta/dmca.list',
        path: './ruleset/QuixoticHeart/dmca.list',
        format: 'text',
        behavior: 'classical',
      },
    ],
  },
  {
    key: 'openai',
    name: '国外AI',
    stage: 'service',
    priority: 20,
    icon: QURE_COLOR_ChatGPT,
    url: 'https://chat.openai.com/cdn-cgi/trace',
    rules: ['GEOSITE,category-ai-!cn,国外AI', 'GEOSITE,category-ai-chat-!cn,国外AI'],
  },
  {
    key: 'media-gc',
    name: '华语媒体',
    stage: 'service',
    priority: 30,
    icon: QURE_COLOR_HKMTMedia,
    url: 'https://viu.tv/',
    rules: ['RULE-SET,hk-media,华语媒体', 'RULE-SET,tw-media,华语媒体', 'RULE-SET,biliintl-media,华语媒体'],
    providers: [
      {
        key: 'hk-media',
        type: 'http',
        url: 'https://ruleset.skk.moe/Clash/non_ip/stream_hk.txt',
        path: './ruleset/ruleset.skk.moe/stream_hk.txt',
        format: 'text',
        behavior: 'classical',
      },
      {
        key: 'tw-media',
        type: 'http',
        url: 'https://ruleset.skk.moe/Clash/non_ip/stream_tw.txt',
        path: './ruleset/ruleset.skk.moe/stream_tw.txt',
        format: 'text',
        behavior: 'classical',
      },
      {
        key: 'biliintl-media',
        type: 'http',
        url: 'https://ruleset.skk.moe/Clash/non_ip/stream_biliintl.txt',
        path: './ruleset/ruleset.skk.moe/stream_biliintl.txt',
        format: 'text',
        behavior: 'classical',
      },
    ],
  },
  {
    key: 'entertainment',
    name: '海外娱乐',
    stage: 'service',
    priority: 40,
    icon: QURE_COLOR_Music_Enhance,
    url: 'https://www.youtube.com/s/desktop/494dd881/img/favicon.ico',
    rules: ['GEOSITE,category-entertainment,海外娱乐'],
  },
  {
    key: 'ecommerce',
    name: '海淘电商',
    stage: 'service',
    priority: 50,
    icon: QURE_COLOR_Amazon,
    url: 'https://www.gstatic.com/generate_204',
    rules: ['GEOSITE,category-ecommerce,海淘电商', 'GEOSITE,paypal,海淘电商'],
  },
  {
    key: 'communication',
    name: '国际社交',
    stage: 'service',
    priority: 60,
    icon: QURE_COLOR_Heart,
    url: 'https://www.gstatic.com/generate_204',
    rules: ['GEOSITE,category-communication,国际社交', 'GEOSITE,category-social-media-!cn,国际社交'],
  },
  {
    key: 'game',
    name: '游戏专线',
    stage: 'service',
    priority: 70,
    icon: QURE_COLOR_Game,
    url: 'https://www.gstatic.com/generate_204',
    rules: ['GEOSITE,category-game-accelerator-cn,直连', 'GEOSITE,category-games-!cn,游戏专线'],
  },
  {
    key: 'japan',
    name: '日本网站',
    stage: 'region',
    priority: 10,
    icon: QURE_COLOR_JP,
    url: 'https://www.gstatic.com/generate_204',
    rules: ['GEOSITE,category-bank-jp,日本网站', 'DOMAIN-SUFFIX,jp,日本网站', 'GEOIP,jp,日本网站,no-resolve'],
  },
  {
    key: 'china',
    name: '国内网站',
    stage: 'region',
    priority: 20,
    icon: QURE_COLOR_StreamingCN,
    url: 'https://www.gstatic.com/generate_204',
    rules: [
      'GEOSITE,cn,国内网站',
      'GEOSITE,geolocation-cn@cn,国内网站',
      'GEOSITE,apple@cn,国内网站',
      'GEOSITE,microsoft@cn,国内网站',
    ],
  },
  {
    key: 'fish',
    name: '漏网之鱼',
    stage: 'post',
    priority: 100,
    icon: QURE_COLOR_Streaming_CN,
    url: 'https://www.gstatic.com/generate_204',
    rules: ['MATCH,漏网之鱼'],
  },
]

function sortServicesForRules(list: FlexibleServiceConfig[]): FlexibleServiceConfig[] {
  return list
    .filter((svc) => svc.enabled !== false)
    .map((svc, idx) => ({ svc, idx }))
    .sort((a, b) => {
      const stageDiff = STAGE_ORDER[a.svc.stage ?? 'service'] - STAGE_ORDER[b.svc.stage ?? 'service']
      if (stageDiff !== 0) return stageDiff
      const prioDiff = (a.svc.priority ?? 100) - (b.svc.priority ?? 100)
      if (prioDiff !== 0) return prioDiff
      return a.idx - b.idx
    })
    .map((item) => item.svc)
}

/**
 * Mihomo 全局配置脚本
 *
 * 入口：main(config: MihomoConfig, profileName?: string): MihomoConfig
 * 构建产物：dist/mihomo-global-script.js / dist/mihomo-global-script.min.js
 */

function main(config: MihomoConfig, profileName?: string): MihomoConfig {
  // ============================================================
  // 在这里编写你的 Mihomo 配置处理逻辑
  // ============================================================
  if (config.dns?.['proxy-server-nameserver']) {
    dnsConfig['proxy-server-nameserver'] = config.dns?.['proxy-server-nameserver']
  }
  if (config.dns?.['proxy-server-nameserver-policy']) {
    dnsConfig['proxy-server-nameserver-policy'] = config.dns?.['proxy-server-nameserver-policy']
  }

  const proxies = config.proxies
  const baseRules = [...(rules ?? [])]

  config = mihomoConfig
  config.ntp = ntpConfig
  config.dns = dnsConfig
  config.tun = tunConfig
  config.sniffer = snifferConfig
  config['rule-providers'] = {}
  config.proxies = [
    {
      name: '直连',
      type: 'direct',
      udp: true,
      'routing-mark': 6655,
    } as BuiltInProxyConfig,
    {
      name: '拒绝',
      type: 'reject',
    } as BuiltInProxyConfig,
    ...(proxies as unknown as BuiltInProxyConfig[]),
  ]

  const regionGroups = regionGroupGenerator(proxies!, allRegionDefinitions).sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
  )
  const regionGroupNames = regionGroups.map((g) => g.name)

  const sortedServices = sortServicesForRules(services)
  const mergedRules: string[] = [...baseRules]

  const serviceGroups: ProxyGroupConfig[] = [
    {
      name: '默认节点',
      url: 'https://www.gstatic.com/generate_204',
      icon: QURE_COLOR_Proxy,
      type: 'select',
      proxies: [...regionGroupNames, '直连'],
      interval: 300,
      timeout: 3000,
      lazy: true,
      hidden: false,
    },
  ]

  sortedServices.forEach((svc) => {
    mergedRules.push(...svc.rules)

    if (Array.isArray(svc.providers)) {
      svc.providers.forEach((provider) => {
        config['rule-providers']![provider.key] = {
          interval: provider.interval ?? 86400,
          behavior: provider.behavior,
          format: provider.format,
          url: provider.url,
          path: provider.path,
          type: provider.type,
        }
      })
    }

    serviceGroups.push({
      name: svc.name,
      url: svc.url,
      icon: svc.icon,
      type: 'select',
      proxies: ['默认节点', ...regionGroupNames, '直连', '拒绝'],
      interval: 300,
      timeout: 3000,
      lazy: true,
      hidden: false,
    })
  })

  // 保证 MATCH 兜底规则始终位于 rules 末尾
  const matchRules = mergedRules.filter((r) => /^MATCH,/i.test(r.trim()))
  const nonMatchRules = mergedRules.filter((r) => !/^MATCH,/i.test(r.trim()))
  config.rules = [...nonMatchRules, ...matchRules]

  config['proxy-groups'] = [...serviceGroups, ...regionGroups]

  return config
}

globalThis.main = main

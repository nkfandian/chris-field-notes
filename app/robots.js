import {SITE_URL} from '@/lib/seo'

const AI_AND_SCRAPER_BOTS=[
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'CCBot',
  'Bytespider',
  'PerplexityBot',
  'Amazonbot',
  'Cohere-ai',
  'Diffbot',
  'ImagesiftBot',
  'Omgilibot',
  'FacebookBot',
  'Meta-ExternalAgent',
  'PetalBot',
  'Scrapy',
  'DataForSeoBot',
  'AhrefsBot',
  'SemrushBot',
  'DotBot',
  'MJ12bot'
]

export default function robots(){
  return {
    rules:[
      {
        userAgent:'*',
        allow:['/','/api/og'],
        disallow:['/studio/','/api/','/search','/feed.xml','/reset-password','/subscribe/confirm','/unsubscribe']
      },
      {
        userAgent:AI_AND_SCRAPER_BOTS,
        disallow:['/']
      }
    ],
    sitemap:`${SITE_URL}/sitemap.xml`,
    host:SITE_URL
  }
}

import {NextResponse} from 'next/server'

// 拦截 AI 语料抓取爬虫、商业 SEO 爬虫及常见批量抓站脚本工具（放行 Googlebot/Bingbot/Baiduspider/Applebot 及微信内嵌浏览器等正常访问）
const BLOCKED_BOT_RE=/GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-Web|anthropic-ai|CCBot|Bytespider|PerplexityBot|Amazonbot|Cohere-ai|Diffbot|ImagesiftBot|Omgilibot|Meta-ExternalAgent|Meta-ExternalFetcher|PetalBot|Scrapy|DataForSeoBot|SemrushBot|AhrefsBot|MJ12bot|DotBot|BLEXBot|TurnitinBot|python-requests|python-urllib|aiohttp|httpx|Go-http-client|Apache-HttpClient|okhttp|libwww-perl|\bcurl\/|\bwget\/|PhpCrawl|HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium/i

const WINDOW_MS=60_000
const GENERAL_LIMIT=90
const PAGINATION_OR_SEARCH_LIMIT=24
const MAX_BUCKETS=5000

const buckets=globalThis.__cfnEdgeRateBuckets||(globalThis.__cfnEdgeRateBuckets=new Map())

function getClientIp(req){
 const cf=req.headers.get('cf-connecting-ip')
 if(cf)return cf.trim()
 const xff=req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')
 if(xff)return xff.split(',')[0].trim()
 return req.headers.get('x-real-ip')?.trim()||'unknown'
}

function checkRate(key,limit,now){
 if(buckets.size>MAX_BUCKETS){
  for(const [k,v] of buckets){
   if(now-v.start>=WINDOW_MS)buckets.delete(k)
   if(buckets.size<=MAX_BUCKETS*0.7)break
  }
 }
 const entry=buckets.get(key)
 if(!entry||now-entry.start>=WINDOW_MS){
  buckets.set(key,{start:now,count:1})
  return true
 }
 entry.count+=1
 return entry.count<=limit
}

export function middleware(req){
 const {pathname,searchParams}=req.nextUrl

 if(pathname==='/feed.xml'){
  return new NextResponse('Not Found',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8','X-Robots-Tag':'noindex'}})
 }

 const ua=req.headers.get('user-agent')||''
 const isProtectedContent=/^\/(logs|weibo|books|trails|annual|search|newsletter)(\/|$)/.test(pathname)

 if(BLOCKED_BOT_RE.test(ua)||(isProtectedContent&&!ua.trim())){
  return new NextResponse('Forbidden',{
   status:403,
   headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=3600','X-Robots-Tag':'noindex, nofollow'}
  })
 }

 if(isProtectedContent){
  const ip=getClientIp(req)
  const now=Date.now()
  if(!checkRate(`gen:${ip}`,GENERAL_LIMIT,now)){
   return new NextResponse('访问过于频繁，请稍后再试。',{
    status:429,
    headers:{'Content-Type':'text/plain; charset=utf-8','Retry-After':'60'}
   })
  }
  const isPaginatedOrSearch=searchParams.has('page')||(pathname==='/search'&&searchParams.has('q'))
  if(isPaginatedOrSearch&&!checkRate(`page:${ip}`,PAGINATION_OR_SEARCH_LIMIT,now)){
   return new NextResponse('翻页或检索过于频繁，请稍后再试。',{
    status:429,
    headers:{'Content-Type':'text/plain; charset=utf-8','Retry-After':'60'}
   })
  }
 }

 return NextResponse.next()
}

export const config={
 matcher:[
  '/feed.xml',
  '/',
  '/about',
  '/logs/:path*',
  '/weibo/:path*',
  '/books/:path*',
  '/trails/:path*',
  '/annual/:path*',
  '/search/:path*',
  '/newsletter/:path*'
 ]
}

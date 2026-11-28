import 'server-only'
import {createServerClient} from '@supabase/ssr'
import {createClient as createSupabaseClient} from '@supabase/supabase-js'
import {cookies} from 'next/headers'

export async function createClient(){
 const store=await cookies()
 return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{cookies:{getAll(){return store.getAll()},setAll(items){try{items.forEach(({name,value,options})=>store.set(name,value,options))}catch{}}}})
}

// 仅用于服务端公开只读查询：优先使用服务端密钥（配合生产库收回 anon 表的 SELECT 权限，防止外部直接拿 ANON_KEY 批量拖库），且不调用 cookies() 以保持 ISR 缓存。
export function createPublicClient(){
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
 return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false}})
}

export const isConfigured=()=>Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&(process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY))

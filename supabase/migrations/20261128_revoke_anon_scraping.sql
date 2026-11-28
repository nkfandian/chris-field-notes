-- 防批量拖库加固：收回 anon（前端匿名公钥）对所有内容表及评论 RPC 的直接读取权限
-- 前提：Next.js 公开页面与公开 API 均已在服务端经 createPublicClient() 使用 SUPABASE_SERVICE_ROLE_KEY 读取；
-- 站长后台 (/studio) 登录态走 authenticated 角色 + is_site_admin() RLS，不受影响。

begin;

revoke all on table
  public.posts,
  public.weibos,
  public.books,
  public.trails,
  public.trail_items,
  public.site_content
from anon;

revoke execute on function public.get_public_comments(text) from anon;

commit;

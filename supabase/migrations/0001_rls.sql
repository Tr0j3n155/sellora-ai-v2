-- Row level security for Sellora AI v2.
-- Every workspace-scoped table is readable and writable only by members of that
-- workspace, and writes additionally require a role that holds the matching
-- permission. The API enforces the same matrix in src/lib/authz.ts; RLS is the
-- second line of defence for any client that talks to Postgres directly.
--
-- Apply with: supabase db push (or psql -f supabase/migrations/0001_rls.sql)

create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = target_workspace and m.user_id = auth.uid()
  );
$$;

create or replace function public.workspace_role_of(target_workspace uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select m.role::text from public.workspace_members m
  where m.workspace_id = target_workspace and m.user_id = auth.uid()
  limit 1;
$$;

create or replace function public.can_write_workspace(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.workspace_role_of(target_workspace) in ('owner', 'admin', 'editor'), false);
$$;

create or replace function public.can_manage_workspace(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.workspace_role_of(target_workspace) in ('owner', 'admin'), false);
$$;

alter table public.users enable row level security;
create policy users_self_read on public.users for select using (id = auth.uid());
create policy users_self_update on public.users for update using (id = auth.uid()) with check (id = auth.uid());

alter table public.workspaces enable row level security;
create policy workspaces_member_read on public.workspaces for select using (public.is_workspace_member(id));
create policy workspaces_admin_write on public.workspaces for update using (public.can_manage_workspace(id)) with check (public.can_manage_workspace(id));

alter table public.workspace_members enable row level security;
create policy members_read on public.workspace_members for select using (user_id = auth.uid() or public.is_workspace_member(workspace_id));
create policy members_admin_write on public.workspace_members for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id));

alter table public.invitations enable row level security;
create policy invitations_admin on public.invitations for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id));

alter table public.audit_events enable row level security;
create policy audit_admin_read on public.audit_events for select using (public.can_manage_workspace(workspace_id));

alter table public.webhook_events enable row level security;
create policy webhook_events_service_only on public.webhook_events for select using (public.can_manage_workspace(workspace_id));

alter table public.brands enable row level security;
create policy brands_member_read on public.brands for select using (public.is_workspace_member(workspace_id));
create policy brands_member_write on public.brands for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.business_profiles enable row level security;
create policy business_profiles_member_read on public.business_profiles for select using (public.is_workspace_member(workspace_id));
create policy business_profiles_member_write on public.business_profiles for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.social_accounts enable row level security;
create policy social_accounts_member_read on public.social_accounts for select using (public.is_workspace_member(workspace_id));
create policy social_accounts_member_write on public.social_accounts for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.ad_accounts enable row level security;
create policy ad_accounts_member_read on public.ad_accounts for select using (public.is_workspace_member(workspace_id));
create policy ad_accounts_member_write on public.ad_accounts for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.ad_campaigns enable row level security;
create policy ad_campaigns_member_read on public.ad_campaigns for select using (public.is_workspace_member(workspace_id));
create policy ad_campaigns_member_write on public.ad_campaigns for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.media_assets enable row level security;
create policy media_assets_member_read on public.media_assets for select using (public.is_workspace_member(workspace_id));
create policy media_assets_member_write on public.media_assets for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.content_items enable row level security;
create policy content_items_member_read on public.content_items for select using (public.is_workspace_member(workspace_id));
create policy content_items_member_write on public.content_items for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.content_destinations enable row level security;
create policy content_destinations_member_read on public.content_destinations for select using (public.is_workspace_member(workspace_id));
create policy content_destinations_member_write on public.content_destinations for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.publishing_results enable row level security;
create policy publishing_results_member_read on public.publishing_results for select using (public.is_workspace_member(workspace_id));
create policy publishing_results_member_write on public.publishing_results for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.customers enable row level security;
create policy customers_member_read on public.customers for select using (public.is_workspace_member(workspace_id));
create policy customers_member_write on public.customers for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.conversations enable row level security;
create policy conversations_member_read on public.conversations for select using (public.is_workspace_member(workspace_id));
create policy conversations_member_write on public.conversations for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.messages enable row level security;
create policy messages_member_read on public.messages for select using (public.is_workspace_member(workspace_id));
create policy messages_member_write on public.messages for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.products enable row level security;
create policy products_member_read on public.products for select using (public.is_workspace_member(workspace_id));
create policy products_member_write on public.products for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.product_variants enable row level security;
create policy product_variants_member_read on public.product_variants for select using (public.is_workspace_member(workspace_id));
create policy product_variants_member_write on public.product_variants for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.inventory enable row level security;
create policy inventory_member_read on public.inventory for select using (public.is_workspace_member(workspace_id));
create policy inventory_member_write on public.inventory for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.inventory_movements enable row level security;
create policy inventory_movements_member_read on public.inventory_movements for select using (public.is_workspace_member(workspace_id));
create policy inventory_movements_member_write on public.inventory_movements for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.orders enable row level security;
create policy orders_member_read on public.orders for select using (public.is_workspace_member(workspace_id));
create policy orders_member_write on public.orders for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.order_items enable row level security;
create policy order_items_member_read on public.order_items for select using (public.is_workspace_member(workspace_id));
create policy order_items_member_write on public.order_items for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.deals enable row level security;
create policy deals_member_read on public.deals for select using (public.is_workspace_member(workspace_id));
create policy deals_member_write on public.deals for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.automations enable row level security;
create policy automations_member_read on public.automations for select using (public.is_workspace_member(workspace_id));
create policy automations_member_write on public.automations for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.automation_runs enable row level security;
create policy automation_runs_member_read on public.automation_runs for select using (public.is_workspace_member(workspace_id));
create policy automation_runs_member_write on public.automation_runs for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.ai_tasks enable row level security;
create policy ai_tasks_member_read on public.ai_tasks for select using (public.is_workspace_member(workspace_id));
create policy ai_tasks_member_write on public.ai_tasks for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.ai_task_steps enable row level security;
create policy ai_task_steps_member_read on public.ai_task_steps for select using (public.is_workspace_member(workspace_id));
create policy ai_task_steps_member_write on public.ai_task_steps for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.ai_usage enable row level security;
create policy ai_usage_member_read on public.ai_usage for select using (public.is_workspace_member(workspace_id));
create policy ai_usage_member_write on public.ai_usage for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.approvals enable row level security;
create policy approvals_member_read on public.approvals for select using (public.is_workspace_member(workspace_id));
create policy approvals_member_write on public.approvals for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.notifications enable row level security;
create policy notifications_member_read on public.notifications for select using (public.is_workspace_member(workspace_id));
create policy notifications_member_write on public.notifications for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.jobs enable row level security;
create policy jobs_member_read on public.jobs for select using (public.is_workspace_member(workspace_id));
create policy jobs_member_write on public.jobs for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.metric_daily enable row level security;
create policy metric_daily_member_read on public.metric_daily for select using (public.is_workspace_member(workspace_id));
create policy metric_daily_member_write on public.metric_daily for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

alter table public.subscriptions enable row level security;
create policy subscriptions_member_read on public.subscriptions for select using (public.is_workspace_member(workspace_id));
create policy subscriptions_member_write on public.subscriptions for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id));

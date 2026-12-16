-- Local-only compatibility for the teacher editor. Never sent to a hosted database.
create policy "Local teacher submits assigned work" on public.demands
for update to authenticated
using (
  public.has_role(auth.uid(),'professor') and company_id=public.get_my_company_id()
  and status in ('pending','in_progress','revision_requested')
  and teacher_id in (select t.id from public.teachers t join public.profiles p
    on t.email=p.email and t.company_id=p.company_id where p.id=auth.uid())
)
with check (company_id=public.get_my_company_id() and status in ('pending','in_progress','revision_requested','submitted'));

create function public.local_limit_teacher_edits() returns trigger language plpgsql
set search_path='' as $$
begin
 if public.has_role(auth.uid(),'professor') and
   (to_jsonb(old)-array['content','updated_at','status']) is distinct from
   (to_jsonb(new)-array['content','updated_at','status']) then
   raise exception 'Somente conteúdo e entrega podem ser alterados pelo professor.';
 end if;
 return new;
end $$;
revoke execute on function public.local_limit_teacher_edits() from public, anon, authenticated;
create trigger local_teacher_fields before update on public.demands for each row execute function public.local_limit_teacher_edits();

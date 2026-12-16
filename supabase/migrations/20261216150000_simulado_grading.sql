-- New clients send a snapshot, so writes fail visibly if the migration is missing.
alter table public.simulado_results add column grading_rules jsonb;

create table public.simulado_result_history (
  id bigint generated always as identity primary key,
  company_id uuid not null,
  result_id uuid not null,
  changed_at timestamptz not null default now(),
  changed_by uuid,
  operation text not null,
  previous_result jsonb,
  current_result jsonb
);
alter table public.simulado_result_history enable row level security;
revoke all on public.simulado_result_history from anon, authenticated;
grant select on public.simulado_result_history to authenticated;
create policy "Review grading history" on public.simulado_result_history for select to authenticated
using (public.has_role(auth.uid(), 'super_admin') or
  (company_id = public.get_my_company_id() and
   (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'coordinator'))));

-- The result RLS controls who can write. The trigger also works for coordinators
-- who cannot directly edit the grades table.
create function public.sync_simulado_grade() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  school uuid;
  group_name text;
  exam_title text;
begin
  if tg_op = 'DELETE' then
    select company_id into school from public.simulados where id = old.simulado_id;
    if school is null then
      select company_id into school from public.students where id = old.student_id;
    end if;
    delete from public.grades where simulado_result_id = old.id;
    if school is not null then
      insert into public.simulado_result_history(company_id,result_id,changed_by,operation,previous_result)
      values (school,old.id,auth.uid(),tg_op,to_jsonb(old));
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and (old.id,old.student_id,old.simulado_id) is distinct from
                         (new.id,new.student_id,new.simulado_id) then
    raise exception 'Não é possível transferir um resultado.';
  end if;
  select s.company_id,s.title,coalesce(a.class_group,'') into school,exam_title,group_name
    from public.simulados s join public.students a on a.company_id = s.company_id
    where s.id = new.simulado_id and a.id = new.student_id;
  if school is null or new.score not between 0 and 100 or new.total_questions <= 0
    or new.correct_count < 0 or new.wrong_count < 0
    or new.correct_count + new.wrong_count > new.total_questions then
    raise exception 'Aluno ou resultado inválido.';
  end if;

  insert into public.grades(student_id,company_id,class_group,grade_type,score,max_score,
                             evaluation_name,simulado_result_id,recorded_by)
  values (new.student_id,school,group_name,'simulado',new.score / 10,10,exam_title,new.id,auth.uid())
  on conflict (simulado_result_id) where simulado_result_id is not null
  do update set score = excluded.score, max_score = 10, recorded_by = excluded.recorded_by,
    class_group = excluded.class_group, evaluation_name = excluded.evaluation_name,
    student_id = excluded.student_id, company_id = excluded.company_id, grade_type = 'simulado';

  insert into public.simulado_result_history(company_id,result_id,changed_by,operation,previous_result,current_result)
  values (school,new.id,auth.uid(),tg_op,case when tg_op = 'UPDATE' then to_jsonb(old) end,to_jsonb(new));
  return new;
end;
$$;
revoke execute on function public.sync_simulado_grade() from public, anon, authenticated;
create trigger sync_simulado_grade after insert or update on public.simulado_results
  for each row execute function public.sync_simulado_grade();
-- Before the FK can set simulado_result_id to null.
create trigger remove_simulado_grade before delete on public.simulado_results
  for each row execute function public.sync_simulado_grade();

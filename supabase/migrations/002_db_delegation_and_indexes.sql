create index if not exists idx_test_results_report_order
  on public.report_test_results(report_id, display_order, created_at);

create index if not exists idx_test_results_owner_report
  on public.report_test_results(owner_id, report_id);

create index if not exists idx_reports_owner_updated
  on public.reports(owner_id, updated_at desc);

create index if not exists idx_patients_owner_name
  on public.patients(owner_id, full_name);

create or replace function public.save_report_computation(
  p_report_id uuid,
  p_age_at_evaluation text,
  p_results jsonb default '[]'::jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  update public.reports
  set age_at_evaluation = p_age_at_evaluation
  where id = p_report_id;

  if jsonb_array_length(coalesce(p_results, '[]'::jsonb)) > 0 then
    update public.report_test_results as rtr
    set computed_analysis = item.computed_analysis
    from jsonb_to_recordset(p_results) as item(id uuid, computed_analysis jsonb)
    where rtr.id = item.id
      and rtr.report_id = p_report_id;
  end if;
end;
$$;

create or replace function public.get_report_section_for_regeneration(
  p_report_id uuid,
  p_section_key text
)
returns table (
  has_sections boolean,
  section jsonb
)
language sql
security invoker
stable
set search_path = public
as $$
  select
    jsonb_array_length(coalesce(r.generated_sections, '[]'::jsonb)) > 0 as has_sections,
    (
      select elem
      from jsonb_array_elements(coalesce(r.generated_sections, '[]'::jsonb)) as elem
      where elem ->> 'key' = p_section_key
      limit 1
    ) as section
  from public.reports r
  where r.id = p_report_id;
$$;

create or replace function public.update_report_section_content(
  p_report_id uuid,
  p_section_key text,
  p_new_content text
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_updated jsonb;
begin
  update public.reports r
  set generated_sections = (
    select jsonb_agg(
      case
        when elem ->> 'key' = p_section_key
          then jsonb_set(elem, '{content}', to_jsonb(p_new_content))
        else elem
      end
    )
    from jsonb_array_elements(r.generated_sections) as elem
  )
  where r.id = p_report_id
    and exists (
      select 1
      from jsonb_array_elements(r.generated_sections) as elem
      where elem ->> 'key' = p_section_key
    )
  returning r.generated_sections into v_updated;

  return v_updated;
end;
$$;

-- Giảng viên sửa thông tin roster. Liên kết ghép do resolve_temp_student quản lý.
revoke insert, update on table public.students from public, anon, authenticated;

grant insert (id, class_id, code, display_name, is_temp),
      update (code, display_name, is_temp)
on table public.students to authenticated;

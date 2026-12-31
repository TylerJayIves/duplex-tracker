-- Gallery photos are regular project attachments with a few extra fields.
-- Anything without a photo_stage (PDFs, receipts, older uploads) stays a
-- plain attachment and never shows up in the gallery.
create type photo_stage as enum ('before', 'in_progress', 'after');

alter table public.attachments
  add column photo_stage photo_stage,
  -- The day the photo was taken, which can be well before uploaded_at.
  add column taken_on date,
  -- An "after" photo can point at the "before" photo of the same spot so the
  -- two can be shown side by side. Deleting the before photo just unpairs it.
  add column before_photo_id uuid references public.attachments(id) on delete set null,
  add constraint attachments_before_photo_only_on_after
    check (before_photo_id is null or photo_stage = 'after');

create index attachments_photo_stage_idx on public.attachments(photo_stage)
  where photo_stage is not null;

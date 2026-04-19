-- Let users remove a friendship (unfriend) by deleting the row they participate in.
create policy friendships_delete_own on public.friendships
  for delete using (a = auth.uid() or b = auth.uid());

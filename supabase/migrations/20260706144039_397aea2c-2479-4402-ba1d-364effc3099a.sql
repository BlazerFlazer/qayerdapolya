
CREATE POLICY "Anyone can view venue images" ON storage.objects
  FOR SELECT USING (bucket_id = 'venue-images');
CREATE POLICY "Admins can upload venue images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'venue-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update venue images" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'venue-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete venue images" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'venue-images' AND public.has_role(auth.uid(), 'admin'));

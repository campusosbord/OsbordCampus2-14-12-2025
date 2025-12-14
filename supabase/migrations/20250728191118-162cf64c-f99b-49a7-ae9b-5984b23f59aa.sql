-- Create storage bucket for course images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('course-images', 'course-images', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

-- Create storage policies for course images
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'course-images');

CREATE POLICY "Authenticated users can upload course images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'course-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update course images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'course-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete course images"
ON storage.objects FOR DELETE
USING (bucket_id = 'course-images' AND auth.role() = 'authenticated');
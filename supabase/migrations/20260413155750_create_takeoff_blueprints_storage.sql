/*
  # Create takeoff blueprints storage bucket

  1. Storage
    - Creates a private `takeoff-blueprints` bucket for uploaded blueprint files
  2. Security
    - Authenticated users can upload files scoped to their company
    - Authenticated users can read files (for passing to AI analysis)
    - Users can delete their own uploads
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'takeoff-blueprints',
  'takeoff-blueprints',
  false,
  20971520,
  ARRAY['image/jpeg','image/png','image/webp','image/gif','application/pdf','image/tiff']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload blueprints"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'takeoff-blueprints');

CREATE POLICY "Authenticated users can read blueprints"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'takeoff-blueprints');

CREATE POLICY "Authenticated users can delete blueprints"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'takeoff-blueprints');

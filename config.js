/* Supabase connection. The anon key is public by design (the same one the sax app ships);
   access is enforced by the row level security in supabase/setup.sql. */
const CONFIG = {
  SB_URL: 'https://ymvbwvdrtqsryexovwhy.supabase.co',
  SB_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltdmJ3dmRydHFzcnlleG92d2h5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzk5NjEsImV4cCI6MjExMTcxNTk2MX0.a3tz3d5AcQyLwtmLNEFtTIEe0kcH-G-FdizGrD7a-vM',
  BUCKET: 'bm-audio',
  EMAIL_DOMAIN: 'bimah.local', // usernames become <username>@bimah.local, separate from the sax app's accounts
};

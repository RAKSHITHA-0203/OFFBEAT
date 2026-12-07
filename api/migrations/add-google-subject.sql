ALTER TABLE Users
  ADD COLUMN googleSubject VARCHAR(255) NULL,
  ADD UNIQUE INDEX users_google_subject_unique (googleSubject);

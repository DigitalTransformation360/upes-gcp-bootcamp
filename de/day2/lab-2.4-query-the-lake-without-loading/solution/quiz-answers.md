# DE 2.4 — Step 7 answers

**(a) The app database must appear in BigQuery within minutes of every order.**
Datastream. It reads the database's change log (CDC) and keeps BigQuery in sync, with no pipeline
code and no nightly full copy.

**(b) A partner drops a CSV in a bucket each night and wants it loaded, no code.**
BigQuery Data Transfer Service with a Cloud Storage transfer on a schedule. (On Day 4 you build the
event-driven version with Cloud Run functions, which loads the moment the file lands.)

**(c) 30 analysts query the lake, phone numbers hidden from most of them.**
A Lakehouse table (formerly BigLake) over the files, read through a connection, with column-level
security on the phone column. A plain external table cannot do this: each user reads the files with
their own credentials, so anyone who can query it can also read the raw files.

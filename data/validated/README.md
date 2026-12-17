# data/validated

Only datasets with `"status": "validated"` and a complete `review` record
(qualified reviewer, date, `rightsVerified: true`) belong here.

`npm run validate-data` runs every file in this folder in **production mode**:
any draft node, pending transcription or missing review record fails the check.

The folder is intentionally empty: no identification content has been
validated yet.

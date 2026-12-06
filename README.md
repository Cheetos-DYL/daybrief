# Daybrief

A small, English-language daily workspace prototype for schedule review, inbox triage, meeting preparation, and briefings.

## Run locally

Serve the directory so the preview image and relative app link resolve correctly:

```sh
python3 -m http.server 8078
```

Then open <http://localhost:8078> for the English product introduction or <http://localhost:8078/app/> for the interactive demo workspace.

## Demo behavior

- Sample schedule and inbox are clearly marked as demo data.
- Events, read/archive states, and saved drafts persist in browser `localStorage`.
- Briefings are deterministic local templates based only on event details; they are not AI-generated.
- Email actions save drafts only. Nothing is sent, and calendar changes do not sync.
- No account credentials or secrets are stored by this prototype.

## Live integration status

Google Calendar/Gmail OAuth, server-side token handling, database persistence, and an AI provider are not configured. Live connections require a secure backend and OAuth credentials. Do not put credentials in the HTML file.

The GitHub project `theteatoast/Chief` was reviewed as a functional reference, but GitHub reports no license and the repository has no `LICENSE` file, so its code was not reused.

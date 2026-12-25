# Running a college event

## Installation

1. For a new Supabase project run `eventflow-backend/schema.sql` first. For an existing installation keep its tables. In both cases apply `eventflow-backend/automation.sql` once in the Supabase SQL editor before starting the updated backend. The migration adds payment fields, mail jobs and database functions. It sends no emails for old registrations.
2. Run `npm ci` in each app. Keep the Supabase service key and JWT secret on the backend only. Configure club SMTP or set both `RESEND_API_KEY` and `RESEND_FROM_EMAIL` with a verified sender. Set `FRONTEND_URL` and the frontend's `VITE_API_URL` to the deployed origins. Use HTTPS on volunteer phones.
3. Start the API with `npm start` in eventflow-backend. It creates the private payment-proofs bucket if missing. Verify that this bucket is private and has no public read policy. Earlier public screenshot and QR URLs are unchanged. Review their access and retention before launch.
4. Run `npm run build` in eventflow-frontend and serve dist with SPA routing. The API must remain running for scanning and mail processing.

## Registration and reconciliation

Use the built-in form for paid events. Put the club's payment instructions in the event description. Include a required college registration number field if needed. Google Sheets imports are for free events only. Previously, imports automatically approved everyone as free.

For a paid event, students enter an 8–35 character alphanumeric bank reference containing a digit and upload a PNG or JPEG up to 5 MB. Use the UTR that appears on the receiving statement. A payment app's internal order ID may differ. Local English OCR looks for the reference and an amount marked with INR, Rs, ₹ or Amount. If OCR cannot confirm both, review the proof manually. Keep the original fee fixed after opening registration.

Export **only this event's incoming credits** as UTF-8 CSV, up to 3 MB. Preserve leading zeros by treating references as text. Remove account numbers, balances and unrelated rows. Use rupees, one reference per row, and the following headers.

```csv
UTR,Credit
012345678901,100.00
987654321098,100.00
```

Open the published event and select **Match and approve**. The backend processes the CSV in memory. Re-upload for later registrations. The Pending tab shows reasons for exceptions. Reject incorrect duplicate claims and rerun the CSV after checking the rightful payer. Manual approval bypasses the OCR and amount checks. A previously approved reference cannot be approved again in the same club. Old records without a structured reference require manual review.

This checks a supplied statement, not a live bank feed. A copied receipt can match a real payment. The software cannot prove payer identity, detect later reversals, or determine which event an unrelated transfer was intended for. Use an event-specific account or payment provider with order references if stronger attribution is required.

## Entry and feedback

Create volunteers, copy the event's scanner link and give each volunteer their own code. Test on two phones before opening the gate. The first successful scan records the database timestamp and volunteer. Another scan shows the initial entry time. The QR is a bearer pass, so compare identity if sharing is a concern. Export CSV for the entry timestamps. Keep the event published while scanning. Unpublishing moves it to draft.

After the last entry, open **End event and request feedback**, paste an HTTPS form link accessible to students and confirm completion. This closes scanning and queues invitations for checked-in attendees only. Responses are collected by the form provider.

Automated mail counts cover queued native passes and feedback. Sent means accepted by the mail provider. The worker polls every 15 seconds when idle and retries failures at ten-minute intervals up to five attempts. After the final lease expires, fix the sender configuration and use **Retry failed emails**. A process failure between sending and recording success can cause a duplicate email. A resent pass keeps its original token and scan status.

## Local checks

Run `npm test` in eventflow-backend for parsing, matching, PostgreSQL workflow and mocked email tests. Run `npm run build` in eventflow-frontend. Before using real student data, run a small test event with consenting test recipients, a representative bank export, real phone screenshots, repeat scans and one absent registrant. Verify the absent registrant receives no feedback invitation.

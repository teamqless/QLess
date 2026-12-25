# EventFlow (QLess) — Master Project Specification & Architectural Blueprint

> **Notice for AI Models & Developers:**  
> This document is the definitive single source of truth for the **EventFlow (QLess)** ecosystem. It details every architectural decision, operational workflow, user persona, user interface component, data model, API endpoint, security protocol, and deployment instruction. When extending, debugging, or rebuilding any part of this system, adhere strictly to the designs and contracts established here.

---

# Table of Contents
1. [Executive Summary & Product Vision](#1-executive-summary--product-vision)
2. [Target Problem Space & Market Friction](#2-target-problem-space--market-friction)
3. [Core Automation Philosophy & Value Propositions](#3-core-automation-philosophy--value-propositions)
4. [User Personas, Roles & Access Control Matrix](#4-user-personas-roles--access-control-matrix)
5. [End-to-End System Workflows & User Journeys](#5-end-to-end-system-workflows--user-journeys)
   - 5.1 [Club Onboarding & Custom SMTP Setup](#51-club-onboarding--custom-smtp-setup)
   - 5.2 [Event Creation & Dynamic Form Building](#52-event-creation--dynamic-form-building)
   - 5.3 [Google Sheets Synchronizer & Column Mapper](#53-google-sheets-synchronizer--column-mapper)
   - 5.4 [Public Attendee Registration & Payment Upload](#54-public-attendee-registration--payment-upload)
   - 5.5 [The Pre-Event 3-Way UTR & Bank Statement Audit Pipeline ("Verification Eve")](#55-the-pre-event-3-way-utr--bank-statement-audit-pipeline-verification-eve)
   - 5.6 [Cryptographic QR Pass Engine & Token Generation](#56-cryptographic-qr-pass-engine--token-generation)
   - 5.7 [Transactional Email Delivery & White-Label Client Email Engine](#57-transactional-email-delivery--white-label-client-email-engine)
   - 5.8 [Volunteer Passcode Management](#58-volunteer-passcode-management)
   - 5.9 [Sub-Second Gate Scanner PWA & Entry Verification](#59-sub-second-gate-scanner-pwa--entry-verification)
   - 5.10 [Real-Time Control Room & WebSocket Telemetry](#510-real-time-control-room--websocket-telemetry)
   - 5.11 [Billing & Tier Gating via Razorpay](#511-billing--tier-gating-via-razorpay)
   - 5.12 [Super Admin Governance](#512-super-admin-governance)
6. [Complete Technical Architecture](#6-complete-technical-architecture)
7. [Database Schema & Entity-Relationship Model](#7-database-schema--entity-relationship-model)
8. [Comprehensive API Route & Payload Directory](#8-comprehensive-api-route--payload-directory)
9. [Real-Time WebSocket Protocol](#9-real-time-websocket-protocol)
10. [Frontend UI/UX Design System & Route Sitemap](#10-frontend-uiux-design-system--route-sitemap)
11. [Gate Security & Cryptographic Anti-Fraud Mechanics](#11-gate-security--cryptographic-anti-fraud-mechanics)
12. [Edge Cases, Error Handling & Resiliency Strategies](#12-edge-cases-error-handling--resiliency-strategies)
13. [Deployment, Environment & Infrastructure Setup](#13-deployment-environment--infrastructure-setup)
14. [Future Expansion Roadmap](#14-future-expansion-roadmap)
15. [Instructions for AI Coding Assistants](#15-instructions-for-ai-coding-assistants)

---

# 1. Executive Summary & Product Vision

**EventFlow** (branded on the frontend as **QLess**) is an enterprise-grade, high-speed, glassmorphic event management, ticketing, and gate check-in ecosystem. Designed primarily for university clubs, campus festivals, academic symposiums, developer hackathons, and multi-venue institutions, it replaces disconnected, error-prone manual tools (Google Forms, WhatsApp receipt chasing, printed paper spreadsheets, and manual gate checks) with an automated, unified pipeline.

### Product Brand Identity
- **Primary Product Name:** EventFlow
- **Consumer / Brand Front:** QLess
- **Tagline:** *"Eliminate Chaos. Go QLess."*
- **Aesthetic Benchmark:** High-end dark glassmorphism, neo-brutalist precision typography, warm ambient glows, reactive spring animations, and tactile auditory-haptic feedback.

---

# 2. Target Problem Space & Market Friction

Organizing campus and community events is historically plagued by systemic operational chaos:

1. **Disconnected Registration & Form Rigidity:**
   Organizers rely on Google Forms, which lack built-in payment receipt verification, customized ticket generation, or automated attendee status updates.
2. **The "Payment Screenshot" Nightmare:**
   For paid events, organizers manually verify hundreds or thousands of UPI transaction IDs and blurry screenshots sent via WhatsApp or email, cross-referencing them against bank apps.
3. **The 45-Minute Gate Bottleneck:**
   At the entrance gate, student volunteers search through printed spreadsheets or laptops. Finding an attendee's name takes 15–30 seconds per person, causing long queues, delayed keynote speeches, student frustration, and gate-crashing.
4. **Duplicate Passes & Gate Crashing:**
   Static PDF tickets or forwarded QR codes allow attendees to share screenshots with friends, enabling multiple entries on a single ticket.
5. **Volunteer Security Risk:**
   Sharing master Google Sheets or administrative credentials with student volunteers risks accidental data deletion, privacy leaks, or unauthorized guest admissions.
6. **Zero Real-Time Operational Visibility:**
   Organizers cannot track how many attendees have checked in, peak entry times, or remaining venue capacity.
7. **The "Verification Eve" UTR & Bank Statement Reconciliation Ordeal:**
   The night before an event, club tech and finance teams spend grueling hours manually cross-referencing hundreds or thousands of attendee submissions. They must inspect the uploaded screenshot, check the student's entered 12-digit UPI UTR (Unique Transaction Reference) / Transaction ID, and cross-verify both against the club's actual official bank statement or UPI merchant credit log. Without this exhaustive audit, clubs suffer rampant fraud:
   - **Fake UPI Screenshot Generators:** Readily available web tools that forge payment success screens with arbitrary amounts and names.
   - **Recycled / Shared Screenshots:** A single payment screenshot reused across multiple registrations by different students.
   - **Underpayments & Failed Transfers:** Uploading screenshots of ₹1 or ₹10 payments for a ₹200 ticket, or uploading "Payment Processing / Failed" screens hoping no one notices.
   Only when an attendee passes this stringent 3-way reconciliation (Form UTR == Screenshot UTR == Bank Statement Credit) are they marked **Approved** and issued an entry pass for the gate the next day.
8. **Impersonal Generic Sender & Lost Communication (The White-Label Void):**
   Existing event platforms (BookMyShow, Luma, Eventbrite, Google Forms add-ons) force emails to be sent from generic platform addresses (e.g. `no-reply@luma.com`). Students often overlook these as third-party spam, but worse: when attendees reply with urgent inquiries (*"can I bring a laptop?", "where is the hall?"*), their messages bounce into a generic black hole instead of reaching the club's official email. Student clubs demand tickets sent **directly from their own club email** (`events@club.com` or `gdsc.college@gmail.com`) so all communication stays within their brand.

---

# 3. Core Automation Philosophy & Value Propositions

EventFlow solves these challenges through an end-to-end automated pipeline:

```
[ Dynamic Custom Form or 1-Click Google Sheet Sync ]
                         │
                         ▼
[ Public Registration + UTR Entry + Drag-and-Drop UPI Proof Upload ]
                         │
                         ▼
[ 3-Way Pre-Event Reconciliation Desk (Form UTR ⟷ Screenshot ⟷ Bank Statement) ]
                         │
                         ▼
[ 1-Click Approval / Rejection (Immediate Email Feedback) ]
                         │
                         ▼
[ Automated Cryptographic JWT QR Generation (Error Correction H) ]
                         │
                         ▼
[ Branded Email Dispatch via Resend or Club Custom SMTP ]
                         │
                         ▼
[ Scoped 4-Digit Passcode Mobile Scanner PWA (Camera / Upload / Manual) ]
                         │
                         ▼
[ Sub-Second Gate Check-In + Auditory Chime + Duplicate Prevention ]
                         │
                         ▼
[ Real-Time WebSocket Telemetry Broadcast to Organizer Control Room ]
```

---

# 4. User Personas, Roles & Access Control Matrix

The platform implements strict Role-Based Access Control (RBAC) across four distinct personas:

```mermaid
graph TD
    SA["Super Admin (Platform Owner)"] -->|Provisions & Manages| CO["Club / Event Organizer"]
    CO -->|Generates 4-Digit Passcode| VO["Gate Volunteer"]
    CO -->|Publishes Event Slug| AT["Attendee / Student"]

    subgraph "Privilege Boundary"
        SA -. Global Multi-Tenant Control .-> SA
        CO -. Club-Scoped Workspace .-> CO
        VO -. Isolated Scanner PWA Only .-> VO
        AT -. Public Registration & Pass .-> AT
    end
```

### 1. Super Admin (Platform Owner)
- **Authentication:** Scoped username and bcrypt hash in `super_admins` table.
- **Privileges:** Full platform oversight, creation and manual provisioning of clubs, plan management (`free`, `pro`, `institution`), global health monitoring.
- **Interfaces:** `/admin/login`, `/admin/dashboard`, `/admin/create-club`.

### 2. Club Admin (Event Organizer)
- **Authentication:** Email & bcrypt password in `clubs` table, issuing 7-day JWT tokens.
- **Privileges:** CRUD events, build dynamic forms, import Google Sheets, inspect payment receipts, approve/reject attendees, bulk-dispatch QR tickets, generate volunteer access codes, customize SMTP servers, review real-time analytics.
- **Interfaces:** `/dashboard`, `/events`, `/events/new`, `/events/:id`, `/volunteers`, `/import`, `/profile`, `/pricing`.

### 3. Volunteer (Gatekeeper)
- **Authentication:** Zero-friction 4-digit numeric access code (e.g., `4821` or `TECH24-VOL`). No username or password required. Scoped to a specific club and optionally a specific event.
- **Privileges:** Restricted solely to the Mobile Scanner PWA. Cannot view registration lists, financial data, or platform settings.
- **Interfaces:** `/scanner/login`, `/scanner/ready`, `/scanner/:eventId`.

### 4. Attendee (Participant / Student)
- **Authentication:** Public access via unique event slug (`/register/:slug`).
- **Privileges:** Submits dynamic registration data, uploads payment proof, receives high-resolution QR pass via transactional email.

---

# 5. End-to-End System Workflows & User Journeys

---

## 5.1 Club Onboarding & Custom SMTP Setup
1. **Account Creation:** Club signs up via `/signup` or is provisioned by Super Admin.
2. **Profile & Branding:** Organizer uploads club logo, selects college affiliation, and customizes theme colors.
3. **Custom SMTP Configuration (Pro Tier):**
   - Organizers can connect their own mail server: `smtp_host`, `smtp_port` (default 587), `smtp_user`, `smtp_pass`, `smtp_from_name`, and `smtp_from_email`.
   - **Benefit:** Tickets and announcements are sent from `events@yourclub.com` instead of generic platform addresses, improving brand trust and deliverability.
   - **Fallback:** If custom SMTP is not configured, the platform routes through Resend using `onboarding@resend.dev` or the platform domain.

---

## 5.2 Event Creation & Dynamic Form Building
The event creation wizard (`/events/new`) uses a 3-step structured workflow:

### Step 1: Basic Information
- **Title:** Event name (required, min 2 chars).
- **Description:** Rich overview of agenda, rules, and speaker information.
- **Venue:** Physical hall, room number, or virtual meet link.
- **Date & Deadlines:** `event_date` and `registration_deadline` with ISO time-zone support.
- **Capacity:** Maximum allowed attendees (optional cap; system closes registration when reached).
- **Entry Fee:** Integer in INR (0 indicates free entry).
- **Theme Color & Banner:** Visual hex color picker and banner image upload to Supabase Storage.

### Step 2: Registration Channel & Dynamic Schema
Organizers choose between two registration methods:
- **Native Dynamic Form Builder:**
  - Add arbitrary custom fields. Supported types:
    - `text` (Single line text)
    - `email` (Validated email address)
    - `phone` (Phone / WhatsApp number)
    - `number` (Numeric input, e.g., semester, year)
    - `textarea` (Multi-line text, e.g., project abstract)
    - `select` (Dropdown with custom options)
    - `checkbox` (Agreement / terms confirmation)
    - `file` (Document or ID upload)
  - *Automated Safety Guarantee:* If the organizer does not include Name or Email fields, the backend automatically injects `attendee_name` and `attendee_email` at the start of the form schema.
- **Google Sheet Ingestion Mode:** If the event has existing registrations, the organizer selects Google Sheet mode (detailed in [Section 5.3](#53-google-sheets-synchronizer--column-mapper)).

### Step 3: Preview & Publishing
- System generates a URL-safe, SEO-friendly slug: `${sanitized-title}-${uuid.slice(0,6)}` (e.g., `hackfest-2026-c4d812`).
- Status defaults to `draft`. Once published, the public page at `/register/:slug` becomes accessible.

---

## 5.3 Google Sheets Synchronizer & Column Mapper
For clubs with existing Google Forms registrations:
1. **Public URL Submission:** Organizer enters a Google Sheet share link set to "Anyone with the link can view".
2. **Sheet to CSV Translation:** Backend converts the edit URL to a streaming export link:
   `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`
3. **Header Parsing & Preview:** Backend reads the top rows and returns `headers`, `preview_rows` (first 5 records), and `total_rows`.
4. **Fuzzy Auto-Mapping:** The frontend automatically maps columns by detecting keywords:
   - Name detected via `name`, `full name`, `student name`.
   - Email detected via `email`, `mail`, `email address`.
5. **Bulk Processing Pipeline:**
   - Rows are validated and inserted into the `registrations` table (`status: approved`, `payment_status: free`).
   - High-density QR codes are generated and stored in cloud storage.
   - If enabled by the organizer, branded entry emails are sent immediately.

---

## 5.4 Public Attendee Registration & Payment Upload
1. Attendee visits `/register/:slug`.
2. System displays event banner, countdown timer, venue details, and description.
3. Attendee fills out the dynamic form fields.
4. **Payment Processing & UTR Collection (For Paid Events):**
   - The UI displays the organizer's official UPI ID and Dynamic UPI QR code.
   - The attendee completes the payment in their UPI app (Google Pay, PhonePe, Paytm, BHIM, Cred).
   - **Mandatory UTR / Transaction ID Field:** The attendee types the 12-digit numeric UPI Ref / UTR number (e.g. `412839201948`) or alphanumeric bank transaction reference.
   - **Payment Screenshot Upload:** Attendee uploads their transaction confirmation screenshot via drag-and-drop.
   - The image is uploaded to Supabase Storage (`eventflow-uploads/payments/`), returning a permanent public URL linked to the submission.
5. Attendee submits the registration.
   - For free events: Status defaults to `approved` (or `pending` if manual review is desired).
   - For paid events: Status defaults to `pending`, held safely in the pre-event audit queue.
6. Attendee is redirected to `/register/:slug/success` with clear instructions: *"Your registration is in review. Our team will verify your UTR and bank payment within 24 hours. Your entry pass QR code will be dispatched to your email once approved."*

---

## 5.5 The Pre-Event 3-Way UTR & Bank Statement Audit Pipeline ("Verification Eve")

One of the greatest operational nightmares in college fests and hackathons occurs **24 hours before the event doors open**: the club's technical and finance coordinators must audit every single paid attendee to prevent fraudulent entry. 

EventFlow formalizes and streamlines this into the **3-Way Reconciliation Protocol**:

```mermaid
graph TD
    subgraph "The 3 Sources of Truth"
        F["1. Form-Submitted Data<br/>(Student-typed UTR & Amount)"]
        S["2. High-Res Screenshot<br/>(Visual UTR, Timestamp, Success badge)"]
        B["3. Official Bank Statement / UPI Merchant Log<br/>(Credited INR Amount & Matching Ref No)"]
    end

    F --> R["Pre-Event Audit Desk (/events/:id)"]
    S --> R
    B --> R

    R --> V{"Does Form UTR == Screenshot UTR == Bank Credit?"}
    V -->|Yes: 100% Match| APP["1-Click APPROVE<br/>• Generates Cryptographic QR Pass<br/>• Auto-Emails Ticket to Attendee<br/>• Permitted at Gate Next Day"]
    V -->|No: Mismatch / Fake / Reused| REJ["1-Click REJECT<br/>• Select Reason: 'UTR not in statement' / 'Duplicate UTR'<br/>• Explanatory email sent to student<br/>• Barred at Gate"]
```

### 1. The Fraud Vectors Eliminated:
- **Fake UPI Screenshot Generators:** Malicious students use online mockup sites to forge fake green "Payment Successful" screens. EventFlow's cross-verification against the club's actual bank/UPI credit logs immediately exposes forged receipts because no real bank credit exists.
- **Recycled / Shared Receipts:** Friends attempting to register using the exact same screenshot or UTR number are caught instantly by EventFlow's **Duplicate UTR Detection Engine**, which highlights duplicate reference numbers across the database in red.
- **Underpayments:** Students paying ₹1 or ₹10 instead of the required ₹200 fee are caught by the bank credit amount cross-check.
- **Failed / Pending Transactions:** Catches attendees who took screenshots while the UPI app was still "Processing" or "Auto-reversing".

### 2. The Organizer's Audit Desk UI:
- **Interactive Split-Screen Modal:** Clicking any registration opens the inspector. On the left: Attendee details, form answers, and user-entered UTR. On the right: Zoomable, pan-capable view of the high-resolution payment screenshot.
- **Bank Statement Reconciliation & Auto-Match:** Organizers can upload their bank/merchant CSV or paste statement lines. The system runs fuzzy and exact UTR matches, marking matched attendees in green for 1-click batch approval.
- **Instant Actions:**
  - **Approve:** Updates status to `approved`, triggers the Cryptographic QR Engine, stores the PNG in cloud storage, and dispatches the entry email.
  - **Reject:** Prompts for standard rejection reasons (*"UTR not found in bank statement"*, *"Incorrect amount paid"*, *"Duplicate transaction ID"*, *"Blurry screenshot"*), marks status as `rejected`, and notifies the student.

### 3. The Direct Impact on Event Day Gate Security:
Because this rigorous 3-way verification happens **before the event**, volunteers at the entrance gate the next day **never have to inspect bank accounts, look at screenshots, or debate payment status**. 
- A volunteer at the gate only has to scan the attendee's QR code.
- If it scans green, the student is guaranteed to have paid and been verified by the finance team.
- Check-in takes under **1 second per attendee**, completely eliminating morning queues.

---

## 5.6 Cryptographic QR Pass Engine & Token Generation
To prevent ticket forgery and tampering:
1. **Payload Structure:** The server creates a compact JWT payload:
   ```json
   {
     "registrationId": "uuid-...",
     "eventId": "uuid-...",
     "type": "eventflow_qr",
     "iat": 1789450000,
     "exp": 1820986000
   }
   ```
2. **Signature:** Payload is signed using `process.env.JWT_SECRET` (HS256).
3. **High-Density QR Generation:**
   - Rendered using `qrcode` library with **Error Correction Level H** (30% data recovery). This ensures scans succeed even if an attendee's phone screen is scratched or cracked.
   - Margin: 2 modules. Dimensions: 400x400 PNG.
4. **Storage Persistence:** Uploaded to Supabase Storage at path:
   `qr-codes/${eventId}/${registrationId}.png`
5. **Database Linking:** Record stored in `qr_codes` table with `scanned_at: NULL`.

---

## 5.7 Transactional Email Delivery & White-Label Client Email Engine (The Competitive Differentiator)

### The Core Strategic Moat: Why Client-Owned Email Sending Matters
Traditional ticketing platforms (BookMyShow, Luma, Eventbrite, Townscript, Google Forms add-ons) force all transactional emails to be sent from their own generic addresses (e.g., `no-reply@luma.com` or `tickets@eventbrite.com`). 

Student clubs and campus organizations strongly dislike this model:
1. **Brand Erasure:** The club loses its brand presence; students perceive the ticket as coming from a third-party corporation rather than their campus community.
2. **Spam & Phishing Skepticism:** College firewalls and spam filters frequently flag bulk emails from generic commercial domains, whereas emails from the club's official email (`events@gdsc-college.com` or `club@gmail.com`) are trusted and opened immediately.
3. **The "Reply Black Hole":** When attendees have urgent questions before the event (*"can I bring a guest?", "what is the dress code?", "can I get a refund?"*), they naturally hit "Reply" in their email client. With generic platforms, these messages bounce or vanish into an unmonitored `no-reply` inbox. When sent from the club's real email, attendee replies land directly in the club president's or tech team's inbox!

**Sending passes directly from the client's own email address is EventFlow's decisive competitive advantage.**

---

### The 4 Technical Implementation Pathways (Comprehensive Architectural Reference)

To give developers and future AI systems a complete blueprint, the platform identifies four viable models:

```mermaid
graph TD
    A["Event Pass Approved / Dispatched"] --> B{"Client Email Configuration"}

    B -->|Model 1: Custom SMTP (Active)| C["Nodemailer SMTP Relay<br/>(Club Webmail / App Password)"]
    B -->|Model 2: Google OAuth (Recommended Future)| D["Google Workspace / Gmail REST API<br/>(1-Click 'Connect Club Gmail')"]
    B -->|Model 3: Custom Domain DNS (Institutions)| E["Resend / AWS SES Domain Delegation<br/>(DKIM & SPF Verified DNS Records)"]
    B -->|Model 4: Free Zero-Config Fallback| F["Resend API with Smart Dynamic Reply-To<br/>(From: Club via QLess | Reply-To: Club)"]

    C --> G["Pass lands in Attendee Inbox from Club's real address"]
    D --> G
    E --> G
    F --> H["Pass lands from QLess domain; replies route to Club"]
```

#### Model 1: Direct SMTP Relay (Custom Mail Server / App Password) — *Currently Scaffolded*
- **Database Schema Fields:** `clubs.smtp_host`, `clubs.smtp_port` (default 587), `clubs.smtp_user`, `clubs.smtp_pass`, `clubs.smtp_from_name`, `clubs.smtp_from_email`.
- **How it Works:** 
  When the backend dispatches passes, it instantiates a transient or pooled `nodemailer` transporter pointed directly at the club's SMTP host.
  - For university domains (e.g., `smtp.iitd.ac.in`, port 465 or 587 with SSL/TLS).
  - For institutional Google Workspace or Gmail accounts using a generated 16-character **Google App Password**.
  - For Outlook / Office 365 (`smtp.office365.com`).
- **Advantages:** 100% genuine sender identity; zero third-party branding; attendee replies route directly to the club's mailbox.
- **Implementation Note:** Requires the club organizer to generate an App Password or enter server credentials in `/profile`.

#### Model 2: 1-Click Google Workspace / Gmail OAuth 2.0 Integration — *Recommended Future Enhancement*
- **Why this is the ideal user experience for student clubs:** Almost all student clubs operate from a shared Gmail address (`ecell.college@gmail.com`). Asking college students to configure SMTP ports and app passwords causes friction. A "Connect with Google" button eliminates all setup complexity.
- **Workflow Architecture:**
  1. Organizer navigates to Club Settings (`/profile`) and clicks **"Connect Club Gmail Account"**.
  2. The browser redirects to Google OAuth 2.0 with the specific scope:  
     `https://www.googleapis.com/auth/gmail.send` (and optionally `https://www.googleapis.com/auth/userinfo.email`).
  3. Google returns an authorization code to the backend callback (`GET /auth/google/callback`).
  4. The backend exchanges the code for a permanent `refresh_token` and the club's verified email address.
  5. The `refresh_token` is stored encrypted with AES-256-GCM in the `clubs` table (`clubs.google_refresh_token`).
  6. When an attendee is approved:
     - The backend requests a fresh access token using the stored refresh token.
     - The email payload (MIME RFC 2822 format with embedded QR image attachment) is encoded in URL-safe base64.
     - The backend calls the official Gmail REST API:  
       `POST https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send`
- **Unique Superpowers of the Gmail OAuth Model:**
  - **Zero Setup Friction:** Connects in 5 seconds with standard Google login.
  - **Appears in the Club's "Sent" Folder:** Organizers can open their Gmail app on their phones and visibly see the dispatched tickets in their "Sent" box.
  - **Flawless Deliverability:** Gmail-to-Gmail deliveries bypass spam filters, guarantee high inbox placement, and render images without warnings.
  - **Direct Two-Way Replies:** When an attendee clicks "Reply", it threads directly into the club's primary Gmail inbox.

#### Model 3: Enterprise Custom Domain DNS Delegation (DKIM / SPF White-Label via Resend / AWS SES)
- **Target Audience:** Large annual festivals, national hackathons, or university institutions that own dedicated domain names (e.g., `techfest.org` or `symposium2026.in`).
- **Workflow Architecture:**
  1. Organizer inputs their domain (e.g., `techfest.org`) into the platform settings.
  2. The backend calls the Resend Domain API (`POST https://api.resend.com/domains`):
     ```json
     { "name": "techfest.org" }
     ```
  3. Resend generates standard DNS verification records:
     - 2x DKIM `CNAME` records
     - 1x SPF `TXT` record
  4. The club's webmaster pastes these records into their DNS provider (Cloudflare, GoDaddy, Namecheap).
  5. Once verified via `GET /domains/:id/verify`, EventFlow sends thousands of tickets at high speeds (10,000+ emails/min) directly from `tickets@techfest.org` through Resend's enterprise infrastructure.

#### Model 4: Smart Dynamic "On-Behalf-Of" with Reply-To Routing (Zero-Config Hybrid Fallback)
- **Target Audience:** Free-tier clubs or organizers who do not want to configure SMTP or OAuth.
- **Workflow Architecture:**
  - Sender Header: `From: "GDSC Club via EventFlow" <passes@qless.events>` (or `onboarding@resend.dev` during testing).
  - Reply-To Header: `Reply-To: "gdsc.college@gmail.com"` (the club's real contact email).
  - Display Name: Prominently brands the club name in all inbox preview lines.
  - Benefit: Even though the sending server is platform-owned, any reply from a student automatically addresses the club's actual team.

---

### Security & Credential Protection Blueprint for Developers
When implementing client-owned credentials (SMTP passwords or OAuth refresh tokens), developers and AI agents must strictly follow these security standards:

1. **At-Rest Symmetric Encryption:**  
   Never store raw SMTP passwords or OAuth refresh tokens in plaintext. Encrypt credentials using Node.js `crypto` with **AES-256-GCM** using an environment-level secret key (`ENCRYPTION_KEY`):
   ```javascript
   const crypto = require('crypto');
   const algorithm = 'aes-256-gcm';

   function encryptSecret(plaintext) {
     const iv = crypto.randomBytes(12);
     const cipher = crypto.createCipheriv(algorithm, Buffer.from(process.env.ENCRYPTION_KEY, 'hex'), iv);
     let encrypted = cipher.update(plaintext, 'utf8', 'hex');
     encrypted += cipher.final('hex');
     const authTag = cipher.getAuthTag().toString('hex');
     return `${iv.toString('hex')}:${authTag}:${encrypted}`;
   }
   ```
2. **Quota Awareness & Daily Send Limits:**  
   - Free consumer Gmail accounts (`@gmail.com`) enforce a limit of **500 recipients per day**.
   - Google Workspace business accounts enforce a limit of **2,000 recipients per day**.
   - If an event has 1,500 attendees, bulk email dispatches via consumer Gmail must be batched across days or routed through custom SMTP/Resend domain delegation to avoid account locks.
3. **Graceful Delivery Fallbacks:**  
   If a club's SMTP server is down or their OAuth token expires, the system should catch the rejection, notify the club organizer via in-app toast, and offer a 1-click fallback to the platform default dispatcher so ticket delivery is never permanently blocked.

---

## 5.8 Volunteer Passcode Management
1. In `/volunteers`, organizer clicks **Generate Access Code**.
2. Organizer enters volunteer name (e.g., "Aryan - Main Gate") and selects an assigned event (or leaves blank for club-wide access).
3. System generates a 4-digit code (or organizer types a custom code, min 4 chars).
4. Code is hashed or stored in uppercase for case-insensitive matching.
5. Organizer can toggle the active status (`is_active: false`) at any time to immediately revoke access.

---

## 5.9 Sub-Second Gate Scanner PWA & Entry Verification
The Scanner PWA (`/scanner/:eventId`) is optimized for mobile performance:

```mermaid
flowchart TD
    A["Attendee Shows Pass at Gate"] --> B{"Scan Input Method"}
    B -->|Live Camera Stream| C["Html5Qrcode Continuous Video Decoder"]
    B -->|Saved Gallery Screenshot| D["Upload Image Button (scanFile)"]
    B -->|Damaged Screen / Broken Camera| E["Manual Entry Modal (Reg ID / Email)"]

    C --> F["POST /scanner/scan { token / code }"]
    D --> F
    E --> G["POST /scanner/manual { registrationId / email }"]
    G --> F

    F --> H{"Backend Cryptographic Verification"}
    H -->|JWT Signature Fails / Tampered| I["Amber Alert: Invalid Ticket"]
    H -->|Valid Signature| J{"Database Check: qr_codes.scanned_at"}

    J -->|scanned_at IS NOT NULL| K["RED GLOW + Buzzer: Already Scanned!<br/>Shows prior check-in time & volunteer name"]
    J -->|scanned_at IS NULL| L["GREEN GLOW + 880Hz Audio Chime: Entry Approved!<br/>Displays Attendee Name & Seat"]

    L --> M["Updates scanned_at = NOW()<br/>Writes to scan_logs table"]
    M --> N["Broadcasts WebSocket scan_result & live_stats"]
    L --> O["Auto-resumes video stream after 2.2 seconds"]
```

### Scanner Operational Features:
- **Aspect Ratio Optimization:** Uses native device aspect ratios without forced 1:1 cropping, avoiding excessive digital zoom on vertical screens.
- **Auditory-Haptic Feedback:** Generates an 880Hz sine wave tone via the Web Audio API on successful scans, confirming entry in noisy environments without looking at the screen.
- **Rapid Queue Throughput:** Displays confirmation for 2.2 seconds, then resumes scanning automatically without requiring taps.

---

## 5.10 Real-Time Control Room & WebSocket Telemetry
- Organizer's Event Detail page (`/events/:id`) opens a Socket.IO connection subscribing to room `event:${eventId}`.
- Every gate scan emits real-time updates:
  - `scan_result`: Pushes attendee check-in details to the live stream.
  - `live_stats`: Increments `scanned_in` counter and updates percentage meter.
  - `new_registration`: Notifies organizers of new online signups.
- **Visual Analytics:** Real-time Recharts area graph visualizes hourly check-in velocity.

---

## 5.11 Billing & Tier Gating via Razorpay
EventFlow supports a 3-tier business model:

| Plan Tier | Pricing | Limits & Features |
| :--- | :--- | :--- |
| **Free** | ₹0 | 1 active event, standard email delivery, core QR scanning. |
| **Club Pro** | ₹499 / event | Unlimited attendees, Custom SMTP branding, priority support. |
| **Institution** | ₹4,999 / year | Multi-club umbrella management, unlimited events, dedicated support. |

### Upgrade Flow:
1. Organizer selects a plan on `/pricing`.
2. Frontend calls `POST /billing/order`. Backend creates a Razorpay Order with amount in paise.
3. Razorpay Checkout modal handles payment via Cards, UPI, or Netbanking.
4. Frontend submits payment response to `POST /billing/verify`.
5. Backend verifies HMAC SHA-256 signature using `RAZORPAY_KEY_SECRET`, upgrades the club's plan, and records the payment.

---

## 5.12 Super Admin Governance
- Access restricted to credentials in `super_admins`.
- Allows viewing all registered clubs, their plan tiers, creation dates, and event counts.
- Enables manual club provisioning, tier upgrades, and password resets.

---

# 6. Complete Technical Architecture

```mermaid
graph TB
    subgraph "Clients"
        LP["Public Landing Page & Event Pages (React/Vite)"]
        DASH["Organizer Dashboard & Control Room"]
        PWA["Volunteer Scanner PWA (Mobile Browser)"]
        SAD["Super Admin Console"]
    end

    subgraph "Backend Infrastructure (Render / Railway)"
        EXP["Node.js / Express Server"]
        AUTH_MW["Auth Middleware (JWT & Passcode verification)"]
        QR_ENG["QR Engine (qrcode & JWT signer)"]
        MAIL_ENG["Email Dispatch (Resend & Nodemailer SMTP)"]
        SHEET_ENG["Sheets Sync (CSV Fetcher & Parser)"]
        WS_ENG["Socket.IO Real-Time Server"]
        RZP_ENG["Razorpay Gateway Handler"]
    end

    subgraph "Database & Storage (Supabase)"
        PG["PostgreSQL Database (RLS, Triggers, Indexes)"]
        S3["Storage Buckets ('eventflow-uploads')"]
    end

    LP & DASH & PWA & SAD <-->|HTTPS REST API| EXP
    PWA & DASH <-->|WSS (WebSockets)| WS_ENG
    EXP --> AUTH_MW
    EXP --> QR_ENG
    EXP --> MAIL_ENG
    EXP --> SHEET_ENG
    EXP --> RZP_ENG
    EXP <-->|Supabase Client (Service Role)| PG
    EXP <-->|S3 File Upload / URL Gen| S3
```

---

# 7. Database Schema & Entity-Relationship Model

The PostgreSQL schema (`schema.sql`) uses relational integrity, foreign key cascades, and automated timestamp triggers.

### 1. `super_admins`
Platform operator accounts.
```sql
CREATE TABLE super_admins (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
```

### 2. `clubs`
Tenant organizations hosting events.
```sql
CREATE TABLE clubs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  logo_url        TEXT,
  college         TEXT,
  phone           TEXT,
  smtp_host       TEXT,
  smtp_port       INTEGER DEFAULT 587,
  smtp_user       TEXT,
  smtp_pass       TEXT,
  smtp_from_name  TEXT,
  smtp_from_email TEXT,
  plan            TEXT NOT NULL DEFAULT 'free', -- 'free' | 'pro' | 'institution'
  is_verified     BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### 3. `events`
Event records managed by clubs.
```sql
CREATE TABLE events (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  club_id               UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  title                 TEXT NOT NULL,
  description           TEXT,
  venue                 TEXT,
  event_date            TIMESTAMPTZ,
  registration_deadline TIMESTAMPTZ,
  banner_url            TEXT,
  theme_color           TEXT DEFAULT '#6366f1',
  capacity              INTEGER,
  entry_fee             INTEGER DEFAULT 0,
  registration_type     TEXT DEFAULT 'native', -- 'native' | 'sheet'
  sheet_url             TEXT,
  sheet_column_map      JSONB,
  form_fields           JSONB NOT NULL DEFAULT '[]', -- Array of field schemas
  status                TEXT NOT NULL DEFAULT 'draft', -- 'draft' | 'published' | 'closed' | 'completed'
  slug                  TEXT UNIQUE,
  plan_required         TEXT DEFAULT 'free',
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);
```

### 4. `registrations`
Attendee registration submissions.
```sql
CREATE TABLE registrations (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id               UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  club_id                UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  form_data              JSONB NOT NULL DEFAULT '{}',
  attendee_name          TEXT,
  attendee_email         TEXT,
  payment_screenshot_url TEXT,
  payment_status         TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'paid' | 'free'
  status                 TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected'
  approved_at            TIMESTAMPTZ,
  approved_by            UUID,
  rejection_reason       TEXT,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);
```

### 5. `qr_codes`
Cryptographic ticket records for approved registrations.
```sql
CREATE TABLE qr_codes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  registration_id UUID NOT NULL UNIQUE REFERENCES registrations(id) ON DELETE CASCADE,
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  token           TEXT NOT NULL UNIQUE, -- Signed JWT
  qr_image_url    TEXT,
  email_sent      BOOLEAN DEFAULT FALSE,
  email_sent_at   TIMESTAMPTZ,
  scanned_at      TIMESTAMPTZ, -- NULL indicates ticket has not been used
  scanned_by      UUID,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### 6. `volunteers`
Gate staff accounts authenticated via simple passcodes.
```sql
CREATE TABLE volunteers (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  club_id     UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  event_id    UUID REFERENCES events(id) ON DELETE CASCADE, -- NULL indicates club-wide access
  name        TEXT NOT NULL,
  access_code TEXT NOT NULL,
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### 7. `scan_logs`
Audit log of all gate check-in attempts.
```sql
CREATE TABLE scan_logs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  qr_code_id      UUID NOT NULL REFERENCES qr_codes(id),
  event_id        UUID NOT NULL REFERENCES events(id),
  registration_id UUID NOT NULL REFERENCES registrations(id),
  volunteer_id    UUID REFERENCES volunteers(id),
  result          TEXT NOT NULL, -- 'success' | 'already_scanned' | 'invalid' | 'rejected'
  scanned_at      TIMESTAMPTZ DEFAULT NOW(),
  device_info     TEXT
);
```

### Indexing Strategy
```sql
CREATE INDEX idx_events_club_id       ON events(club_id);
CREATE INDEX idx_events_slug           ON events(slug);
CREATE INDEX idx_registrations_event   ON registrations(event_id);
CREATE INDEX idx_registrations_email   ON registrations(attendee_email);
CREATE INDEX idx_registrations_status  ON registrations(status);
CREATE INDEX idx_qr_codes_token        ON qr_codes(token);
CREATE INDEX idx_qr_codes_registration ON qr_codes(registration_id);
CREATE INDEX idx_scan_logs_event       ON scan_logs(event_id);
CREATE INDEX idx_volunteers_code       ON volunteers(access_code);
```

---

# 8. Comprehensive API Route & Payload Directory

All routes return JSON responses and standard HTTP status codes.

### Authentication & Profile (`/auth`)
- `POST /auth/signup`  
  **Body:** `{ name, email, password, college? }`  
  **Response:** `201 Created` `{ token, club, message }`
- `POST /auth/login`  
  **Body:** `{ email, password }`  
  **Response:** `200 OK` `{ token, club, message }`
- `GET /auth/me` *(Auth Required)*  
  **Response:** `200 OK` `{ club }`
- `PATCH /auth/profile` *(Auth Required)*  
  **Body:** `{ name?, college?, phone?, logo_url?, smtp_host?, smtp_port?, smtp_user?, smtp_pass?, smtp_from_name?, smtp_from_email? }`  
  **Response:** `200 OK` `{ club }`
- `POST /auth/change-password` *(Auth Required)*  
  **Body:** `{ current_password, new_password }`  
  **Response:** `200 OK` `{ message }`

### Events Engine (`/events`)
- `GET /events?status=published` *(Auth Required)*  
  **Response:** `200 OK` `{ events: [...] }`
- `POST /events` *(Auth Required)*  
  **Body:** `{ title, description?, venue?, event_date?, registration_deadline?, banner_url?, theme_color, capacity?, entry_fee, registration_type, sheet_url?, sheet_column_map?, form_fields: [...] }`  
  **Response:** `201 Created` `{ event }`
- `GET /events/:id` *(Auth Required)*  
  **Response:** `200 OK` `{ event }`
- `PATCH /events/:id` *(Auth Required)*  
  **Body:** Partial event object.  
  **Response:** `200 OK` `{ event }`
- `DELETE /events/:id` *(Auth Required)*  
  **Response:** `200 OK` `{ message }`
- `PATCH /events/:id/publish` *(Auth Required)*  
  **Response:** `200 OK` `{ event, public_url }`
- `GET /events/public/:slug` *(Public)*  
  **Response:** `200 OK` `{ event, club: { name, logo_url } }`

### Registrations & Attendees (`/registrations`)
- `POST /registrations/submit` *(Public)*  
  **Body:** `{ slug, form_data: { ... }, payment_screenshot_url? }`  
  **Response:** `201 Created` `{ registration_id, status, message }`
- `GET /registrations/event/:eventId?status=pending&search=Aryan` *(Auth Required)*  
  **Response:** `200 OK` `{ registrations: [...] }`
- `PATCH /registrations/:id/approve` *(Auth Required)*  
  **Response:** `200 OK` `{ registration, qr_code, message }`
- `PATCH /registrations/:id/reject` *(Auth Required)*  
  **Body:** `{ reason? }`  
  **Response:** `200 OK` `{ registration, message }`
- `POST /registrations/:id/resend-qr` *(Auth Required)*  
  **Response:** `200 OK` `{ message }`
- `POST /registrations/event/:eventId/bulk-send-qr` *(Auth Required)*  
  **Response:** `200 OK` `{ queued: number, message }`

### Volunteer & Scanner Gate Operations (`/scanner`)
- `POST /scanner/volunteers` *(Auth Required)*  
  **Body:** `{ name, access_code, event_id? }`  
  **Response:** `201 Created` `{ volunteer }`
- `GET /scanner/volunteers` *(Auth Required)*  
  **Response:** `200 OK` `{ volunteers: [...] }`
- `PATCH /scanner/volunteers/:id` *(Auth Required)*  
  **Body:** `{ is_active: boolean }`  
  **Response:** `200 OK` `{ volunteer }`
- `DELETE /scanner/volunteers/:id` *(Auth Required)*  
  **Response:** `200 OK` `{ message }`
- `POST /scanner/login` *(Public)*  
  **Body:** `{ access_code }`  
  **Response:** `200 OK` `{ token, volunteer: { id, name, event_id, club_id } }`
- `POST /scanner/scan` *(Volunteer Token Required)*  
  **Body:** `{ token }`  
  **Response:** `200 OK`
  ```json
  {
    "result": "success | already_scanned | invalid | rejected",
    "message": "Entry allowed | Ticket already used at 10:14 AM by Aryan",
    "attendee": { "name": "John Doe", "email": "john@example.com", "form_data": {} },
    "scanned_at": "2026-10-18T14:20:00Z"
  }
  ```
- `POST /scanner/manual` *(Volunteer Token Required)*  
  **Body:** `{ registration_id?, attendee_email? }`  
  **Response:** Same schema as `/scanner/scan`.
- `GET /scanner/live/:eventId` *(Volunteer or Admin Auth Required)*  
  **Response:** `200 OK` `{ stats: { total_approved, scanned_in }, recent_entries: [...] }`

### Google Sheets Sync (`/sheets`)
- `POST /sheets/preview` *(Auth Required)*  
  **Body:** `{ sheet_url }`  
  **Response:** `200 OK` `{ headers: [...], preview_rows: [...], total_rows: number, csv_url: string }`
- `POST /sheets/import` *(Auth Required)*  
  **Body:** `{ sheet_url, event_id, column_map: { name: "Full Name", email: "Email Address" }, send_qr: boolean }`  
  **Response:** `200 OK` `{ results: { imported: 120, skipped: 0, failed: 0 } }`

### Billing & Razorpay Integration (`/billing`)
- `POST /billing/order` *(Auth Required)*  
  **Body:** `{ plan: "pro" | "institution" }`  
  **Response:** `200 OK` `{ order_id, amount, currency: "INR", key_id, club_name, plan }`
- `POST /billing/verify` *(Auth Required)*  
  **Body:** `{ razorpay_order_id, razorpay_payment_id, razorpay_signature, plan }`  
  **Response:** `200 OK` `{ message: "Payment verified successfully", club }`

### Super Admin Operations (`/admin`)
- `POST /admin/login`  
  **Body:** `{ username, password }`  
  **Response:** `200 OK` `{ token, admin: { id, username } }`
- `GET /admin/clubs` *(Super Admin Token Required)*  
  **Response:** `200 OK` `{ clubs: [...] }`
- `POST /admin/clubs` *(Super Admin Token Required)*  
  **Body:** `{ name, email, password, plan }`  
  **Response:** `201 Created` `{ club }`
- `PATCH /admin/clubs/:id` *(Super Admin Token Required)*  
  **Body:** `{ plan?, password? }`  
  **Response:** `200 OK` `{ club }`

---

# 9. Real-Time WebSocket Protocol

EventFlow integrates Socket.IO for sub-second synchronization between gate scanners and the organizer control room.

### Connection & Authorization
- **Endpoint:** `ws://localhost:5000` (or `wss://qless-kxcg.onrender.com`)
- **Handshake Protocol:** WebSockets preferred; HTTP long-polling fallback.

### Client-to-Server Events
- `join_event`: Subscribes a client to an event room.
  ```json
  { "eventId": "uuid-...", "token": "jwt-token-..." }
  ```
- `leave_event`: Leaves the event room.
  ```json
  { "eventId": "uuid-..." }
  ```

### Server-to-Client Broadcast Events
- `scan_result`: Emitted to `event:${eventId}` after every check-in attempt.
  ```json
  {
    "result": "success",
    "attendee": { "name": "Rahul Verma", "email": "rahul@example.com" },
    "scanned_at": "2026-10-18T19:30:00Z"
  }
  ```
- `live_stats`: Emitted on scan state changes to update the live counter.
  ```json
  { "scanned_in": 142, "total_approved": 200 }
  ```
- `new_registration`: Emitted when an attendee registers online.
  ```json
  { "attendee_name": "Priya Sharma", "status": "pending" }
  ```

---

# 10. Frontend UI/UX Design System & Route Sitemap

The frontend implements a dark glassmorphic interface inspired by macOS and futuristic command centers.

### Visual Tokens & Palettes
- **Backgrounds:**
  - Base canvas: `oklch(0.12 0.02 260)` (obsidian deep space)
  - Card surface (`glass`): `rgba(255, 255, 255, 0.03)` with `backdrop-filter: blur(16px)`
  - Elevated card (`glass-strong`): `rgba(255, 255, 255, 0.06)` with `backdrop-filter: blur(24px)`
- **Borders & Outlines:**
  - Standard edge: `rgba(255, 255, 255, 0.08)`
  - Active focus ring (`ring-glow`): `oklch(0.7 0.18 200 / 0.4)`
- **Typography:**
  - Headings & Counters: `Space Grotesk` (700 bold, tight letter-spacing)
  - Body & Form Labels: `Inter` (400 regular, 500 medium, 600 semibold)
  - Codes, Passcodes & Tokens: `JetBrains Mono` (monospaced)
- **Status Colors:**
  - Success / Approved: Vibrant Emerald (`#10b981`)
  - Warning / Pending: Warm Amber (`#f59e0b`)
  - Destructive / Duplicate / Rejected: Vivid Crimson (`#ef4444`)
  - Primary Accent: Neon Violet / Cyan gradient (`oklch(0.65 0.22 260)`)

### Complete Route Sitemap

```
/ (Landing Page - Marketing hero, interactive demo modal, feature carousels)
│
├── /register/:slug             → Public Attendee Registration & UPI upload
├── /register/:slug/success     → Registration Confirmation & Instructions
├── /login                      → Unified Login (Club Admin & Super Admin toggle)
│
├── [Gate Check-In Portal]
│   ├── /scanner/login          → 4-Digit Passcode Volunteer Gate Access
│   ├── /scanner/ready          → Event Selection Screen (for multi-event staff)
│   └── /scanner/:eventId       → Sub-Second Mobile Camera/Upload Scanner PWA
│
├── [Club Admin Protected Area] (Requires Club JWT Auth)
│   ├── /dashboard              → Platform Overview, live event counters, recent entries
│   ├── /events                 → Event Directory (filtered by status)
│   ├── /events/new             → 3-Step Creation Wizard + Dynamic Form Builder
│   ├── /events/:id             → Live Control Room, Registrations Table, Analytics & Approvals
│   ├── /volunteers             → Passcode Generation & Volunteer Roster
│   ├── /import                 → Google Sheet Sync & Fuzzy Column Mapping Tool
│   ├── /profile                → Club Branding, Logo & Custom SMTP Settings
│   └── /pricing                → Tier Upgrade Cards (Free, Pro, Institution)
│
└── [Super Admin Portal] (Requires Super Admin Role)
    ├── /admin/dashboard        → Multi-Tenant Overview & Global Club Directory
    └── /admin/create-club      → Manual Club Provisioning Wizard
```

---

# 11. Gate Security & Cryptographic Anti-Fraud Mechanics

To prevent duplicate entries and unauthorized access:

1. **Self-Contained Signed Payloads:**
   The QR code does not contain a plain database ID. It holds a signed JSON Web Token signed with `JWT_SECRET`. Tampering with the payload invalidates the cryptographic signature immediately.
2. **Single-Use Enforcement:**
   When a pass is scanned, the backend verifies `qr_codes.scanned_at`. If `scanned_at` is non-null, entry is rejected. The response includes the prior scan time and the volunteer ID, identifying duplicate pass sharing at the gate.
3. **Audit Logging:**
   Every scan attempt—whether successful, duplicate, invalid, or rejected—is logged in the `scan_logs` table with device info, timestamps, and volunteer IDs.
4. **Offline Capability & Resilience:**
   The JWT format allows future offline scanning: scanners can cache public keys, verify signatures locally in airplane mode, and sync scan logs to the server once connectivity is restored.

---

# 12. Edge Cases, Error Handling & Resiliency Strategies

| Scenario / Edge Case | System Behavior & Fallback Strategy |
| :--- | :--- |
| **Phone Screen Broken / Glare** | Volunteer taps **Upload Image** to scan a screenshot from the gallery, or uses **Manual Entry** to look up by email or registration ID. |
| **Email Delivery Fails (Spam/Bounce)** | QR code remains accessible in the attendee's success screen URL, and organizers can re-send passes via the **Resend QR** button. |
| **Attendee Fills Sheet While Offline** | When importing Google Sheets, entries with identical emails are skipped, preventing duplicate records. |
| **Camera Access Denied by Browser** | Scanner displays clear error prompt with a direct **Upload Screenshot** button so check-in is not blocked. |
| **Volunteer Leaves Event Gate** | Organizer revokes the 4-digit code in `/volunteers` with one click, invalidating the session token immediately. |

---

# 13. Deployment, Environment & Infrastructure Setup

### Environment Variables Matrix

#### Backend (`eventflow-backend/.env`)
```ini
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://qless.vercel.app

# Database & Storage
SUPABASE_URL=https://<your-project-id>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<supabase-service-role-secret>

# Security
JWT_SECRET=<random-64-character-cryptographic-salt>

# Transactional Emails
RESEND_API_KEY=re_<resend-production-key>
RESEND_FROM_EMAIL=onboarding@resend.dev

# Payment Gateway
RAZORPAY_KEY_ID=rzp_live_<key-id>
RAZORPAY_KEY_SECRET=<razorpay-key-secret>
```

#### Frontend (`eventflow-frontend/.env`)
```ini
VITE_API_URL=https://qless-kxcg.onrender.com
```

### Deployment Commands

#### Backend (Render / Railway)
- **Root Directory:** `eventflow-backend/`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check:** `GET /health`

#### Frontend (Vercel)
- **Root Directory:** `eventflow-frontend/`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

#### Supabase Database & Storage Setup
1. Paste and run `eventflow-backend/schema.sql` in the Supabase SQL Editor.
2. In Supabase Dashboard → Storage, create bucket `eventflow-uploads` and enable **Public Read** access.

---

# 14. Future Expansion Roadmap

1. **WhatsApp Messaging Engine:**
   Dispatch entry passes and reminders via WhatsApp Business API using Twilio or Gupshup.
2. **Apple Wallet & Google Wallet Integration:**
   Generate `.pkpass` files enabling attendees to add event tickets to Apple Wallet and Google Pay with lock-screen venue notifications.
3. **NFC Smart Badges & Wristband Sync:**
   Integrate NFC cards for multi-day tech festivals, pairing QR tickets with physical wristbands at check-in.
4. **Offline Peer-to-Peer Gate Sync:**
   Use IndexedDB and WebRTC to maintain check-in operations during stadium network outages, synchronizing state between volunteer devices peer-to-peer.

---

# 15. Instructions for AI Coding Assistants

When working on this repository, follow these rules:

1. **Preserve Design Language:**  
   Do not introduce light themes, basic Bootstrap components, or generic color palettes. Use the glassmorphic tokens defined in `vcollab_design_system.md` and `index.css`.
2. **Preserve Cryptographic Integrity:**  
   Never modify the QR token generation logic in `services/qr.js` without updating the validation parser in `routes/scanner.js`.
3. **Preserve Zero-Friction Gate Experience:**  
   Never add email/password prompts to the volunteer gate scanner. Volunteers must always authenticate using 4-digit numeric codes.
4. **Respect Database Foreign Key Cascades:**  
   Deleting an event or club must automatically clean up child records (`registrations`, `qr_codes`, `volunteers`, `scan_logs`). Maintain these relationships when adding new tables.
5. **Maintain Cross-Platform Path Compatibility:**  
   Use path-agnostic handling for file uploads and storage URIs across Windows, Linux, and POSIX environments.

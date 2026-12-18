# Little Secret — private 4-person gift checker

A mobile-first static website plus a Supabase Edge Function. Four participants each submit one gift idea. The backend stores only a keyed HMAC of each gift, never the gift text or participant name. When four entries exist, everyone sees only whether any duplicate exists.

## Important privacy behavior
- Gift text is sent over HTTPS to the Edge Function, converted in memory to HMAC-SHA256, and not written to the database or logs by this app.
- Participant names are required in the form for the human experience but are discarded by the function.
- The browser receives only submission count, completion state, and duplicate true/false.
- The database has RLS enabled and no public policies. Only the Edge Function's service-role client accesses it.
- Anyone with the room URL can submit one entry from their browser. This is a small private group tool, not an identity-verified or abuse-proof service.

## One-time setup (free tiers are sufficient for a small group)

### 1. Create a Supabase project
1. Go to https://supabase.com and create a free account/project.
2. Save the database password somewhere safe.
3. In Project Settings → API, copy the **Project URL** and **anon/public key**.
4. In Project Settings → API, copy the **service_role key**. Never put this key in the website.

### 2. Create the database
1. Open SQL Editor in the Supabase dashboard.
2. Paste all of `supabase/schema.sql`.
3. Run it.

### 3. Deploy the Edge Function
Install the Supabase CLI, sign in, and link this folder to your project:
```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```
Set the two server-only secrets. Generate a long random HMAC secret (at least 32 random bytes):
```bash
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" GIFT_HMAC_SECRET="PASTE_A_LONG_RANDOM_SECRET_HERE"
```
Deploy:
```bash
supabase functions deploy gift-room
```
The function uses the platform-provided `SUPABASE_URL` automatically.

### 4. Connect the website
Edit `config.js`:
```js
window.APP_CONFIG = {
  SUPABASE_URL: "https://YOUR_PROJECT_REF.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_PUBLIC_KEY"
};
```
Do not use the service-role key here.

### 5. Publish the website
The simplest option is Netlify Drop:
1. Go to https://app.netlify.com/drop
2. Drag the project folder (the folder containing `index.html`, `app.js`, `style.css`, and `config.js`) onto the page.
3. Netlify gives you a public HTTPS URL. You can rename the site in its settings.
4. Open that URL on your phone, tap **Create room**, and share the generated room link in WhatsApp.

You can also deploy the static files to Vercel or GitHub Pages.

## How your group uses it
1. One person opens the published site and taps **Create room**.
2. They share the generated room URL using the WhatsApp button or copy it from the address bar.
3. Each of the four people opens that same URL and submits their name and one gift.
4. After the fourth submission, all open pages automatically show the group result.
5. Participants who submitted can close and reopen the same room on the same browser; their browser remembers their participant ID.

## Notes / limitations---
- Duplicate matching ignores capitalization, repeated spaces, Unicode compatibility differences, and trailing punctuation. For example, `Coffee Mug` and `coffee mug!` count as the same.
- Different wording for the same real-world gift (for example, `mug` vs `coffee cup`) will not automatically be recognized as equivalent.
- If a participant changes their gift before all four entries are in, they can resubmit from the same browser. Once all four have submitted, the room is effectively complete.
- Do not share the service-role key or HMAC secret. If the HMAC secret is lost, existing submissions can still be checked, but future comparisons must use the same secret.

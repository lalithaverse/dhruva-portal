# Dhruva Mentoring Portal — setup guide

A small web portal for the Dhruva Layer 2 mentoring group. Each participant signs in with a **user ID and password**, reads the Module 1 material, completes the self-assessment and scenario check, and writes a reflection and commitment. Mentors see everyone's progress in the **Mentor view**.

- **Cost:** ₹0 for this group size on Firebase's free (Spark) plan. No credit card is needed.
- **Time to set up:** about 45 minutes, once.
- **Skills needed:** none beyond copying and pasting. The steps below are written for a non-developer.

---

## How it works

```
Participant ──(URL + user ID + password)──► Portal page (static website)
                                                │
                                                ├─► Firebase Authentication  (checks the login)
                                                └─► Firestore database        (saves answers)
                                                       • each person reads/writes only their own record
                                                       • mentor accounts can read all records
```

| File | What it is | Do you edit it? |
|---|---|---|
| `index.html` | The whole portal: content, screens, logic | Only to change module content |
| `config.js` | Your Firebase keys, login domain, mentor list | **Yes, once** |
| `firestore.rules` | Security: who can read and write what | **Yes, once** (mentor email) |
| `firebase.json` | Hosting settings for Firebase | No |

**Demo mode:** while `config.js` has no Firebase keys, the portal runs in demo mode. Logins are `partner1`…`partner4` and `coo` with password `demo123`, plus `mentor` / `mentor123`. Answers stay in that browser. Use it to walk through the experience before going live.

---

## Step 1 — Create the Firebase project (10 min)

1. Go to **https://console.firebase.google.com** and sign in with the Peopleverse Google account you want to own the portal.
2. Click **Create a project** and name it `dhruva-mentoring` (Firebase may add a suffix). Google Analytics is optional; you can switch it off.
3. Leave the project on the **Spark (free)** plan.

## Step 2 — Turn on logins (3 min)

1. In the left menu, go to **Build › Authentication**, then click **Get started**.
2. Under **Sign-in method**, choose **Email/Password**, switch on the first toggle, and click **Save**.
3. Leave **Email link (passwordless)** switched off.

## Step 3 — Create the database (3 min)

1. Go to **Build › Firestore Database** and click **Create database**.
2. Location: choose **asia-south1 (Mumbai)**. This keeps RS & Co's data in India. You cannot change it later.
3. Start in **production mode**.

## Step 4 — Paste the security rules (3 min)

1. In Firestore, open the **Rules** tab.
2. Delete what's there and paste in the full contents of `firestore.rules`.
3. If your mentor login is not `mentor`, change `mentor@dhruva.peopleverse.in` to match it. To add more mentors, list them separated by commas: `['mentor@dhruva.peopleverse.in', 'lalitha@peopleverse.in']`.
4. Click **Publish**.

## Step 5 — Connect the portal to Firebase (5 min)

1. Click the **gear icon › Project settings**. Under **Your apps**, click the **</>** (Web) icon.
2. Give the app a nickname, e.g. `portal`. Leave "Firebase Hosting" unticked for now and click **Register app**.
3. Firebase shows a `firebaseConfig = { ... }` block. Copy the six values into `config.js` inside `firebase: { ... }`.
4. In `config.js`, check that:
   - `userDomain` is `dhruva.peopleverse.in`. This is only a label for logins, not a real website.
   - `mentors` lists your mentor user ID(s), the same accounts as in Step 4.

## Step 6 — Create the user IDs and passwords (10 min)

In **Authentication › Users**, click **Add user** for each person:

| Person | Email field in Firebase | Password | They sign in with |
|---|---|---|---|
| You (mentor) | `mentor@dhruva.peopleverse.in` | your choice | `mentor` |
| COO | `coo@dhruva.peopleverse.in` | temporary, e.g. `Dhruva@2026a` | `coo` |
| Partner 1 | `rprakash@dhruva.peopleverse.in` | temporary | `rprakash` |
| … | … | … | … |

- People type only the short user ID. The portal adds `@dhruva.peopleverse.in` for them.
- **Tip:** if you would rather use people's real email addresses as their logins, enter the real email in Firebase. They then sign in with the full address, and Firebase's "reset password" email will work for them.
- Ask everyone to use **Change password** after their first sign-in.

## Step 7 — Put it online and get the URL

Choose **one** of these two options.

### Option A — Netlify Drop (no software needed, 5 min)

1. Go to **https://app.netlify.com/drop** and create a free account.
2. Drag the whole portal folder (`index.html`, `config.js` and the other files) onto the page.
3. Netlify gives you a URL like `https://dhruva-xyz.netlify.app`. In **Site settings** you can rename it, e.g. `dhruva-rsco.netlify.app`.
4. **Required:** in Firebase, go to **Authentication › Settings › Authorized domains**, click **Add domain**, and enter your Netlify address (without `https://`). Without this, sign-in will fail.
5. To update the portal later, drag the folder onto the site's **Deploys** page again.

### Option B — Firebase Hosting (one command line, 10 min)

1. Install Node.js from https://nodejs.org (LTS version).
2. Open Terminal (Mac) or Command Prompt (Windows) in the portal folder and run:
   ```
   npm install -g firebase-tools
   firebase login
   firebase use --add          (pick your dhruva-mentoring project)
   firebase deploy
   ```
3. Your URL is `https://<project-id>.web.app`. This domain is already authorised for sign-in.
4. `firebase deploy` also publishes `firestore.rules`, so you can skip pasting them by hand in future.

### Optional — your own address (e.g. `dhruva.peopleverse.in`)

Both Netlify and Firebase Hosting let you add a custom domain under their domain settings. You add one DNS record at your domain registrar. Remember to add the new domain to Firebase **Authorized domains** too.

## Step 8 — Test, then invite

1. Sign in as a test participant, answer a few items, and sign out.
2. Sign in as `mentor`. The **Mentor view** tab should list the test person.
3. Delete the test user and their record: open **Firestore › responses**, then delete the document.
4. Send each participant a message like this:

> **Dhruva Mentoring – Module 1**
> Portal: https://dhruva-rsco.netlify.app
> User ID: rprakash · Temporary password: (sent separately)
> Please complete the reading, self-assessment and scenario check before our session on ___, and change your password after your first sign-in.

---

## Day-to-day

| Task | Where |
|---|---|
| See progress before a session | Sign in as mentor › **Mentor view** |
| Someone forgot their password | **Real-email logins:** Authentication › Users › ⋮ › **Reset password** emails them a link. **Short user IDs:** there is no inbox to send a link to, so delete the user and add them again with the same ID. The new account starts with a blank record, but their old answers stay in Firestore under the old record and you can still read them there. Using real emails avoids this. |
| Add a participant | Authentication › Add user, then send them the URL and login |
| Remove access | Authentication › Users › ⋮ › **Disable account** |
| Export answers | Firestore › responses › open each document; or ask Claude to build an export button |
| Add Module 2 | Duplicate the content blocks in `index.html` (CHAPTERS, SA, QUIZ), then redeploy |

## Security summary

- Logins are handled by Google Firebase Authentication. Passwords are never stored in the portal.
- Database rules let each participant read and write only their own record. Mentor accounts listed in the rules can read all records but cannot change them.
- The Firebase keys in `config.js` are designed to be public. Protection comes from the rules.
- Data is stored in the Mumbai region (asia-south1) if you chose it in Step 3.
- Keep the Firebase project owned by a Peopleverse account, and add a second Peopleverse admin under **Project settings › Users and permissions** so access isn't tied to one person.

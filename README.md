# Dhruva Mentoring Portal — go live on Railway

Everything lives in one place. Railway runs the portal, keeps the logins and saves the answers. You create and manage user IDs and passwords **inside the portal**, so there is no other console to use.

**What you need:** a GitHub account and a Railway account (both free to start). About 20 minutes.

**Files in this folder**

| File | What it is |
|---|---|
| `index.html` | The portal: content, screens, assessments, mentor view |
| `server.js` | Handles logins and saves answers (no extra software needed) |
| `package.json` | Tells Railway how to start the portal |
| `.gitignore` | Housekeeping (hidden file, optional) |
| `README.md` | This guide |

---

## Step 1 — Put the files on GitHub (5 min)

1. Go to **github.com** and sign in (or create a free account).
2. Click **+** (top right) → **New repository**. Name it `dhruva-portal`, choose **Private**, and click **Create repository**.
3. Click **"uploading an existing file"**.
4. Drag in `index.html`, `server.js`, `package.json` and `README.md`, then click **Commit changes**.

## Step 2 — Create the app on Railway (3 min)

1. Go to **railway.com** and click **Login** → **Login with GitHub**.
2. Click **New Project** → **Deploy from GitHub repo**. Allow Railway to see your repositories if it asks, then pick **dhruva-portal**.
3. Railway starts building on its own. A box called **dhruva-portal** appears on the screen.

## Step 3 — Set your mentor password (2 min)

1. Click the **dhruva-portal** box → open the **Variables** tab → **New Variable**.
2. Name: `ADMIN_PASSWORD` · Value: a strong password of your choice.
3. Click **Add**. Railway restarts the app.

Your mentor login is now: user ID **`mentor`** + the password you just set.

## Step 4 — Add storage so answers are kept (2 min)

Without this step, answers are wiped whenever Railway restarts the app.

1. Right-click on an empty part of the project screen (or press **Ctrl+K** / **Cmd+K** and type *volume*) → **Volume**.
2. Connect it to **dhruva-portal** and set the **Mount path** to `/data`.
3. Click **Deploy**, or **Apply changes** if Railway shows that button.

## Step 5 — Get your web address (1 min)

1. Click the **dhruva-portal** box → **Settings** → **Networking** → **Generate Domain**.
2. Railway gives you an address like `https://dhruva-portal-production.up.railway.app`.

## Step 6 — Sign in and create the logins (5 min)

1. Open your address and sign in as `mentor`.
2. Go to the **Mentor view** tab and scroll to **Manage logins**.
3. Under **Add a login**, enter a user ID (e.g. `rprakash`), their name and a temporary password, then click **Add login**. Repeat for each person.
4. Send each person the address, their user ID and their temporary password (send the password separately). Ask them to click **Change password** after their first sign-in.

**Test first:** create a test login, sign in with it, answer a few questions and sign out. Then sign in as `mentor` and check that the test person appears in the Mentor view. Afterwards, select the test login under *Reset password or remove* and click **Remove login**.

---

## Adding the Peopleverse logo

Upload the logo image to the same GitHub repository and name it exactly **`logo.png`** (`logo.jpg` or `logo.svg` also work, but then change `src="logo.png"` in `index.html` to match). Until the file is there, the portal shows the PEOPLEVERSE wordmark in text.

## Opening modules for participants

Sign in as `mentor` › **Mentor view** › **Module access**. Tick a module and click **Save module access**. Its card on the programme page turns into a link for everyone. Mentors can preview a module before it opens by using **Mentor preview** on its card.

## Day-to-day

| Task | How |
|---|---|
| See progress before a session | Sign in as `mentor` › Mentor view (refreshes every 30 seconds) |
| Add a participant | Mentor view › Manage logins › Add a login |
| Someone forgot their password | Mentor view › Reset password or remove › choose the person › type a new temporary password › Reset password |
| You forgot the mentor password | Railway › Variables › change `ADMIN_PASSWORD` › the app restarts with the new password |
| Remove someone's access | Mentor view › choose the person › Remove login (click twice to confirm). Their answers stay visible to you. |
| Change the content | Edit `index.html` on GitHub (pencil icon › Commit changes). Railway republishes automatically. |
| Use your own address (e.g. `dhruva.peopleverse.in`) | Railway › Settings › Networking › Custom Domain, then add the DNS record it shows you at your domain provider |

## Cost

Railway's free plan suits services that can sleep when idle. The portal wakes up when someone opens it, so the first page load may take a few seconds. For an always-on portal, the Hobby plan costs about US$5 a month. Check railway.com/pricing for current terms.

## Security summary

- Passwords are stored only as salted hashes (scrypt). Nobody, including you, can read them.
- Each participant can read and change only their own answers. Only mentor logins see everyone's.
- Sign-in sessions last 30 days. Resetting a password signs that person out everywhere.
- After 8 wrong passwords, that user ID is locked for 5 minutes.
- Railway serves the site over HTTPS. All data is kept in the volume attached in Step 4.
- **Backups:** in Railway, open the volume and use **Backups** to take a snapshot before major changes (available on paid plans). Alternatively, ask Claude to add an "Export all answers" button to the Mentor view.

# O. Abayomi & Associates, Content Manager

Everything on the website can be changed from the portal. No code, no files, no downloads.

---

## 1. Opening the portal

Link: `https://john00-hub.github.io/abayomi-preview/admin/`

1. Enter the email address registered to the account.
2. Enter the password.

Access is limited to named staff accounts. Public sign-up is disabled, so nobody can create an account from the page.

---

## 2. What the screen tells you

| Indicator | Meaning |
|---|---|
| **Saved** (top bar) | Every change is in the database. Nothing is only in the browser. |
| **Unsaved changes** | A change was just made and the automatic save is in progress. It saves by itself within about a second. |
| **The website is showing this version** (green) | The public site and the editor hold the same words. |
| **The website is showing an earlier version** (amber) | The editor has newer words that are not public yet. Press **Publish**. |

There are two copies of the content at all times:

- **Draft** is what you are editing. Saving a draft changes nothing for the public.
- **Published** is what visitors see. Only pressing **Publish** changes it.

---

## 3. Making a change

1. Choose a section on the left. The sections run top to bottom: brand and menu, opening screen, about the firm, services, why work with us, our approach, disputes, lawyers, office and hours, contact and form, footer, search and sharing.
2. Type in the field. The preview on the right updates as you type.
3. Wait for **Saved**.
4. Press **Publish** when you are ready for the world to see it. Confirm in the dialog.

Every section of the page is covered, header to footer, including menu labels, button text, phone numbers, office hours, the enquiry form labels, the small print and the copyright line.

Lists (menu items, services, lawyers, office hours, social links) can be added, removed and reordered.

### The office map

**Office and hours** also holds the map that appears under the office section. The map is drawn from **Map address**: type the building and street the way you would type it into Google Maps, and the map moves to that place. **Map zoom** controls how close it sits, 16 is a few streets wide and 18 is closer in. The caption and the link label beneath it are editable too.

The map opens on the firm's own Google listing, so it shows the business name, address and rating that clients see when they search for the firm.

---

## 4. Things that cannot break the site

- **Restore starting text** puts every word back to how the site was originally written.
- **Version history** keeps every saved version. You can put an old version back in the editor, or publish it straight to the site.
- **Backups** lets you download a plain copy of all the words for your own records.
- If publishing goes wrong, the previous published version is still in the history.

---

## 5. People and access

Two roles:

- **Administrator** can edit, publish, restore old versions, change other people's roles and suspend access.
- **Editor** can edit and save drafts, but cannot publish and cannot see or change who has access.

Only an administrator sees the People and access page and the Change log.

To add a person: create their account in the Supabase dashboard (Authentication, Users, Add user), then add them on the People and access page with the role you want. To take access away, use **Suspend access**; their account remains but they can no longer use the portal or change anything.

Every save, publish, role change and suspension is recorded in the **Change log** with the email address and the time.

---

## 6. Passwords

- Change your password under **My account**. Passwords are stored by the authentication service, never in the page.
- If a password is forgotten, an administrator resets it from the Supabase dashboard. There is no self-service reset link, by design, because the portal has no public sign-up.
- Two-step verification is not enabled. Sign-in is email address and password only.

## 7. How the website reads its words

The page loads instantly with the copy built into it, then asks the database for the published version and repaints if it has changed. A visitor never sees a blank page, and a failed request leaves the last good copy on screen.

The database allows the public to read the published version and nothing else. It returns no drafts, no history and no staff list.

---

## 8. What is protected by what

| | Public visitor | Editor | Administrator |
|---|---|---|---|
| See the published words | yes | yes | yes |
| See the draft | no | yes | yes |
| Save a draft | no | yes | yes |
| Publish | no | no | yes |
| Restore an old version | no | no | yes |
| Change roles, suspend access | no | no | yes |
| Read the change log | no | no | yes |

These limits are enforced by the database, so they hold even if somebody opens the browser console and tries to call the service directly.

---

## 9. Housekeeping

- **Automatic backups.** Every save is kept in the version history, so there is nothing to schedule. Supabase also takes daily database backups on the project's plan.
- **Suspending a leaver.** Suspend access on the People and access page. Do not delete the account unless you also want the change log entries to lose their author name.
- **Adding a section to the page** (a new block of design, not just new words) is the only job that needs a developer.

---

## 10. Technical notes for a developer

- **Database.** Supabase project `oabayomi-chambers`, ref `sfmaumngtevvjbfaqxor`, region eu-west-1.

---

## 11. Accounts as handed over

| Person | Email | Role |
|---|---|---|
| Olusegun Abayomi | soabayomi2013@gmail.com | Administrator |

The password was set during handover and is given separately, not in this document. Change it under **My account** at first sign-in.

A test editor account (`soabayomi2013+editor@gmail.com`) exists and can be used to see what an editor sees. Suspend or delete it once the firm has its own second user.

- **Tables.** `site_content` (one row each for `draft` and `published`, a single JSON document), `site_content_history` (written by a trigger on every save), `staff` (user, role, active flag), `audit_log`.
- **Security.** Row level security on all four tables. Public read is restricted to `state = 'published'`. Writes require an active staff row. Publishing requires the `admin` role.
- **Functions.** `restore_version`, `publish_version`, `is_staff`, `is_admin`.
- **Client files.** `oa-config.js` holds the project URL and the publishable key only. That key is designed to be public; the database is what enforces access.
- **Site loading.** `oa-fetch.js` fetches the published row, merges it over the embedded copy, and repaints. The Content Manager pushes its draft into the preview frame, which sets `OA_EDIT_MODE` so the published copy can never paint over unsaved work.

---

*Prepared for O. Abayomi & Associates.*

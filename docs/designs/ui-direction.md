# Interface direction: Workbench

**DM-01 result, December 3, 2026. The owner chose the direction; the screens are mock-ups and nothing is built yet.** This records what was decided, the colors and type, the reusable parts, and what [DM-03](../../ROADMAP.md#ui-design-and-marketing) must check when it brings the design into the app. The current interface is unchanged.

The direction was explored in [Ploy.ai](https://ploy.ai/) from a brief written against v0.31.0. Ploy drew three directions, then thirteen boards and a landing page in the chosen one. Three more boards were drawn by hand from the same colors and type after the Ploy credits ran out. Every board uses made-up sample content. The board pictures are kept outside this repository because of their size (about 25 MB).

## What the owner decided

| Date | Decision |
| --- | --- |
| Nov 29, 2026 | Direction **Workbench**: minimal, cool greys, one cobalt accent, mono labels, a left sidebar on a laptop. A serif direction and a warmer, more colorful one were set aside. |
| Nov 29, 2026 | Each role chip (Owner, Administrator, Member) has its own color. The label always stays. |
| Nov 29, 2026 | The second-language line is a setting. An administrator can turn it off or change it to another language. |
| Nov 29, 2026 | A profile has a picture and a wide cover background. A profile with neither must still look finished. |
| Nov 30, 2026 | Invitations are delivered inside Postern: an owner enters an email or public @handle, and the person joins from an Invitations list on My Posterns. Copied codes remain only for older invitations. |
| Nov 30, 2026 | The second language is set per Postern by its administrator. The operator sets it for sign-in, My Posterns and profile. |

## Rules that do not change

1. The logo is used as supplied. The door in the "n" is the only green in the header and is never recolored to show a status. See the [logo kit](../brand/logo/README.md).
2. Google's sign-in button is Google's own and is not restyled.
3. An account is not access. No screen may suggest that signing up lets someone into a Postern.
4. Refusals do not leak. A Postern that does not exist and one the person cannot enter look the same, and a no-access screen never shows a Postern's name, owner or contents.
5. A refusal from one Postern never signs the person out of their account. Every no-access screen offers a way back to My Posterns.
6. Profiles are private until published. Email is never public.
7. Phones first: everything works at 375 px wide, tap targets are at least 44 px tall, and keyboard focus is always visible.
8. Light and dark themes, both.
9. No layout may depend on the second-language line. Every screen must look right with it off and with it on.
10. American dates on every device, such as "Nov 29, 2026, 5:00 PM".
11. The owner's receipt for an invitation reads the same whether or not that person has an account, so no screen may reveal that an account exists.
12. Deleting an account needs the person to type DELETE.
13. The certificate card, the medals and the seal are fixed artwork. So are the stamp inside a document page and the browser's own video control bar.

## Colors

| Token | Use | Light | Dark |
| --- | --- | --- | --- |
| Background | Page | `#F6F7F9` | `#0E0F12` |
| Surface | Cards, sidebar, fields | `#FFFFFF` | `#16181D` |
| Subtle | Chip, active menu item | `#F1F3F6` | `#1F232A` |
| Border | Hairlines | `#E2E5EA` | `#262A31` |
| Border strong | Fields, second button | `#C9CED6` | `#3A3F49` |
| Text | Ink | `#171717` | `#F2F3F5` |
| Text muted | Second-language lines, help | `#5B616E` | `#9AA1AD` |
| Accent | Main button, focus ring, links | `#2F54EB` | `#7C95FF` |
| On accent | Text on the main button | `#FFFFFF` | `#0E0F12` |
| Notice | Notice background | `#EEF2FF` | `#151B33` |
| Door green | The logo's door, progress bars, "Passed" | `#007A55` | `#00BC7D` |

Role chips, as label color on chip color:

| Role | Light | Dark |
| --- | --- | --- |
| Owner (violet) | `#6D28C9` on `#F2EAFE` | `#D3B8FF` on `#2B1F45` |
| Administrator (amber) | `#8A4500` on `#FDEFD9` | `#F7C27E` on `#36260F` |
| Member (rose) | `#A8174B` on `#FDE8EF` | `#FFA3C2` on `#3D1A28` |

Contrast ratios, computed from the values above (body text needs 4.5):

| Pair | Light | Dark |
| --- | --- | --- |
| Text on page, on surface | 16.7, 17.9 | 17.3, 16.0 |
| Muted text on page, surface, subtle | 5.8, 6.2, 5.6 | 7.4, 6.8, 6.1 |
| Accent as link text on surface, on page | 5.9, 5.5 | 6.4, 6.9 |
| Main button label | 5.9 | 6.9 |
| Role chip labels | 6.2 to 6.4 | 8.2 to 9.0 |
| Door green as text on surface | 5.4 | 7.2 |
| Field edge against surface | 1.6 | 1.7 |

The muted grey fixes today's secondary text, which measures about 4.3 against the current page background. The field edge is under the 3.0 usually asked of a control's boundary; DM-03 decides whether to darken it.

Colors the boards use without a stated value: the red text of "Remove from Postern" and "Delete account", and the amber of the warning box and of the "needs new data" tag. DM-03 chooses these and checks each for 4.5.

Colors that stay as they are today: the four post status badges (Draft amber, Publishing blue, Published green, Archived grey) and the award artwork. Passing is green and not passing is amber. Red is not used for refusals.

## Type

| Style | Face and weight | Size / line height |
| --- | --- | --- |
| Display (page title) | Geist 600, letter-spacing -0.02em | 28/34 on phones, 36/42 on a laptop |
| Heading | Geist 600 | 20/28 |
| Postern title | Geist 600 | 17/24 |
| Body | Geist 400 | 15/22 |
| Second-language line | Noto Sans Thai 400 for Thai | 0.86 of the English size |
| Small | Geist 400 | 13/18 |
| Label (role chips, tags) | Geist Mono 500, capitals, letter-spacing +0.06em | 11/16 |
| Code (handles, IDs) | Geist Mono 500 | 15/22 |

The app loads no web font today, so this adds font files to the bundle.

Licenses, read at the sources on Dec 3, 2026:

- Geist and Geist Mono ([vercel/geist-font](https://github.com/vercel/geist-font)): SIL Open Font License 1.1, no reserved font name declared.
- Noto Sans Thai ([notofonts/thai](https://github.com/notofonts/thai)): SIL Open Font License 1.1, "Copyright 2022 The Noto Project Authors", no reserved font name declared.
- The license allows the font files to be bundled with Postern and served from its own host when the copyright notice and the license text go with them. The fonts stay under the OFL; they are not relicensed with Postern's code.
- When the fonts are added: put each `OFL.txt` under [docs/licenses](../licenses/README.md) as was done for Outfit, and list them in `NOTICE` and in the browser notice file.
- Geist's repository carries two license files with different copyright lines. Ship the file that comes with the font files actually used.
- A second language other than Thai needs its own typeface decision.

## Shape and layout

- Corners of 8 to 10 px on cards, fields and buttons. Hairline borders and almost no shadow.
- Phones: a top bar with the logo and the account picture, and one column.
- Laptop: a left sidebar with the logo, "Posterns", "Profile", and the account menu at the bottom. Signed out, the sidebar holds only the logo. Public pages (the landing page, a public profile, the privacy and terms pages) have no sidebar.
- Inside a Postern: a link back to My Posterns and the Postern's name. "Update selfie" and "Admin" are actions of that Postern. "Sign out" lives in the account menu.
- "Open Postern" and similar row actions are full-width rows at least 44 px tall.
- The boards do not define a spacing scale, content widths or a focus-ring thickness. Keep today's unless a board shows otherwise.

## Parts to build once

| Part | Notes |
| --- | --- |
| Top bar; left sidebar with the account menu | Replaces today's two shells (account screens with a header, a Postern's own screens without one). |
| Buttons | Main (cobalt), second (outlined), quiet (text link), and a serious one (red text, outlined) for actions that take access away. |
| Field, checkbox, radio row, two- or three-way choice | |
| Role chip in three colors | |
| Postern card with a full-width "Open Postern" row | Title and role only; see "Needs new server work". |
| Invitations panel | Waiting, none, joining. |
| Notice, warning, "needs new data" tag | |
| Empty state with the dashed arch | "Nothing yet" is calm and is not an error. |
| The three kinds of "no" | Not for you (a shut door, "Back to My Posterns" first), not right now (a clock, "Try again" first), nothing yet (the dashed arch). |
| Closed line that opens | Older invitation codes; role and expiry of an invitation. |
| Confirmation card | Every change to roles, sharing and ownership is confirmed first. |
| Cover and profile picture | With the no-picture fallback: an initial and a plain cover. |
| Progress bar, quiz trail buttons, status pills, result card | Training screens. |
| Data table | Sortable headings, summary tiles, tabs, and one card per person on a phone. |
| Second-language setting | Off, or one of a list of languages. |

Icons stay the existing line set (24 px grid, 2 px stroke, round ends, the arch shape repeated).

## Screens drawn, and the code they replace

| Board | Drawn by | Today's code in `dashboard/web/src/` |
| --- | --- | --- |
| 1 Sign-in, with sign-up closed, Terms changed, service unreachable, and the chat-app screen | Ploy | `accounts.tsx`, `landing.tsx` |
| 2 My Posterns, with invitations, the empty state and the second-language setting | Ploy | `spaces.tsx`, `accounts.tsx` |
| 3 Profile: editor and public profile | Ploy | `accounts.tsx` |
| 4 Inviting and joining | Ploy | `spaces.tsx` |
| 5 No access: six states | Ploy | `refusal.tsx`, `spaces-api.ts`, `accounts.tsx` |
| 6 Reviewing the Terms | Ploy | `terms.tsx` |
| 7 Managing members and leaving | Ploy | `memberships.tsx` |
| 8 Entering a Postern as staff: agreements and selfie | Ploy | `consent.tsx`, `selfie.tsx` |
| 9 Training home | Ploy | `grid.tsx`, `guide.tsx`, `contents.tsx`, `quiz.tsx`, `honors.tsx` |
| 10 Reading a document and watching a video | Ploy | `reader.tsx`, `video.tsx` |
| 11 Chapter quiz and Final Exam | Ploy | `quiz.tsx` |
| 12 Badges and certificate | By hand | `honors.tsx` |
| 13 The administrator's posts and a post's report | Ploy | `admin.tsx`, `report.tsx` |
| 14 Staff progress, denied sign-ins, enrollment photos | Ploy | `training-progress.tsx`, `report.tsx`, `selfie.tsx` |
| 15 The owner's tools: create a Postern, groups and sharing, ownership transfer | By hand | `spaces.tsx`, `sharing.tsx`, `ownership.tsx` |
| 16 Files inside a Postern, and a long text page | By hand | `space-content.tsx`, `privacy.tsx` |
| Landing page | Ploy | None yet; see the [copy drafts](positioning-and-launch-copy.md). |

Each board shows the screens at 375 px and at 1280 px, with one view in dark. Boards for screens that carry Thai today also show them with the second line off.

## Needs new server work

The boards show these, and the server does not provide them today:

1. Profile picture upload and the profile cover. Today the picture comes from Google and there is no cover.
2. The second-language setting, per Postern and for the account screens.
3. Names and pictures in the member list. Today a member is an account ID with a role, on purpose; see the [membership runbook](../runbooks/membership-management.md). Showing names needs a privacy decision first.
4. The Invitations list on My Posterns. It is being built separately and is not in this repository at the time of writing.

A Postern card has only a title and the person's role to show. A cover, an owner name, counts or last activity would also need new data.

## Known errors in the mock-ups

- **Thai.** Thai lines that the app does not already have are drafts and need a native reader, including the Thai for "My Posterns". The hand-drawn boards use only the app's existing Thai.
- **Training home.** Its sample data disagrees with itself: the quiz trail shows a chapter passed that the contents show unfinished.
- **Staff progress.** One sample person has 2 of 9 quizzes passed and a certificate, which cannot happen.
- **The administrator's posts.** "Category" is drawn as a list to choose from; today it is free text. Archiving is drawn with a main-color confirm button while removing a member uses the red-text button. Pick one treatment for actions that take access away.
- **Landing page.** Its app pictures are these mock-ups, including closed-pilot screens. A published page needs real screenshots of what is shipped. Its door picture uses the roles of private Posterns, which are not deployed. Its middle column reads "In a closed pilot" and lists private Posterns, although only accounts and profiles have been piloted. Its quiz buttons are dark where the app boards use green. Its main button is "Get it on GitHub"; since the owner's [December 5 decision](positioning-and-launch-copy.md#owner-decisions-december-5-2026) the main button is "Try the open pilot".
- **Sample content.** Names, account IDs, invitation rows and Postern titles are made up.

## What DM-03 must check

- Phone and keyboard use on every changed screen, in both themes, with the second line off and on.
- What a published profile shows, and that nothing else became public.
- That access behaves exactly as before: the same refusals, the same wording about what is recorded, and no new way to learn that a Postern or an account exists.
- Every wording change. Wording about access, privacy and recording is a product claim, so each change from today's text needs the owner's approval.
- Font files, their license files and the notices.

## A starting point for the code

`dashboard/web/src/index.css` already defines `--page`, `--surface` and `--text` for both themes. The tokens above fit the same pattern. This block is a proposal, not something a board specifies:

```css
:root {
  --page: #F6F7F9; --surface: #FFFFFF; --subtle: #F1F3F6;
  --border: #E2E5EA; --border-strong: #C9CED6;
  --text: #171717; --text-muted: #5B616E;
  --accent: #2F54EB; --on-accent: #FFFFFF; --notice: #EEF2FF;
  --door: #007A55;
  --role-owner: #6D28C9; --role-owner-bg: #F2EAFE;
  --role-admin: #8A4500; --role-admin-bg: #FDEFD9;
  --role-member: #A8174B; --role-member-bg: #FDE8EF;
}
:root[data-theme="dark"] {
  --page: #0E0F12; --surface: #16181D; --subtle: #1F232A;
  --border: #262A31; --border-strong: #3A3F49;
  --text: #F2F3F5; --text-muted: #9AA1AD;
  --accent: #7C95FF; --on-accent: #0E0F12; --notice: #151B33;
  --door: #00BC7D;
  --role-owner: #D3B8FF; --role-owner-bg: #2B1F45;
  --role-admin: #F7C27E; --role-admin-bg: #36260F;
  --role-member: #FFA3C2; --role-member-bg: #3D1A28;
}
```

Most of the change lands in the shared parts in `ui.tsx` (`Button`, `Panel`, `Field`, `Message`) and `spaces-ui.tsx`; the screens mostly reuse them.

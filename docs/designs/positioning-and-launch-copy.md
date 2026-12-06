# Positioning, landing page copy and launch copy

**DM-02 drafts, December 3, 2026. Drafted in [Ploy.ai](https://ploy.ai/) from the facts below and checked against the README and the roadmap. On December 5, 2026 the owner chose option A and decided to announce when sign-up opens, with an open pilot behind the buttons ([decisions](#owner-decisions-december-5-2026)). The copy is not approved yet, and nothing here is published.** The landing page was drawn in the [Workbench direction](ui-direction.md) using option A.

## Facts the copy must keep apart

Postern's public claims have to separate what exists from what is planned. Every line below was checked against [README.md](../../README.md) and [ROADMAP.md](../../ROADMAP.md) at v0.31.1.

| Available today (open source, self-hosted) | Built, not open to the public | Planned, in roadmap order, with no dates |
| --- | --- | --- |
| A private reading room an organization runs on its own computer: documents, photos, videos and training for the people on its list | Accounts and profiles: one account, one profile, and My Posterns. A closed pilot passed; new sign-ups are closed | Read-only access for AI agents an owner approves |
| Google sign-in; the organization's own list decides who gets in and their role | Private Posterns: an owner creates a space, invites people, groups them and shares each resource with chosen people. Built and tested in isolation; not deployed | A folder client: share a chosen folder from a connected device |
| Document pages stamped with the reader's identity and the time; the viewer's identity over videos | | Screen sharing inside a Postern, approved by the host |
| Records of sign-ins, pages served and video playback for administrators | | Bounded compute: one computation the owner approved |
| Chapter quizzes, a final exam, badges and a printable certificate, in English and Thai | | A hosted service, with a free tier planned and no prices set |
| Runs on a Mac; Linux is being rehearsed and is not yet a supported production host | | |

The copy does not claim:

- That AI agents can use Postern today, or any date for a planned item.
- That Postern prevents copying, screenshots, recording or leaks. Stamps discourage casual sharing; they cannot stop a screenshot.
- That it is secure, unhackable or certified.
- That a served page or a played video proves it was read, watched or understood.
- That sign-up is open, or that accounts and private Posterns are available to everyone.
- That Linux is supported for production.
- Prices, customer names, logos, testimonials or user numbers.

Calls to action that are true today: "Get it on GitHub" for self-hosting, and "Sign in" for people who already have an account. The landing page is published only when sign-up opens; from that day "Try the open pilot" and "Sign in" lead to the open pilot.

## Positioning

### Who it is for

- **First:** the owner or manager of a small organization who trains staff and shares internal documents, and has someone who can run software on a Mac.
- **Second:** technical people who want an open-source reading room they run, read and change themselves.

### The problem

"Our handbooks and training videos get passed around in chat groups, and we lose track of who has them. We want a place only our own people can open, where we can see what was opened and when."

### Three options

#### A. The door

- **Headline:** Your documents. Your list decides who gets in.
- **Sub-line:** Postern is an open-source reading room you run yourself. Only the people on your list get in to read, watch and train.
- **Who it wins:** owners who already worry about who has their files and want one plain rule they can explain to staff.
- **Risk:** "who gets in" can be heard as a promise that nothing leaks, so the page must say plainly what stamps and records cannot do.

#### B. One place

- **Headline:** Everything shared with you, in one place.
- **Sub-line:** One Google sign-in opens My Posterns: every private space you were invited to, with its documents, videos and training.
- **Who it wins:** people invited into several Posterns, and the owners who invite them.
- **Risk:** accounts and My Posterns are in a closed pilot with sign-ups closed, and private Posterns are not deployed, so the lead promise is one most readers cannot use today.

#### C. People now, agents planned

- **Headline:** For your people today. AI agents: planned.
- **Sub-line:** Run a private reading room for documents, videos and training today. Planned: read-only access for AI agents you approve.
- **Who it wins:** technical readers who follow AI tools and want to watch the project grow.
- **Risk:** it puts the most attention on something that does not exist yet, pulls in the wrong readers, and is the easiest place to break the rule on AI claims.

### Recommendation

Lead with A, the door. It describes only what the self-hosted version does today, and it matches the name and the door in the logo, so the story and the brand say the same thing. B and C both lead with parts that are not open yet or only planned, so keep them for later, when those parts open.

**Chosen on December 5, 2026: A.**

## Landing page copy

Option A, section by section in page order, under 600 words. The *Picture* lines are layout notes for the Workbench direction.

### Hero

**Your documents. Your list decides who gets in.**

Postern is an open-source reading room. Run it yourself, or try the open pilot. Only the people on your list get in to read, watch and train.

Buttons: **Try the open pilot** (main, opens the pilot's sign-up page) · **Get it on GitHub**

Under the buttons: *The open pilot runs on a single machine and may sometimes be down.*

Top bar: **Sign in**, which opens the pilot's sign-in page.

Alternates:

- B: **Everything shared with you, in one place.** One Google sign-in opens My Posterns: every private space you were invited to, with its documents, videos and training. *(Not open to the public yet. Use only once it opens.)*
- C: **For your people today. AI agents: planned.** Run a private reading room for documents, videos and training today. Planned: read-only access for AI agents you approve.

*Picture: the 1280 px Workbench view of a training home with sample content, left sidebar, cobalt main button; the logo's door is the only green.*

### How it works

1. **Run it.** Install Postern from GitHub on a Mac your organization controls.
2. **Make your list.** Add each person's Google account and give them a role.
3. **Share.** Add documents, photos, videos and training. People on your list sign in with Google.

*Picture: three numbered cards in a row, mono step numbers, one line icon each built on the arch.*

### What you can share today

- **Documents**, shown as page pictures stamped with the reader's identity and the time.
- **Videos**, played with the viewer's identity over the picture.
- **Photos.**
- **Training:** chapter quizzes, a final exam, badges and a printable certificate, in English and Thai.

*Picture: two 375 px phones side by side, a stamped document page and the quiz trail.*

### You decide who gets in

A postern is a small side door. Yours opens for the people on your list. A Google account alone opens nothing: your list decides who gets in and what role they have.

*Picture: the logo's arch door as one large simple shape beside a short sample list with mono role chips.*

### What it records, and what that does not prove

Administrators can see sign-ins, pages served and video playback. A served page shows that a page reached someone. It does not show that they read or understood it. Chapter quizzes add a check of what people remember.

Stamps discourage casual sharing. They cannot stop screenshots or recording.

*Picture: an administrator's activity list in Geist Mono, with a plain notice box holding the "does not prove" line.*

### Open source, run it yourself

Postern is open source under MIT or Apache-2.0, your choice. Run it on your own Mac, read the code and change it. Linux is being rehearsed and is not yet supported for production.

Button: **Get it on GitHub** · github.com/nerdymatters/postern

*Picture: a mono code block with the repository address and the license names; no illustration.*

### What exists, and what is coming

| Available today | Built, not open yet | Planned |
| --- | --- | --- |
| Self-hosted reading room | Accounts and profiles: one account, one profile, My Posterns (closed pilot) | 1\. Read-only access for AI agents you approve |
| Google sign-in; your list sets who gets in and their role | Private Posterns: create a space, invite and group people, share each resource with chosen people (not deployed yet) | 2\. A folder client: share a chosen folder from a connected device |
| Stamped page pictures; identity over videos | New sign-ups are closed | 3\. Screen sharing inside a Postern, approved by the host |
| Records of sign-ins, pages served and video playback |  | 4\. Bounded compute: one computation the owner approved |
| Quizzes, final exam, badges and certificate, in English and Thai |  | 5\. A hosted service, with a free tier planned |
| Runs on a Mac; MIT or Apache-2.0, your choice |  |  |

Planned items are listed in order and have no dates.

*Picture: a plain three-column table with hairline borders and a grey mono PLANNED chip on each planned row; no green.*

### Questions

**Can AI agents use it?** No. Read-only access for AI agents you approve is planned. It has no date.

**Does it stop screenshots?** No. Stamps discourage casual sharing. They cannot stop screenshots or recording.

**Is there a hosted version?** Not yet. A hosted service is planned, with a free tier planned. No prices are set.

**Can I sign up?** Not yet. Accounts are in a closed pilot, and new sign-ups are closed. You can run your own Postern today.

**What does it run on?** A Mac today. Linux is being rehearsed and is not yet supported for production.

**Does a served page prove someone read it?** No. It shows the page was served to them. Chapter quizzes check what people remember.

*Picture: one column of questions, the first one open, hairline dividers.*

### Footer

postern (wordmark) · GitHub · License · Privacy · Terms · Sign in

*Picture: the wordmark on the left, five text links on the right, a hairline above.*

## Launch copy

### Short descriptions

**One sentence:** Postern is an open-source reading room an organization runs on its own computer, where only the people on its list can read its documents, watch its videos and do its training.

**Paragraph:** Postern is an open-source reading room you run on your own Mac. People sign in with Google, and your list decides who gets in and what role they have. Documents carry the reader's identity and the time. Videos carry the viewer's identity. Training comes with chapter quizzes, a final exam and a certificate, in English and Thai.

### Announcement post

**Postern is open source**

The code is on GitHub, under MIT or Apache-2.0, your choice.

Postern is a private reading room that an organization runs on its own computer. It holds documents, photos, videos and training, and only the people on your list get in.

Many small teams keep handbooks and training videos in chat groups and shared folders. Files get passed on, and nobody can say who has seen what. We wanted something plainer: a door, and a list.

What it does today:

- People sign in with Google. Your list decides who gets in and what role they have.
- Documents are shown as page pictures stamped with the reader's identity and the time. Videos play with the viewer's identity over the picture.
- Administrators can see sign-ins, pages served and video playback.
- Training has chapter quizzes, a final exam, badges and a printable certificate, in English and Thai.

What it does not do: stamps discourage casual sharing, but they do not stop screenshots or recording. A served page shows that a page reached someone. It does not prove they read it.

Postern runs on a Mac today. We are rehearsing Linux, and it is not yet supported for production.

Accounts and profiles are built and passed a closed pilot; new sign-ups are closed. Private Posterns are built and not deployed yet. After that comes what is planned, in this order and with no dates: read-only access for AI agents you approve, a folder client, screen sharing approved by the host, bounded compute, and a hosted service with a free tier planned.

If your team needs a quiet place for its documents and training, run your own Postern. Get it on GitHub: github.com/nerdymatters/postern

### Short posts

1. Postern is now open source. It is a private reading room you run on your own Mac: documents, videos and training for the people on your list. Your list decides who gets in. github.com/nerdymatters/postern

2. What Postern records: sign-ins, pages served, video playback. What that does not prove: that anyone read or understood a page. Stamps discourage casual sharing. They do not stop screenshots. We would rather say so up front.

3. Postern today: self-hosted, Google sign-in, stamped pages, quizzes and certificates in English and Thai. Planned, no dates: read-only access for AI agents you approve, a folder client, screen sharing, bounded compute, a hosted service.

### Invitation email

**Subject:** A private reading room for your team's training

Hi {first name},

If your team's handbooks and training videos live in chat groups, Postern may help. It is an open-source reading room you run on your own Mac. People sign in with Google, and your list decides who gets in. Pages are stamped with each reader's identity and the time, and training comes with quizzes and a certificate in English and Thai.

It will not stop screenshots, and a served page does not prove someone read it. It does give you one place, a clear list, and a record of sign-ins and pages served.

Linux is not yet supported for production. The code is on GitHub: github.com/nerdymatters/postern

Would you try it with a small group?

{your name}

## Launch-day versions

These lines replace the "sign-up is closed" lines on the day the open pilot opens to everyone. They describe the pilot as planned on December 6, 2026. It is not running yet, so check each line against the running pilot before publishing ([DM-03](../../ROADMAP.md#ui-design-and-marketing)). What the pilot offers:

- An account and profile at `pilot.postern.fyi`, by signing in with Google.
- One shared demo Postern with sample training for a made-up café: two documents, a short video and three chapter quizzes, in English and Thai. Each chapter earns a stamp; there is no final exam or certificate.
- Room for 150 people. No uploads, and no Postern of your own: "ask for your own" is a waitlist by email to the Terms contact.
- It runs on a single machine and may sometimes be down. All pilot data is deleted by June 30, 2027, or 90 days after the pilot closes, whichever comes first.

### Facts table, middle column

| In the open pilot (`pilot.postern.fyi`) |
| --- |
| Accounts and profiles: one account, one profile, My Posterns |
| A demo Postern with sample café training: documents, a video and quizzes in English and Thai |
| Room for 150 people; a single machine, sometimes down; data deleted by June 30, 2027 |
| Private Posterns of your own: built, not open yet; join the waitlist by email |

### The copy does not claim

Replace "That sign-up is open, or that accounts and private Posterns are available to everyone." with:

- That the open pilot is a hosted service, has an uptime promise or keeps data past its wipe date.
- That anyone can create their own Postern or upload files in the pilot.

### What exists, and what is coming: middle column

| In the open pilot |
| --- |
| Sign in with Google: one account, one profile, My Posterns |
| A demo Postern: café training with quizzes in English and Thai |
| Your own Postern: join the waitlist |

### Can I sign up?

**Can I sign up?** Yes, for the open pilot at pilot.postern.fyi. You join a demo Postern with sample training. The pilot has room for 150 people, runs on a single machine and deletes all its data by June 30, 2027. For a Postern of your own, email nerd@nerdymatters.com to join the waitlist. You can also run your own Postern today.

### Announcement, last two paragraphs

Today we are also opening a small pilot at pilot.postern.fyi. Sign in with Google and you join a demo Postern with sample training for a made-up café: two documents, a short video and three chapter quizzes, in English and Thai. The pilot has room for 150 people, runs on a single machine and may sometimes be down. All its data is deleted by June 30, 2027, or 90 days after it closes, whichever comes first. Private Posterns of your own are built and not open yet; email nerd@nerdymatters.com to join the waitlist. After that comes what is planned, in this order and with no dates: read-only access for AI agents you approve, a folder client, screen sharing approved by the host, bounded compute, and a hosted service with a free tier planned.

Try the open pilot at pilot.postern.fyi, or run your own Postern: github.com/nerdymatters/postern

### Launch-day short post

The Postern open pilot is up at pilot.postern.fyi. Sign in with Google and try a demo Postern: sample café training with quizzes in English and Thai. Room for 150 people; data deleted by June 30, 2027. Want your own Postern? Email nerd@nerdymatters.com to join the waitlist.

## Open before any of this is published

### Owner decisions, December 5, 2026

- **Positioning:** option A, the door.
- **When to announce:** when sign-up opens. The repository has been public since Oct 26, 2026, so the announcement does not say the code is being published that day. The landing page goes up on the same day as the announcement.
- **Where the buttons lead:** to an open pilot at `pilot.postern.fyi`. "Try the open pilot" is the main button and opens its sign-up page; "Get it on GitHub" is the second button; "Sign in" sits in the top bar and the footer and opens the pilot's sign-in page. A line under the buttons says the pilot runs on a single machine and may sometimes be down.

### Still open

1. **The open pilot.** It is not running yet. On launch day, swap every line that says sign-up is closed for its [launch-day version](#launch-day-versions): the facts table, the list of what the copy does not claim, the landing page's "What exists, and what is coming" table, "Can I sign up?" and the announcement's last two paragraphs. First check those versions against the running pilot.
2. **Pictures.** The landing page mock-up uses design mock-ups, including closed-pilot screens. A published page needs real screenshots of what is shipped.
3. **Thai.** Any Thai on the page needs a native reader.
4. **The middle column.** The drawn landing page labels it "In a closed pilot" and lists private Posterns there. Only accounts and profiles have been piloted; private Posterns are built and not deployed. The copy in this document is corrected; the picture is not.
5. **Claims.** [DM-03](../../ROADMAP.md#ui-design-and-marketing) rechecks every claim against the product on the day of publishing, because the three columns above change as work lands.
6. **Options B and C.** They wait for the parts they promise. Revisit B when sign-up is open and private Posterns are deployed, and C when [M3](../../ROADMAP.md#m3-read-only-agent-access) ships. On December 5, 2026 the owner confirmed the direction of one door through which people and AI agents reach what an organization shares with them; rewrite B and C toward it when they are revisited.

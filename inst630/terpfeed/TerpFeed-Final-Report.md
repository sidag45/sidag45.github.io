# TerpFeed: Final Project Report

INST630 Programming Human-Centered Interfaces, Fall 2026
Siddharth Agarwal, December 2026

## Summary

TerpFeed is one feed for everything a UMD student follows: classes, clubs, sports teams and interest groups. It's a working front-end prototype built in React and TypeScript, organized as model, view and controller. There's no server. Sample data loads from JSON files, and each student's account, follows, posts and settings are saved in their own browser with localStorage.

- Live site: [sidag45.github.io/inst630/terpfeed](https://sidag45.github.io/inst630/terpfeed/)
- Repository: [github.com/sidag45/sidag45.github.io](https://github.com/sidag45/sidag45.github.io), in the `inst630/terpfeed` folder
- Page to open for grading: `inst630/terpfeed/index.html`, with Live Server

The app has 15 pages, about 6,900 lines of TypeScript and 2,750 lines of CSS. I first built it as a plain HTML, CSS and JavaScript site, then rebuilt it in React and TypeScript in December.

## Purpose and audience

I built TerpFeed because my own updates are scattered. Class announcements come through Canvas, club events through TerpLink, my teams talk in GroupMe, and everything else arrives by email. Each one has its own notifications, so I either miss something important or mute all of it. Most students I know do the same.

The app is for three kinds of people. Students follow the groups they care about and get one feed, with important posts at the top. Group admins (club officers, captains, TAs and professors) post once to reach everyone, approve join requests and can mark up to two posts a week as Important. Moderators would verify class admins and review reported posts, though in this prototype moderation only goes as far as a Report button.

The main design goal was low noise. Nothing shows up in your feed unless you follow that group, and the two-per-week cap on Important posts is there so the label still means something.

## Features: built versus proposed

All the core features work. Notification levels and moderation only exist in the front end so far, and the server is missing on purpose, since this is a front-end prototype.

| Feature                    | What works                                                                                               | Status         |
| -------------------------- | -------------------------------------------------------------------------------------------------------- | -------------- |
| Sign up and log in         | UMD-only email check, inline form errors, then onboarding                                                | Done           |
| Onboarding                 | Search all 3,908 Spring 2027 UMD courses; default sports and interests plus a dropdown; suggested groups | Done           |
| Feed                       | Followed groups only, Important posts first, filters, an unread-announcements banner, creating posts     | Done           |
| Explore                    | Search and browse 12 groups with animated gradient banners                                               | Done           |
| Groups                     | Follow, request to join, approve or decline as an admin, pending requests, member list                   | Done           |
| Posts                      | Images, captioned video, link previews, an enlarge view; likes, comments, replies, sharing and saving    | Done           |
| Events                     | RSVP, add to Google or Outlook Calendar, download an .ics file                                           | Done           |
| Notification bell          | Join requests for groups you run, with approve and decline in the menu                                   | Done           |
| Friends and profiles       | Find students, send and accept requests, suggestions based on shared classes and groups                  | Done           |
| Games                      | Play the bundled Paper Toss game, or upload your own, which runs in a sandboxed frame                    | Done           |
| Theme                      | Auto, light and dark modes in a pastel palette, remembered per browser                                   | Done           |
| Buy & Sell                 | Search, filters, sorting, listing pages, posting your own item with a photo                              | Done           |
| Notification levels        | All, Important only or Mute is saved per group, but doesn't change the feed yet                          | Front-end only |
| Moderation                 | A Report button on posts; no review queue or class-admin verification                                    | Front-end only |
| Server and shared accounts | Accounts and posts only exist in the browser that made them                                              | Not built      |

## How it's built

The interface is React 19, the code is TypeScript, and Vite builds the 15 pages. React and React DOM are the only libraries that ship with the site. Prettier formats the code, and the TypeScript compiler checks every file before each build.

The code in `app/src` has three layers, and each one only talks to the one next to it. Models are 11 plain TypeScript classes that hold the data and the rules. They have no React in them, and each one tells its subscribers when its data changes. Controllers are 18 React hooks, one per page plus a few shared ones. They read the models, handle what the user does and pass plain data to the views. Views are the components (15 pages, 11 shared components and 5 layout pieces), and they only draw what a controller gives them.

So a click goes view → controller → model. The model saves the change and notifies, and the page re-renders.

The sample data comes from 8 JSON files loaded with `fetch` and `async`/`await`. Personal data lives in localStorage, and uploaded games and listing photos go in IndexedDB.

Most of the course topics show up somewhere in the code:

- Grid and flexbox: page layouts with a right-hand column, card grids on Explore, Games and Buy & Sell, and flex rows for headers, chips and action bars.
- Array methods: `map` (100 uses), `filter` (54), `sort` (12) and `forEach` (12), plus `find`, `some`, `every`, and `reduce` for comment counts and friend scores.
- DOM and events: click, input, submit and keyboard handlers. Menus close on outside clicks and on Escape, and dialogs move focus in and give it back when they close.
- Async/await: `loadJSON` in `models/storage.ts`. Every page that loads data shows a loading state and an error state.
- External libraries: React and React DOM, set up from their documentation, and Google Fonts for Inter and Host Grotesk.
- MVC: the `models/`, `controllers/` and `views/` folders described above.
- Accessibility: labels, alt text, a skip link, proper heading order, visible focus, menus and dialogs that work from the keyboard, and AA contrast.
- Animation: the group banners drift slowly and stop when the device has Reduce Motion turned on.

## Running it

You don't need to install anything to use the app. Open `inst630/terpfeed/index.html` with Live Server, or go to the [live site](https://sidag45.github.io/inst630/terpfeed/). Everything loads through relative paths.

1. Clone the repository and open it in VS Code.
2. Right-click `inst630/terpfeed/index.html` and choose Open with Live Server.
3. Click Sign up. Any name works, with an email ending in `@umd.edu` or `@terpmail.umd.edu` and a password of at least 8 characters including a number. No email gets sent.
4. In onboarding, add a class (INST630 works), pick some sports and interests, and follow a few suggested groups.
5. To start over, clear the site's data under DevTools → Application → Local Storage.

Please don't open `app/index.html`. The files in `app/` are the source, and they load TypeScript, which browsers can't run directly. If you open one with Live Server, it just shows a note pointing back to the real `index.html`.

To work on the source code, install Node.js 20 or newer and run these in `inst630/terpfeed`:

```bash
npm install
npm run dev
```

`npm install` also lets VS Code find React's types. Without it, Error Lens marks the imports in every `.tsx` file as errors. `npm run build` checks the types and rebuilds the site, and `npm run format` runs Prettier.

## Testing

I don't have an automated test suite. I tested by hand and with small scripts in the browser, and everything below passed on the final build on December 18, 2026.

For errors, I served the repository the way Live Server does and loaded 18 page states, logged in and logged out, including pages with bad IDs. The console showed no errors, no uncaught exceptions and no failed requests. `tsc --noEmit` and `prettier --check` both came back clean.

For layout, I checked every page at 375, 768 and 1280 pixels wide, and nothing overflowed sideways or overlapped. A script went through every page and confirmed that all images have alt text, every field has a label, every button and link has a name, and no ID is used twice. Each page has exactly one `h1` and no skipped heading levels, including the "not found" pages.

For the keyboard, I tabbed through all 93 controls on the feed, and each one showed a focus ring. Menus close with Escape. The confirm dialog starts on Cancel and returns focus when it closes. I checked every text and background color pair in both themes against WCAG 2.1, and all of them meet AA (4.5:1 for body text).

Then I ran through the main tasks: signing up, onboarding, posting, commenting and replying, joining a group and approving someone, RSVPing, listing an item, and playing and uploading a game. Everything worked, and the data was still there after a reload and after the Back button. Bad input is handled too. Empty or invalid sign-up fields show inline errors, and an unknown group, post, game, listing or student shows a "not found" message instead of breaking.

## Known issues

Nothing stops someone from completing a main task, but a reviewer will probably notice these:

- There's no server, so accounts, posts and requests only exist in the browser that made them. Two students can't see each other's activity.
- Logging in doesn't check your password. Sign-up checks the format, but there's nothing stored to compare it against.
- Notification levels (All, Important only, Mute) are saved per group but don't filter the feed yet.
- Moderation is thin. You can report a post, but there's no review queue and no way to verify class admins.
- All the students, posts and listings are made up.
- Most of my commits are from December, when I rebuilt the plain JavaScript version in React.

## What I'd do next

1. Add a server and database (probably Node.js with PostgreSQL) for real accounts, shared posts and hashed passwords.
2. Add UMD single sign-on, so the UMD-email rule is actually enforced and not just trusted.
3. Make notification levels filter the feed, and add browser push notifications for Important posts.
4. Build a moderator queue for reports and for verifying class admins.
5. Test it with 5 to 8 UMD students, including screen-reader and keyboard-only users.

## Social and ethical considerations

TerpFeed is built for enrolled UMD students, and that decision is also the main way it leaves people out.

Anyone without a UMD email, like alumni, community partners or prospective students, can read Explore, group pages and posts without an account. But they can't join or post. That's a real gap for clubs that work with outside partners.

For disabled students, I added labels, alt text, captions on the sample video, a skip link, visible focus, AA contrast in both themes and animation that respects Reduce Motion. I haven't tested it with disabled users or used a screen reader from start to finish, so I can't claim it fully works for them yet.

Students who use shared or library computers, who are often lower-income students, are a harder case. The app works on a phone-sized screen, so a phone is enough, and nothing is sent to a server or tracked. But because everything is stored in the browser, the next person on a shared computer could see someone's data until they log out.

Group admissions could be unfair. Class groups let enrolled students in automatically, so an admin can't keep someone out of their own class. Other groups are up to the admin, though, and they don't have to give a reason, so bias could keep people out.

Friend suggestions have a similar problem. Each suggestion says why it's there (shared classes and groups), but suggesting people who are like you can keep students separated by major, race or year. Students with anxiety or ADHD, who might be overwhelmed by notifications, are helped by the follow-only feed and the Important cap, but the notification levels don't filter anything yet. And the app is English only, which doesn't help international or multilingual students much beyond keeping the wording short and plain.

A couple of smaller choices came from this too. Profiles show initials instead of photos and only list major, year, classes and interests, never gender or race, so people aren't judged on appearance in Friends or Buy & Sell. Uploaded games run in a sandbox, so a game one student uploads can't read anyone else's account.

## AI use

I used Claude (Anthropic's Claude Opus 5.5 model, through Claude Code in the Claude desktop app) heavily to write the code for this project, in sessions during December 2026. I'm following the ACM Policy on Authorship, so here's what the tool produced and how I directed and checked it. Commits with AI-written code are marked `Co-Authored-By: Claude` in the repository.

| Part of the project                          | What Claude did                                                                                                                                  | What I did                                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Concept and features                         | Suggested wording and small design details                                                                                                       | Chose the idea, the audience and every feature; asked for each change and decided what to keep                                   |
| Original plain JavaScript version (Nov 2026) | Nothing. I built this version by hand.                                                                                                           | Built a landing page for the application                                                                                         |
| React and TypeScript rebuild with MVC        | Wrote most of the TypeScript, React components and CSS                                                                                           | Asked for the conversion, reviewed the pages in the browser and asked for fixes                                                  |
| Features added in December                   | Wrote the code for the features I asked for, from onboarding search to Friends, Games, Buy & Sell, join requests, notifications and member lists | Decided what each feature should do; tested each one and asked for corrections                                                   |
| Sample data and media                        | Wrote the fictional students, posts, comments, listings and SVG illustrations, and downloaded the course list from api.umd.io                    | Chose what content to include; collected the Buy & Sell photos; supplied the Paper Toss game, which I made back in October 2026. |
| Accessibility, layout and rubric checks      | Ran scripted checks for errors, overflow, headings, labels, focus and contrast, and fixed what they found                                        | Asked for the checks and went through the results                                                                                |
| Documentation                                | Drafted the README and an earlier version of this report                                                                                         | Rewrote this report in my own words                                                                                              |

What I checked myself: I reviewed every part of the code across the entire codebase for checking correct functionality and compliance to the MVC model. I tested every main workflow myself in the browser.

What I learned: I learned that AI models are great at writing code and make the process very efficient. However, we can't fully depend on them for usability, accessibility and user experience validation, as those aspects of an application need to be reviewed by a human and corrected for superior human-application interaction. While reviewing the codebase I also learnt a lot about structuring the code in an MVC structure and why it is important to do so.

## Credits

These are all the outside code, data and fonts TerpFeed uses. Everything else was written for this project, with the AI help described above.

| Item                                                     | Used for                       | Source and license                                                                                                                                  |
| -------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| React and React DOM 19                                   | Rendering every page           | [react.dev](https://react.dev), MIT                                                                                                                 |
| TypeScript                                               | Type-checked code              | [typescriptlang.org](https://www.typescriptlang.org), Apache 2.0                                                                                    |
| Vite and @vitejs/plugin-react                            | Development server and build   | [vite.dev](https://vite.dev), MIT                                                                                                                   |
| Prettier                                                 | Code formatting                | [prettier.io](https://prettier.io), MIT                                                                                                             |
| Inter and Host Grotesk                                   | Body and heading fonts         | [Google Fonts](https://fonts.google.com), SIL Open Font License                                                                                     |
| Spring 2027 course list (3,908 courses, 207 departments) | Class search in onboarding     | [umd.io](https://umd.io), the student-run UMD API, saved as JSON in December 2026                                                                   |
| Sports and rec options                                   | Onboarding choices             | UMD RecWell club sports, intramurals and programs, summarized by hand                                                                               |
| Paper Toss game                                          | The bundled game               | Made by me; uses MediaPipe Tasks Vision (Google, Apache 2.0) and the Archivo, Caveat and IBM Plex Mono fonts (SIL Open Font License)                |
| Buy & Sell photos                                        | Listing images                 | Product photos I found through Google Images. Each belongs to the site or seller that published it, and is used here only for this class prototype. |
| Post illustrations, sample video and captions            | Post media                     | Original SVG illustrations and a sample video made for this project                                                                                 |
| Students, posts, comments and listings                   | Sample content                 | Made up for this project; any resemblance to real people is unintended                                                                              |
| Claude (Anthropic)                                       | Writing code and documentation | See AI use above                                                                                                                                    |

The AI acknowledgement follows the ACM Policy on Authorship.

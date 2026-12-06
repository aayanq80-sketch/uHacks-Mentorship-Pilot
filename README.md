# uHacks Mentorship Booking

A simple page where professionals list when they are free and students book a slot.
No spreadsheet. Meeting links are shown to a student only after they book.

## Pages
- `/` students pick a professional and a time
- `/join?code=YOURCODE` professionals add their details and times
- `/manage?id=...&t=...` each professional's private link (add or remove times, see who booked)
- `/admin?key=YOURKEY` you see everything, remove bookings, download a CSV

## Deploy (about 15 minutes, free tiers)
1. Make a new GitHub repo and upload everything in this folder (do not upload node_modules).
2. On vercel.com: Add New > Project > import the repo. Framework: Other. Click Deploy.
3. In the Vercel project: Storage tab > add Upstash Redis (free plan) and connect it to this project.
   Vercel adds the database variables for you.
4. Settings > Environment Variables, add:
   - `ADMIN_KEY`: a long random string only you know
   - `PRO_CODE`: the invite code professionals need (for example `uhacks2027`)
5. Deployments tab > redeploy so the variables take effect.
6. Optional custom address: Settings > Domains > add `mentors.uhacks.ca`, then add the DNS record
   Vercel shows you wherever uhacks.ca DNS is managed.

## Links to share
- Students: `https://mentors.uhacks.ca`
- Professionals: `https://mentors.uhacks.ca/join?code=YOURCODE`
- You: `https://mentors.uhacks.ca/admin?key=YOURKEY`

## Try it locally (no setup, fake database)
`npm install` then `npm run dev`, open http://localhost:3000
(admin key `devadmin`, invite code `devcode`). Data resets when you stop it.

## Things to know
- Professionals paste their own Zoom or Meet link. Links are not created automatically.
- No emails are sent. Students see the link on screen and can download a calendar file.
  If a professional loses their manage link, copy it from the admin page.
- Time slots are limited to Jan 1 to Feb 28, 2027. Change the `min` and `max` on the
  date inputs in `public/join.html` and `public/manage.html` to change that.
- Each slot has a cap (default 3 students). A student cannot book the same slot twice.
- Check the current free limits and terms on Vercel and Upstash before launch.

# DayFit Planner

A static browser app for tracking a morning routine, logging workouts, and generating a realistic day plan from available time, energy, and task priority.

## Open

Open `routine-planner/index.html` in a browser.

## Use on a Phone

For the closest mobile-app feel, serve or upload the `routine-planner` folder, then open `index.html` on your phone. The app includes a web app manifest and service worker, so supported browsers can add it to the home screen.

On Android Chrome, open the page and use **Add to Home screen** or the in-app **Install** button when it appears.

On iPhone Safari, open the page, tap Share, then choose **Add to Home Screen**.

Opening the file directly still works, but install/offline mode usually requires the app to be served from a web address such as localhost, GitHub Pages, Netlify, or another static host.

## Features

- Daily wake time, work start time, and energy setting
- Morning routine checklist with custom steps
- Workout log with sets, reps, minutes, and a starter template
- Task queue with high, medium, and low priorities
- Generated day timeline with workout, routine, task blocks, and buffers
- Local storage persistence, with daily completion reset
- Mobile-first layout with bottom navigation
- Installable PWA metadata and offline app shell

No install step or server is required.

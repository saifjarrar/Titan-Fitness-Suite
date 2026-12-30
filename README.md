<div align="center">
  <img src="frontend/src/assets/titan-favicon.svg" width="64" alt="Titan Fitness emblem">
  <h1>Titan Fitness</h1>
  <p><strong>Gym operations for owners and front-desk teams</strong></p>
  <p>Check members in, fill the next class and see which memberships need attention.</p>
  <p><a href="https://titan-fitness-vtbu.onrender.com/?demo=1"><strong>Open live demo ↗</strong></a> &nbsp; · &nbsp; <a href="#product-tour">Product tour</a> &nbsp; · &nbsp; <a href="#architecture">Architecture</a> &nbsp; · &nbsp; <a href="#local-setup">Local setup</a></p>
  <p><kbd>Angular 20</kbd> &nbsp; <kbd>ASP.NET Core 10</kbd> &nbsp; <kbd>EF Core</kbd> &nbsp; <kbd>Neon PostgreSQL</kbd> &nbsp; <kbd>Docker</kbd></p>
</div>

[![Dashboard with daily check-ins, membership totals, weekly attendance and class occupancy](docs/screenshots/dashboard.png)](https://titan-fitness-vtbu.onrender.com/?demo=1)

> **No login required.** Explore the gym with fictional records. The demo runs in your browser and never contacts the staff API.

## Interactive demo

[Launch the demo on Render](https://titan-fitness-vtbu.onrender.com/?demo=1) or [open it locally](http://localhost:4200/?demo=1) after starting Angular. Try a check-in or reserve the last seat in a class. Use fictional details only. Refresh to discard edits or choose **Exit demo** to return to the staff portal.

## Product tour

### At the front desk

Search by member, filter by branch or membership status, then open a profile to review visits and remaining freeze allowances. The dashboard compares attendance with the previous period and flags memberships approaching renewal.

[![Member directory with branch, plan and membership status filters](docs/screenshots/members.png)](docs/screenshots/members.png)

### Before a class

Review the instructor, studio and remaining seats before booking a member. The API checks for duplicate reservations and handles competing requests for the last spot.

[![Class schedule showing instructors, times and available seats](docs/screenshots/classes.png)](docs/screenshots/classes.png)

<table>
<tr><th width="73%">Staff access</th><th>Mobile dashboard</th></tr>
<tr>
<td valign="top">
<img src="docs/screenshots/sign-in.png" alt="Staff sign-in and verification options">
<p>Owners invite managers and can disable access when someone leaves. Account activation and password changes require an emailed verification code.</p>
<p>On smaller screens, staff can open the navigation menu while keeping daily figures and quick actions in view.</p>
</td>
<td valign="top"><img src="docs/screenshots/mobile.png" alt="Dashboard on a phone with compact navigation and daily metrics"></td>
</tr>
</table>

## Architecture

| Layer | Responsibility |
| --- | --- |
| [Angular portal](frontend/src/app/features) | Lazy-loaded screens for members, classes, trainers, plans and the dashboard |
| [ASP.NET Core host](backend/TitanFitnessApi) | HTTP endpoints, Identity sessions and verification email through the Gmail API |
| [Services](backend/TitanFitnessApi.Services) | Attendance summaries, booking rules and membership operations |
| [Entities](backend/TitanFitnessApi.Entities) | Domain models and request and response contracts |
| [Repositories](backend/TitanFitnessApi.Repos) | EF Core contexts and migrations for PostgreSQL and SQL Server |
| [Tests](backend/TitanFitnessApi.Tests) | Automated checks for access, persistence and gym workflows |

The browser calls `/api` on the portal origin. In development the [Angular proxy](frontend/proxy.conf.json) forwards those calls to port 5298. On Render, route `/api/*` to the Docker service before the Angular fallback to `/index.html`. Keep database and email credentials on the API service.

## Local setup

Use Node.js 22.12+ from the 22.x line, npm, the .NET 10 SDK and a development database. Start both terminals at the repository root.

**1. Configure the API.** Follow the [database and email guide](backend/README.md) for Neon PostgreSQL or local SQL Server. Apply migrations to an isolated development database. Set `Portal__InitialManagerEmail` and configure a development mail sender before requesting a code.

**2. Start the API** in the first terminal.

```sh
cd backend
dotnet run --project TitanFitnessApi --launch-profile http
```

**3. Start Angular** in the second terminal.

```sh
cd frontend
npm ci
npm start
```

Open [localhost:4200](http://localhost:4200). On an empty Identity store, select **Forgot password?** and use the configured owner address. Enter the emailed code to set the first password. Use **Accounts** to invite other managers.

### Verify the build

From the repository root, after installing the frontend dependencies, run

```sh
npm --prefix frontend test
npm --prefix frontend run build
dotnet test backend/TitanFitnessApi.slnx --configuration Release
```

[GitHub Actions](.github/workflows/ci.yml) builds and tests both applications on pushes and pull requests. Angular tests simulate API responses for staff sign-in, password recovery and class bookings. They run without a live API or mail account.

## Source snapshots

This repository includes independent copies of the [Angular client at 5868e28](https://github.com/saifjarrar/titan-fitness/tree/5868e28aa49406bc9ba8120b7e3e62fb2481c193) and [API at 6595793](https://github.com/saifjarrar/TitanFitnessApi/tree/6595793f52bf1bddd465f38d27971b074743a20a). The dashboard test here uses the current three-argument service constructor. Changes to the upstream projects do not sync automatically.

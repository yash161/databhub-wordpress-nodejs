# Website Changes: December 2026

Goal: bring more visitors to datahubusa.com from search. These changes are in [pull request 3](https://github.com/yash161/databhub-wordpress-nodejs/pull/3) and are not live yet.

## New pages

- `/ibm-i-7-4-end-of-support`: options now that IBM i 7.4 support has ended
- `/hipaa-security-rule-checklist`: HIPAA rules now and what may change
- `/grc-audit-preparation-checklist`: 8 steps to prepare for a GRC audit
- `/compliance-deadlines-2027`: key US compliance dates

## Updated pages

- **Home:** new headline, "GRC, Data Security & Cloud Consulting in Chicago"
- **GRC, Security, IBM i, Cloud, Data Privacy:** about twice as much useful text
- **GRC Consulting, IBM Power, Healthcare:** one new section each
- **2023 regulations post:** missing image, wrong percentage and misspelled email fixed
- **News / Blog:** newest posts first

## Whole site

- Google is now given one address: `datahubusa.com`, without `www`
- Animations cut from 15 MB to 2.8 MB, and large images made smaller
- More links between related pages, and headings in the right order
- Email links fixed, dead YouTube link removed
- Long articles no longer load blank
- Sitemap updated to 41 pages

## Before going live

1. Push the code that is live but missing from `main` (the llama.cpp post and chat changes).
2. Have the owner review the new guides and service pages.
3. Squash and merge, then check that Netlify has deployed it.

## After going live

1. Add `GA_TRACKING_ID` in Netlify to measure visits.
2. Resubmit the sitemap in Google Search Console.
3. Add team bios, client stories and reviews.

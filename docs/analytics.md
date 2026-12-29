# Google Analytics

VivoRank Training can send GA4 page views when it is online. Set the GA4 web stream measurement ID in `VITE_GA_MEASUREMENT_ID` before building or deploying:

```env
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

In the GA4 web stream, open **Configure tag settings → Manage automatic event detection** and turn off **Page views on browser history change**. The app sends its own sanitized SPA page views; leaving the automatic history setting on can send a second page view with the browser's full route. See Google's [Google tag settings guide](https://support.google.com/analytics/answer/12131703?hl=en).

The ID is public configuration and is included in the browser bundle. Without a valid ID, analytics stays disabled. The app loads Google's tag only while online and does not send route views while offline.

Only page views are sent. Dynamic routine and exercise IDs are replaced with route templates, query strings and fragments are omitted, and workout or routine names and contents are not sent. Advertising and Google Signals features are disabled.

Google Analytics sends request and device data to Google when enabled. Review the site's privacy notice and consent requirements for the places where the app is offered before enabling the measurement ID.

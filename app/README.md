# Jobs in the QuickVerse app

`jobs/` is the whole Jobs feature: find work, book an interview, post a job, see who is coming. It is React Native and uses only libraries the QuickVerse app already has. Its backend is in [`../backend`](../backend).

## Add it to the app

1. Copy `jobs/` to `src/jobs/`.
2. Copy `jobs/fonts/*.ttf` to `android/app/src/main/assets/fonts/`.
3. Add a `Jobs` screen that shows `<JobsApp host={...} />`. `JobsHost` in `jobs/JobsContext.tsx` lists what the app must give: the login key, saved address, location, photo picker and push token.
4. When a notification is tapped, call `pushTarget(data)`. If it returns a page, open it:

```ts
navigation.navigate('Jobs', { ...pushTarget(data), initial: false });
```

The app must delete its Firebase token when someone logs out (the QuickVerse app already does). Otherwise the next person on that phone could get the last person's Jobs notifications.

Jobs talks only to its own backend. It never calls the live QuickVerse server.

## Good to know

- All text is in English in the code. `jobs/words.ts` has the Marathi and Hindi. A person who speaks them well should read these before launch.
- All times are India time, whatever the phone is set to.
- The font is Anek Devanagari (SIL Open Font License, `jobs/FONT-LICENSE.txt`), with its line height and the "·" character adjusted.
- Tests are in `jobs/__tests__` and run with the app's own `jest`.

Not built yet: worker profiles, inviting workers, and in-app admin pages.

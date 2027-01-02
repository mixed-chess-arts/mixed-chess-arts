# Database changes

One `.sql` file for each change to the database, such as `0101_nights.sql`. Cloudflare runs each file once, in order of its number, and remembers which it has run.

Each session in `docs/SESSIONS-4.md` has its own numbers, so that two sessions never pick the same one:

| Session | Numbers |
|---|---|
| 19. Shared parts | 0001 to 0099 |
| 20. Fight nights | 0100 to 0199 |
| 21. Matches | 0200 to 0299 |
| 22. Badge, passport and counts | 0300 to 0399 |
| 23. Accounts | 0400 to 0499 |
| 26. Ratings | 0500 to 0599 |
| 27. Achievements | 0600 to 0699 |

A lower number that arrives later still runs. We tried it in January 2027 with wrangler 4.177.0. It runs after the higher one, so a file must not count on a table from another session unless that session is already merged.

Never change a file that has run on the live database. Add a new one.

```bash
npx wrangler d1 migrations apply DB --local --env local      # on your computer
npx wrangler d1 migrations apply DB --remote --env preview   # for previews
npx wrangler d1 migrations apply DB --remote --env=""        # the live one. Ask Edward first
```

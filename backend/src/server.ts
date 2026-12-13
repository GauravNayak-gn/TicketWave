import { config } from 'dotenv';

// The backend's own .env is the source of truth for its runtime configuration;
// `override` makes sure an ambient DATABASE_URL exported by an outer shell
// cannot silently point the app at a different database.
config({ override: true });

import { createApp } from './app';

const port = Number(process.env.PORT || 4000);

const app = createApp();

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`TicketWave API listening on http://localhost:${port}`);
  });
}

export default app;

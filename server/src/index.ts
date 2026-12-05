import { createApp } from './app';
import { config } from './config';

const app = createApp();
// On cPanel, Passenger provides the port/socket; locally PORT is used.
const port = process.env.PORT || config.PORT;
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`[arka] server listening on ${port} (${config.NODE_ENV})`);
});

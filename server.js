// Entry point of the systemd service (ExecStart=… node server.js), equivalent
// to `strapi start`. In a JavaScript project, the app and its build both live
// in the project directory.
const { createStrapi } = require('@strapi/strapi');

createStrapi({ appDir: __dirname, distDir: __dirname }).start();

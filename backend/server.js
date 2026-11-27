import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./src/app.js";
import { createDatabase } from "./src/database.js";

const backendDirectory = path.dirname(fileURLToPath(import.meta.url));
const frontendDirectory = path.resolve(backendDirectory, "..", "frontend");
const databasePath = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(backendDirectory, "data", "jao-lanches.sqlite");
const port = Number(process.env.PORT || 5500);
const database = createDatabase(databasePath);
const app = createApp(database, frontendDirectory);

const server = app.listen(port, () => {
  console.log(`Jão Lanches disponível em http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

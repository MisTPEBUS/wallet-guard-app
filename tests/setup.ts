import "dotenv/config";

if (process.env.TEST_NEXT_DATABASE_URL) {
  process.env.NEXT_DATABASE_URL = process.env.TEST_NEXT_DATABASE_URL;
  process.env.NEXT_DIRECT_URL = process.env.TEST_NEXT_DATABASE_URL;
}

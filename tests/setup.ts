// Point the app's database at the throwaway test DB for every test file.
process.env.DATABASE_URL = 'file:./test.db';

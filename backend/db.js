const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER || "psyuser",
  host: process.env.DB_HOST || "localhost",
  database: process.env.DB_NAME || "psydb",
  password: process.env.DB_PASSWORD || "psypass",
  port: parseInt(process.env.DB_PORT || "5432")
});

module.exports = pool;
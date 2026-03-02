const { Pool } = require("pg");

const pool = new Pool({
  user: "psyuser",
  host: "localhost",
  database: "psydb",
  password: "psypass",
  port: 5432
});

module.exports = pool;
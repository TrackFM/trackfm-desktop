package db

import (
	"database/sql"
	"log"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite"
)

func Init(dbSchema []byte) *sql.DB {
	configDir, err := os.UserConfigDir()
	if err != nil {
		panic(err)
	}

	dbString := filepath.Join(configDir, "trackfm", "trackfm.db")
	db, err := sql.Open("sqlite", dbString)
	if err != nil {
		log.Fatal(err)
	}
	if _, err := db.Exec("PRAGMA foreign_keys = ON;"); err != nil {
		log.Fatal(err)
	}

	if _, err := db.Exec("PRAGMA journal_mode = WAL;"); err != nil {
		log.Fatal(err)
	}

	if _, err := db.Exec(string(dbSchema)); err != nil {
		log.Fatal(err)
	}

	return db
}

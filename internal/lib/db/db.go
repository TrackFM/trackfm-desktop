package db

import (
	"database/sql"
	"fmt"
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

	dbString := fmt.Sprintf("file:%s%s", filepath.Join(configDir, "trackfm", "trackfm.db"), "?_pragma=foreign_keys(1)&_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)")
	db, err := sql.Open("sqlite", dbString)
	if err != nil {
		log.Fatal(err)
	}

	if _, err := db.Exec(string(dbSchema)); err != nil {
		log.Fatal(err)
	}

	return db
}

package db

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "modernc.org/sqlite"
)

func Init(dbSchema []byte) *sql.DB {
	configDir, err := os.UserConfigDir()
	if err != nil {
		panic(err)
	}

	dbString := fmt.Sprintf("file:%s/trackfm/trackfm.db", configDir)
	db, err := sql.Open("sqlite", dbString)
	if err != nil {
		log.Fatal(err)
	}
	if _, err := db.Exec("PRAGMA foreign_keys = ON;"); err != nil {
		log.Fatal(err)
	}

	if _, err := db.Exec(string(dbSchema)); err != nil {
		log.Fatal(err)
	}

	return db
}

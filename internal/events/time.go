package events

import (
	"time"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func Timer() {
	app := application.Get()
	for {
		now := time.Now().Format(time.RFC1123)
		app.Event.Emit("time", now)
		time.Sleep(time.Second)
	}
}

package services

import (
	"context"
	"fmt"
	"mime"
	"net"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"
	"trackfm/db/generated"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type Player struct {
	app      *application.App
	db       *generated.Queries
	settings *SettingsService

	bind string
	port string

	ctx context.Context
}

// TODO: ws to control player on the frontend with events

func NewPlayerService(app *application.App, db *generated.Queries, settingsService *SettingsService, ctx context.Context) *Player {
	return &Player{
		app,
		db,
		settingsService,

		"127.0.0.1",
		"",

		ctx,
	}
}

func (p *Player) GetUrl() string {
	return fmt.Sprintf("http://%s:%s", p.bind, p.port)
}

func (p *Player) Serve() {
	settings, err := p.settings.GetSettings()
	if err != nil {
		p.app.Logger.Error("failed to load settings")
		return
	}

	http.HandleFunc("/media/", func(w http.ResponseWriter, r *http.Request) {
		trackIdStr, ok := strings.CutPrefix(r.URL.Path, "/media/")
		if !ok {
			http.NotFound(w, r)
			return
		}

		trackId, err := strconv.Atoi(trackIdStr)
		if err != nil {
			http.NotFound(w, r)
			return
		}

		track, err := p.db.GetTrackById(p.ctx, int64(trackId))
		if err != nil {
			http.NotFound(w, r)
			return
		}

		mimeType := mime.TypeByExtension(filepath.Ext(track.Path))

		w.Header().Set("Content-Type", mimeType)

		http.ServeFile(w, r, track.Path)
	})

	listenerHost := fmt.Sprintf("%s:%s", settings.Player.Bind, settings.Player.Port)

	listener, err := net.Listen("tcp", listenerHost)
	if err != nil {
		panic(err)
	}

	p.bind = settings.Player.Bind
	p.port = strconv.Itoa(listener.Addr().(*net.TCPAddr).Port)

	fmt.Printf(p.bind, p.port)

	if err := http.Serve(listener, nil); err != nil {
		panic(err)
	}
}

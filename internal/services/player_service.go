package services

import (
	"context"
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

	port int

	ctx context.Context
}

// TODO: ws to control player on the frontend with events

func NewPlayerService(app *application.App, db *generated.Queries, settingsService *SettingsService, ctx context.Context) *Player {
	return &Player{
		app,
		db,
		settingsService,

		0,

		ctx,
	}
}

func (p *Player) GetPort() int {
	return p.port
}

func (p *Player) Serve() {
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

	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		panic(err)
	}

	p.port = listener.Addr().(*net.TCPAddr).Port

	if err := http.Serve(listener, nil); err != nil {
		panic(err)
	}
}

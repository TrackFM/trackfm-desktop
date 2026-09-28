package services

import (
	"context"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"trackfm/db/generated"
	playerLib "trackfm/internal/lib/player"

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

	http.HandleFunc("/audio/", p.audioHandler())
	http.HandleFunc("/image/", p.imageHandler())

	listenerHost := fmt.Sprintf("%s:%s", settings.Player.Bind, settings.Player.Port)

	listener, err := net.Listen("tcp", listenerHost)
	if err != nil {
		panic(err)
	}

	p.bind = settings.Player.Bind
	p.port = strconv.Itoa(listener.Addr().(*net.TCPAddr).Port)

	if err := http.Serve(listener, nil); err != nil {
		panic(err)
	}
}

func (p *Player) audioHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		trackIdStr, ok := strings.CutPrefix(r.URL.Path, "/audio/")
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

		f, err := os.Open(track.Path)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		defer f.Close()

		stat, err := f.Stat()
		if err != nil {
			http.NotFound(w, r)
			return
		}

		http.ServeContent(w, r, track.Path, stat.ModTime(), f)
	}
}

func (p *Player) imageHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		imageId, ok := strings.CutPrefix(r.URL.Path, "/image/")
		if !ok {
			http.NotFound(w, r)
			return
		}
		imagePath := filepath.Join(p.settings.cacheDir, "image", imageId)

		stat, err := os.Stat(imagePath)
		if err != nil {
			http.NotFound(w, r)
			return
		}

		f, err := os.Open(imagePath)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		defer f.Close()

		w.Header().Set("Cache-Control", "no-store")
		http.ServeContent(w, r, imagePath, stat.ModTime(), f)
	}
}

func (p *Player) GetAlbums() []playerLib.Album {
	data, err := p.db.GetAlbums(p.ctx)
	if err != nil {
		return []playerLib.Album{}
	}

	albums := make([]playerLib.Album, 0, len(data))

	for _, a := range data {
		albums = append(albums, playerLib.AlbumFromRow(p.GetUrl(), true, a))
	}

	return albums
}

// this will return from every sources to the normalize player album type
func (p *Player) GetAlbum(albumId int64) playerLib.Album {
	data, err := p.db.GetAlbumById(p.ctx, albumId)
	if err != nil {
		return playerLib.Album{}
	}

	return playerLib.AlbumWithTracksFromRow(p.GetUrl(), data)
}

func (p *Player) PlayTrack(id int64) error {
	return p.db.UpdatePlayCount(p.ctx, id)
}

func (p *Player) GetRecentReleases() []playerLib.Album {
	data, err := p.db.GetNewReleases(p.ctx)
	if err != nil {
		return []playerLib.Album{}
	}

	albums := make([]playerLib.Album, 0, len(data))

	for _, a := range data {
		albums = append(albums, playerLib.AlbumFromRow(p.GetUrl(), true, a))
	}

	return albums

}

func (p *Player) GetMostPlayedAlbums() []playerLib.Album {
	data, err := p.db.GetMostPlayedAlbums(p.ctx)
	if err != nil {
		return []playerLib.Album{}
	}

	albums := make([]playerLib.Album, 0, len(data))

	for _, a := range data {
		albums = append(albums, playerLib.AlbumFromRow(p.GetUrl(), true, a))
	}

	return albums

}

func (p *Player) GetArtistAlbums(artistId, excludedAlbumId int64) []playerLib.Album {
	data, err := p.db.GetAlbumsFromArtist(p.ctx, generated.GetAlbumsFromArtistParams{ArtistID: &artistId, ExcludeAlbumID: excludedAlbumId})
	if err != nil {
		return []playerLib.Album{}
	}

	albums := make([]playerLib.Album, 0, len(data))

	for _, a := range data {
		albums = append(albums, playerLib.AlbumFromRow(p.GetUrl(), true, a))
	}

	return albums
}

package services

import (
	"context"
	"fmt"
	"io"
	"math/rand/v2"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"trackfm/db/generated"
	"trackfm/internal/lib/metadata"
	playerLib "trackfm/internal/lib/player"
	"trackfm/internal/utils"

	"github.com/go-chi/chi/v5"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type JellyfinPlaybackData struct {
	ServerId  string   `json:"serverId"`
	SessionId string   `json:"sessionId"`
	ItemId    string   `json:"id"`
	Progress  *float64 `json:"progress,omitempty"`
	Paused    *bool    `json:"paused,omitempty"`
}

func RegisterPlayerEvents() {
	application.RegisterEvent[application.Void]("player:toggle")
	application.RegisterEvent[application.Void]("player:next")
	application.RegisterEvent[application.Void]("player:previous")
	application.RegisterEvent[float64]("player:seek")
	application.RegisterEvent[float64]("player:timeupdate")

	application.RegisterEvent[JellyfinPlaybackData]("player:jellyfin-start")
	application.RegisterEvent[JellyfinPlaybackData]("player:jellyfin-progress")
	application.RegisterEvent[JellyfinPlaybackData]("player:jellyfin-stop")
}

type Player struct {
	app      *application.App
	db       *generated.Queries
	settings *SettingsService
	jellfyin *JellyfinProvider

	bind string
	port string

	ctx context.Context
}

// TODO: ws to control player on the frontend with events
func NewPlayerService(app *application.App, db *generated.Queries, settingsService *SettingsService, jellyfinProvider *JellyfinProvider, ctx context.Context) *Player {
	app.Event.On("player:jellyfin-progress", func(e *application.CustomEvent) {
		data, ok := e.Data.(JellyfinPlaybackData)
		if !ok {
			return
		}

		go jellyfinProvider.ReportPlaybackProgress(data)
	})

	app.Event.On("player:jellyfin-start", func(e *application.CustomEvent) {
		data, ok := e.Data.(JellyfinPlaybackData)
		if !ok {
			return
		}

		go jellyfinProvider.ReportPlaybackStart(data)
	})

	// TODO: bind / port from settings if set
	return &Player{
		app,
		db,
		settingsService,
		jellyfinProvider,

		"127.0.0.1",
		"",

		ctx,
	}
}

func (p *Player) GetUrl() string {
	return fmt.Sprintf("http://%s:%s", p.bind, p.port)
}

func (p *Player) resolver() playerLib.SourceResolver {
	r := playerLib.SourceResolver{
		PlayerUrl: p.GetUrl(),
		Jellyfin:  map[string]playerLib.JellyfinServer{},
	}

	for _, s := range p.settings.settingsData.Sources {
		if s.Provider != playerLib.Jellyfin {
			continue
		}

		srv := playerLib.JellyfinServer{Url: s.Url}
		if client, err := p.jellfyin.getClient(s.Id); err == nil {
			srv.Token = client.token
		}
		r.Jellyfin[s.Id] = srv
	}

	return r
}

func (p *Player) Serve() {
	settings, err := p.settings.GetSettings()
	if err != nil {
		p.app.Logger.Error("failed to load settings")
		return
	}

	r := chi.NewRouter()
	r.Get("/audio/{id}", p.audioHandler)
	r.Get("/image/{id}", p.imageHandler)

	r.Route("/player", func(r chi.Router) {
		r.Get("/status", func(w http.ResponseWriter, r *http.Request) {})
		r.Post("/toggle", func(w http.ResponseWriter, r *http.Request) {})
		r.Post("/next", func(w http.ResponseWriter, r *http.Request) {})
	})

	listenerHost := fmt.Sprintf("%s:%s", settings.Player.Bind, settings.Player.Port)

	listener, err := net.Listen("tcp", listenerHost)
	if err != nil {
		panic(err)
	}

	p.bind = settings.Player.Bind
	p.port = strconv.Itoa(listener.Addr().(*net.TCPAddr).Port)

	if err := http.Serve(listener, r); err != nil {
		panic(err)
	}
}

func (p *Player) audioHandler(w http.ResponseWriter, r *http.Request) {
	trackId := chi.URLParam(r, "id")
	if trackId == "" {
		http.NotFound(w, r)
		return
	}

	track, err := p.db.GetTrackById(p.ctx, trackId)
	if err != nil {
		http.NotFound(w, r)
		return
	}

	if strings.Contains(track.Path, "jellyfin://") {
		serverId, _, _ := utils.ParseJellyfinPath(track.Path)

		resp, err := p.jellfyin.getAudioStream(r.Context(), serverId, trackId, r.Header.Get("Range"), r.Header.Get("If-Range"))
		if err != nil {
			http.Error(w, "upstream unavailable", http.StatusBadGateway)
			return
		}
		defer resp.Body.Close()
		headers := []string{"Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "Last-Modified", "ETag"}

		for _, h := range headers {
			if v := resp.Header.Get(h); v != "" {
				w.Header().Set(h, v)
			}
		}
		w.WriteHeader(resp.StatusCode)

		if r.Method != http.MethodHead {
			io.Copy(w, resp.Body)
		}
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

func (p *Player) imageHandler(w http.ResponseWriter, r *http.Request) {
	imageId := chi.URLParam(r, "id")
	if imageId == "" {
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

	http.ServeContent(w, r, imagePath, stat.ModTime(), f)
}

func (p *Player) GetAlbums(shuffle bool) ([]playerLib.Album, error) {
	albums, err := p.db.GetAlbums(p.ctx)
	if err != nil {
		return nil, err
	}

	if shuffle {
		rand.Shuffle(len(albums), func(i, j int) {
			albums[i], albums[j] = albums[j], albums[i]
		})
	} else {
		slices.SortFunc(albums, func(i, j generated.AlbumWithArtist) int {
			return strings.Compare(i.Title, j.Title)
		})
	}

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, playerLib.AlbumsFromRows(p.resolver(), albums)), nil
}

func (p *Player) getSourceProvider(sourceId string) playerLib.Provider {
	for _, p := range p.settings.settingsData.Sources {
		if p.Id == sourceId {
			return p.Provider
		}
	}

	return playerLib.Files
}

func (p *Player) GetAlbum(albumId string) playerLib.Album {
	album, _ := p.db.GetAlbumById(p.ctx, generated.GetAlbumByIdParams{ID: albumId, MbzReleaseGroupID: &albumId})

	if len(album) == 0 {
		return playerLib.Album{}
	}

	albums := make([]playerLib.Album, 0, len(album))
	for _, row := range album {
		albums = append(albums, playerLib.AlbumFromRow(p.resolver(), true, row))
	}

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, albums)[0]
}

func (p *Player) GetArtist(artistId string) playerLib.Artist {
	artist, _ := p.db.GetArtistById(p.ctx, generated.GetArtistByIdParams{ID: artistId, Mbzid: &artistId})

	if len(artist) == 0 {
		return playerLib.Artist{}
	}

	artists := make([]playerLib.Artist, 0, len(artist))
	for _, row := range artist {
		artists = append(artists, playerLib.ArtistFromRow(p.resolver(), row))
	}

	return playerLib.GroupArtistsByMbzid(p.settings.settingsData.PreferedMusicSource, artists)[0]
}

func (p *Player) GetAlbumTracks(sourceId, albumId string) ([]playerLib.Track, error) {
	tracks, err := p.db.GetAlbumTracks(p.ctx, generated.GetAlbumTracksParams{SrcID: sourceId, AlbumID: albumId})
	if err != nil {
		return nil, err
	}

	return playerLib.TrackFromRow(p.resolver(), tracks), nil
}

func (p *Player) GetLyrics(sourceId, trackId string) (playerLib.TrackLyrics, error) {
	lyrics, err := p.db.GetTrackLyrics(p.ctx, trackId)
	if err != nil {
		return playerLib.TrackLyrics{}, err
	}

	return playerLib.TrackLyrics{
		Plain:  metadata.ParsePlain(utils.Deref(lyrics.Lyrics)),
		Synced: metadata.ParseSynced(utils.Deref(lyrics.SyncedLyrics)),
	}, nil
}

func (p *Player) PlayTrack(id string) error {
	return p.db.UpdatePlayCount(p.ctx, id)
}

func (p *Player) GetRecentReleases() []playerLib.Album {
	releases, err := p.db.GetNewReleases(p.ctx)
	if err != nil {
		return nil
	}

	slices.SortStableFunc(releases, func(a, b generated.AlbumWithArtist) int {
		return strings.Compare(*b.ReleasedDate, *a.ReleasedDate)
	})

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, playerLib.AlbumsFromRows(p.resolver(), releases))
}

func (p *Player) GetRecentlyAdded() []playerLib.Album {
	recents, err := p.db.GetRecentlyAdded(p.ctx)
	if err != nil {
		return nil
	}

	slices.SortStableFunc(recents, func(a, b generated.AlbumWithArtist) int {
		return b.AddedAt.Compare(a.AddedAt)
	})

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, playerLib.AlbumsFromRows(p.resolver(), recents))
}

func (p *Player) GetMostPlayedTracks() []playerLib.Track {
	fsTracks, _ := p.db.GetMostPlayedTracks(p.ctx)

	jellyfinTracks := p.jellfyin.GetJellyfinServersMostPlayedTracks()

	tracks := make([]playerLib.Track, 0, len(fsTracks)+len(jellyfinTracks))

	tracks = append(tracks, playerLib.TrackFromRow(p.resolver(), fsTracks)...)

	for _, a := range jellyfinTracks {
		for _, i := range a.Items {
			tracks = append(tracks, playerLib.JellyfinDataToTrack(p.GetUrl(), a.BaseUrl, a.Token, i))
		}
	}

	slices.SortFunc(tracks, func(a, b playerLib.Track) int {
		return int(b.PlayCount - a.PlayCount)
	})

	return tracks
}

func (p *Player) GetArtists() []playerLib.Artist {
	artistsDb, err := p.db.GetArtists(p.ctx)
	if err != nil {
		return nil
	}

	resolver := p.resolver()
	artists := make([]playerLib.Artist, 0, len(artistsDb))
	for _, a := range artistsDb {
		artists = append(artists, playerLib.ArtistFromRow(resolver, a))
	}

	slices.SortFunc(artists, func(i, j playerLib.Artist) int {
		return strings.Compare(i.Name, j.Name)
	})

	return playerLib.GroupArtistsByMbzid(p.settings.settingsData.PreferedMusicSource, artists)
}

func (p *Player) GetAllTracks(limit, offset int64) []playerLib.Track {
	tracks, err := p.db.GetTracks(p.ctx, generated.GetTracksParams{Limit: limit, Offset: offset})
	if err != nil {
		return nil
	}

	slices.SortFunc(tracks, func(i, j generated.TrackWithDetail) int {
		return strings.Compare(i.Title, j.Title)
	})

	return playerLib.TrackFromRow(p.resolver(), tracks)
}

func (p *Player) GetArtistAlbums(artistMbzId, excludedAlbumId string) []playerLib.Album {
	if artistMbzId == "" {
		return []playerLib.Album{}
	}

	albums, err := p.db.GetAlbumsFromArtist(p.ctx, generated.GetAlbumsFromArtistParams{ArtistID: &artistMbzId, ExcludeAlbumID: excludedAlbumId})
	if err != nil {
		return nil
	}

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, playerLib.AlbumsFromRows(p.resolver(), albums))
}

func (p *Player) SearchItems(search string) []playerLib.SearchItem {
	if strings.TrimSpace(search) == "" {
		return nil
	}

	items := make([]playerLib.SearchItem, 0)

	fields := strings.Fields(search)
	parts := make([]string, 0, len(fields))
	for _, f := range fields {
		escaped := strings.ReplaceAll(f, `"`, `""`)
		parts = append(parts, `"`+escaped+`"*`)
	}
	query := strings.Join(parts, " ")

	fsItems, _ := p.db.SearchItems(p.ctx, query, 100)

	resolver := p.resolver()
	for _, i := range fsItems {
		items = append(items, playerLib.ItemToSearchItem(resolver, i))
	}

	return playerLib.GroupSearchItems(p.settings.settingsData.PreferedMusicSource, items)
}

func (p *Player) GetSourceStats(id string) *playerLib.SourceStats {
	switch p.getSourceProvider(id) {
	case playerLib.Jellyfin:
		stats, _ := p.jellfyin.getJellyfinServerStats(id)
		return stats
	case playerLib.Files:
		tracksCount, _ := p.db.GetSourceTracksCount(p.ctx, id)
		albumsCount, _ := p.db.GetSourceAlbumsCount(p.ctx, id)

		return &playerLib.SourceStats{
			Albums: int(albumsCount),
			Tracks: int(tracksCount),
		}
	default:
		return nil
	}
}

// handle search across all sources, send event for player, save queue / current, report playback when jellyfin item

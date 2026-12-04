package services

import (
	"context"
	"fmt"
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

func (p *Player) GetAlbums(shuffle bool) []playerLib.Album {
	fsAlbums, _ := p.db.GetAlbums(p.ctx)

	jellyfinAlbums := p.jellfyin.GetJellyfinServersAlbums()

	albums := make([]playerLib.Album, 0, len(fsAlbums)+len(jellyfinAlbums))

	for _, a := range fsAlbums {
		albums = append(albums, playerLib.AlbumFromRow(p.GetUrl(), true, a))
	}

	albums = append(albums, jellyfinAlbums...)

	if shuffle {
		rand.Shuffle(len(albums), func(i, j int) {
			albums[i], albums[j] = albums[j], albums[i]
		})
	} else {
		slices.SortFunc(albums, func(i, j playerLib.Album) int {
			return strings.Compare(i.Title, j.Title)
		})
	}

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, albums)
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

	fmt.Println("albumId", albumId)
	fsAlbum, _ := p.db.GetAlbumById(p.ctx, generated.GetAlbumByIdParams{ID: albumId, MbzReleaseGroupID: &albumId})
	jellyfinAlbum := p.jellfyin.GetJellyfinServersAlbum(albumId)

	allAlbums := make([]playerLib.Album, 0, len(fsAlbum)+len(jellyfinAlbum))

	for _, fsA := range fsAlbum {
		allAlbums = append(allAlbums, playerLib.AlbumFromRow(p.GetUrl(), true, fsA))
	}

	allAlbums = append(allAlbums, jellyfinAlbum...)

	if len(allAlbums) == 0 {
		return playerLib.Album{}
	}

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, allAlbums)[0]
}

func (p *Player) GetArtist(artistId string) playerLib.Artist {
	fsArtist, _ := p.db.GetArtistById(p.ctx, generated.GetArtistByIdParams{ID: artistId, Mbzid: &artistId})
	jellyfinArtist := p.jellfyin.GetJellyfinServersArtist(artistId)

	allArtists := make([]playerLib.Artist, 0, len(fsArtist)+len(jellyfinArtist))

	for _, fsA := range fsArtist {
		allArtists = append(allArtists, playerLib.ArtistFromRow(p.GetUrl(), fsA))
	}
	allArtists = append(allArtists, jellyfinArtist...)

	if len(allArtists) == 0 {
		return playerLib.Artist{}
	}

	return playerLib.GroupArtistsByMbzid(p.settings.settingsData.PreferedMusicSource, allArtists)[0]
}

func (p *Player) GetAlbumTracks(sourceId, albumId string) ([]playerLib.Track, error) {
	switch p.getSourceProvider(sourceId) {
	case playerLib.Files:
		tracks, err := p.db.GetAlbumTracks(p.ctx, generated.GetAlbumTracksParams{SrcID: sourceId, AlbumID: albumId})
		if err != nil {
			return nil, err
		}

		return playerLib.TrackFromRow(p.GetUrl(), tracks), nil
	case playerLib.Jellyfin:
		tracks, err := p.jellfyin.GetJellyfinAlbumTracks(sourceId, albumId)
		if err != nil {
			return nil, err
		}

		return tracks, nil
	default:
		return nil, nil
	}
}

func (p *Player) GetLyrics(sourceId, trackId string) playerLib.TrackLyrics {
	switch p.getSourceProvider(sourceId) {
	case playerLib.Files:
		lyrics, err := p.db.GetTrackLyrics(p.ctx, trackId)
		if err != nil {
			return playerLib.TrackLyrics{}
		}

		return playerLib.TrackLyrics{
			Plain:  metadata.ParsePlain(utils.Deref(lyrics.Lyrics)),
			Synced: metadata.ParseSynced(utils.Deref(lyrics.SyncedLyrics)),
		}
	case playerLib.Jellyfin:
		jellyfinLyrics, err := p.jellfyin.GetJellyfinLyrics(sourceId, trackId)
		if err != nil {
			return playerLib.TrackLyrics{}
		}

		lyrics := playerLib.TrackLyrics{
			Plain:  make([]string, 0),
			Synced: make([]metadata.SyncedLyric, 0),
		}

		synced := false
		for _, l := range jellyfinLyrics.GetLyrics() {
			if l.HasStart() {
				synced = true
				break
			}
		}

		for _, l := range jellyfinLyrics.GetLyrics() {
			if synced {
				lyrics.Synced = append(lyrics.Synced, metadata.SyncedLyric{
					Timestamp: l.GetStart() / 10_000,
					Lyric:     l.GetText(),
				})
			} else {
				lyrics.Plain = append(lyrics.Plain, l.GetText())
			}
		}

		return lyrics
	default:
		return playerLib.TrackLyrics{}
	}
}

func (p *Player) PlayTrack(id string) error {
	return p.db.UpdatePlayCount(p.ctx, id)
}

func (p *Player) GetRecentReleases() []playerLib.Album {
	data, _ := p.db.GetNewReleases(p.ctx)

	jellyfinAlbums := p.jellfyin.GetJellyfinServersRecentAlbums()

	albums := make([]playerLib.Album, 0, len(data)+len(jellyfinAlbums))

	for _, a := range data {
		albums = append(albums, playerLib.AlbumFromRow(p.GetUrl(), true, a))
	}

	albums = append(albums, jellyfinAlbums...)

	slices.SortStableFunc(albums, func(a, b playerLib.Album) int {
		return strings.Compare(*b.ReleaseDate, *a.ReleaseDate)
	})

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, albums)
}

func (p *Player) GetRecentlyAdded() []playerLib.Album {
	data, _ := p.db.GetRecentlyAdded(p.ctx)

	jellyfinAlbums := p.jellfyin.GetJellyfinServersRecentlyAddedAlbums()

	albums := make([]playerLib.Album, 0, len(data)+len(jellyfinAlbums))

	for _, a := range data {
		albums = append(albums, playerLib.AlbumFromRow(p.GetUrl(), true, a))
	}

	albums = append(albums, jellyfinAlbums...)

	slices.SortStableFunc(albums, func(a, b playerLib.Album) int {
		return b.AddedAt.Compare(a.AddedAt)
	})

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, albums)
}

func (p *Player) GetMostPlayedTracks() []playerLib.Track {
	fsTracks, _ := p.db.GetMostPlayedTracks(p.ctx)

	jellyfinTracks := p.jellfyin.GetJellyfinServersMostPlayedTracks()

	tracks := make([]playerLib.Track, 0, len(fsTracks)+len(jellyfinTracks))

	tracks = append(tracks, playerLib.TrackFromRow(p.GetUrl(), fsTracks)...)

	for _, a := range jellyfinTracks {
		for _, i := range a.Items {
			tracks = append(tracks, playerLib.JellyfinDataToTrack(a.BaseUrl, a.Token, i))
		}
	}

	slices.SortFunc(tracks, func(a, b playerLib.Track) int {
		return int(b.PlayCount - a.PlayCount)
	})

	return tracks
}

func (p *Player) GetArtists() []playerLib.Artist {
	fsArtists, _ := p.db.GetArtists(p.ctx)

	jellyfinArtists := p.jellfyin.GetJellyfinServersArtists()

	artists := make([]playerLib.Artist, 0, len(fsArtists)+len(jellyfinArtists))

	for _, a := range fsArtists {
		artists = append(artists, playerLib.ArtistFromRow(p.GetUrl(), a))
	}

	for _, a := range jellyfinArtists {
		for _, i := range a.Items {
			artists = append(artists, playerLib.JellyfinDataToArtist(a.BaseUrl, a.Token, i))
		}
	}

	slices.SortFunc(artists, func(i, j playerLib.Artist) int {
		return strings.Compare(i.Name, j.Name)
	})

	return playerLib.GroupArtistsByMbzid(p.settings.settingsData.PreferedMusicSource, artists)
}

func (p *Player) GetAllTracks() []playerLib.Track {
	fsTracks, _ := p.db.GetTracks(p.ctx)

	jellyfinTracks := p.jellfyin.GetJellyfinServersTracks()

	tracks := make([]playerLib.Track, 0, len(fsTracks)+len(jellyfinTracks))

	tracks = append(tracks, playerLib.TrackFromRow(p.GetUrl(), fsTracks)...)

	tracks = append(tracks, jellyfinTracks...)

	slices.SortFunc(tracks, func(i, j playerLib.Track) int {
		return strings.Compare(i.Title, j.Title)
	})

	return tracks
}

func (p *Player) GetArtistAlbums(artistMbzId, excludedAlbumId string) []playerLib.Album {
	fmt.Println(artistMbzId)
	if artistMbzId == "" {
		return []playerLib.Album{}
	}

	data, _ := p.db.GetAlbumsFromArtist(p.ctx, generated.GetAlbumsFromArtistParams{ArtistID: &artistMbzId, ExcludeAlbumID: excludedAlbumId})
	jellfinArtistAlbums := p.jellfyin.GetJellyfinServersArtistsAlbums(artistMbzId, excludedAlbumId)

	albums := make([]playerLib.Album, 0, len(data))

	for _, a := range data {
		albums = append(albums, playerLib.AlbumFromRow(p.GetUrl(), true, a))
	}

	for _, a := range jellfinArtistAlbums {
		for _, i := range a.Items {
			albums = append(albums, playerLib.JellyfinDataToAlbum(a.BaseUrl, i, nil))
		}
	}

	return playerLib.GroupAlbumByReleaseGroup(p.settings.settingsData.PreferedMusicSource, albums)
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

	fsItems, _ := p.db.SearchItems(p.ctx, query)

	for _, i := range fsItems {
		items = append(items, playerLib.ItemToSearchItem(p.GetUrl(), i))
	}

	// search through all jellyfin servers

	jellyfinItems := p.jellfyin.SearchJellyfinServers(search)
	items = append(items, playerLib.JellyfinToSearchItems(jellyfinItems)...)

	return items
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

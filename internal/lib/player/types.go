package player

import (
	"time"
	"trackfm/internal/lib/metadata"

	jellyfin "github.com/sj14/jellyfin-go/api"
)

type Provider string

const (
	Jellyfin Provider = "jellyfin"
	// navidrome Provider = "navidrome"
	Files Provider = "files"
)

type Source struct {
	Id       string   `json:"id"`
	Type     Provider `json:"type"`
	ServerId *string  `json:"serverId,omitempty"`
	Url      string   `json:"url"`
	Uri      *string  `json:"uri,omitempty"`
}

type Artist struct {
	Id           string   `json:"id"`
	Source       []Source `json:"source"`
	MbzId        *string  `json:"mbzid,omitempty"`
	Name         string   `json:"name"`
	PrimaryUrl   string   `json:"primaryUrl,omitempty"`
	SavedPrimary *string  `json:"savedPrimary,omitempty"`
	LogoUrl      *string  `json:"logoUrl,omitempty"`
	SavedLogo    *string  `json:"savedLogo,omitempty"`
	FanartUrl    *string  `json:"fanartUrl,omitempty"`
	SavedFanart  *string  `json:"savedFanart,omitempty"`
}

type TrackSpec struct {
	BitRate    int64  `json:"bitrate"`
	SampleRate int64  `json:"sampleRate"`
	Channels   int64  `json:"channels"`
	Format     string `json:"format"`
}

type TrackLyrics struct {
	Plain  []string               `json:"plainLyrics,omitempty"`
	Synced []metadata.SyncedLyric `json:"syncedLyrics,omitempty"`
}

type Track struct {
	Source               Source     `json:"source"`
	Id                   string     `json:"id"`
	MbzId                *string    `json:"mbzid,omitempty"`
	Title                string     `json:"title"`
	AlbumId              string     `json:"albumId"`
	AlbumTitle           string     `json:"albumTitle"`
	AlbumMbzReleaseGroup string     `json:"mbzReleaseGroup,omitempty"`
	Duration             int64      `json:"duration"`
	DiscNo               int64      `json:"disc"`
	TrackNo              int64      `json:"pos"`
	Artists              []Artist   `json:"artists"`
	Image                string     `json:"image"`
	PlayCount            int64      `json:"playCount"`
	SavedImage           *string    `json:"savedImage,omitempty"`
	Specs                *TrackSpec `json:"specs,omitempty"`
}

type Album struct {
	Source            []Source  `json:"source"`
	Id                string    `json:"id"`
	MbzId             *string   `json:"mbzid,omitempty"`
	MbzReleaseGroupId *string   `json:"mbzReleaseGroupId,omitempty"`
	Title             string    `json:"title"`
	Artists           []Artist  `json:"artists"`
	Tracks            []Track   `json:"tracks,omitempty"`
	ReleaseDate       *string   `json:"releaseDate,omitempty"`
	AddedAt           time.Time `json:"addedAt"`
	PlayCount         int64     `json:"playCount"`
	Image             string    `json:"image"`
	SavedImage        *string   `json:"savedImage,omitempty"`
}

type SearchItemType string

const (
	AlbumItem  SearchItemType = "Album"
	TrackItem  SearchItemType = "Track"
	ArtistItem SearchItemType = "Artist"
)

type SearchItem struct {
	Source Source `json:"source"`

	Id   string         `json:"id"`
	Type SearchItemType `json:"type"`

	Title    string `json:"title"`
	ImageUrl string `json:"image_url"`

	ArtistNames *string `json:"artist_names,omitempty"`
	AlbumID     *string `json:"album_id,omitempty"`
}

type SourceStats struct {
	Albums int `json:"albums"`
	Tracks int `json:"tracks"`
}

type JellyfinItems struct {
	BaseUrl  string
	UserId   string
	DeviceId string
	Token    string
	Items    []jellyfin.BaseItemDto
}

type trackDB struct {
	Id         string  `json:"id"`
	SrcId      string  `json:"srcid"`
	MbzId      *string `json:"mbzid,omitempty"`
	Title      string  `json:"title"`
	Path       string  `json:"path"`
	AlbumId    string  `json:"album_id"`
	AlbumTitle string  `json:"album_title"`
	// TODO: add album mbzid
	ThumbnailUrl     string   `json:"thumbnail_url"`
	SavedThumbnail   *string  `json:"saved_thumbnail"`
	DiscNo           int64    `json:"disc_no"`
	TrackNo          int64    `json:"track_no"`
	DurationMs       int64    `json:"duration_ms"`
	Artists          []Artist `json:"artists"`
	PlayCount        int64    `json:"play_count"`
	Bitrate          int64    `json:"bitrate"`
	SampleRate       int64    `json:"sample_rate"`
	Channels         int64    `json:"channels"`
	Format           string   `json:"format"`
	Lyrics           string   `json:"lyrics"`
	SyncedLyrics     string   `json:"synced_lyrics"`
	WordSyncedLyrics string   `json:"wordsynced_lyrics"`
}

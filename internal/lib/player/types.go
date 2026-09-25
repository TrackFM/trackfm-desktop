package player

type Provider string

const (
	Jellyfin Provider = "jellyfin"
	// navidrome Provider = "navidrome"
	Files Provider = "files"
)

type Source struct {
	Type Provider `json:"name"`
	Url  string   `json:"url"`
	Uri  string   `json:"uri"`
}

type Artist struct {
	Id         int64   `json:"id"`
	MbzId      *string `json:"mbzid,omitempty"`
	Name       string  `json:"name"`
	Image      string  `json:"image"`
	SavedImage *string `json:"savedImage,omitempty"`
}

type Track struct {
	Source     Source   `json:"source"`
	Id         int64    `json:"id"`
	MbzId      *string  `json:"mbzid,omitempty"`
	Title      string   `json:"title"`
	AlbumId    int64    `json:"albumId"`
	AlbumTitle string   `json:"albumTitle"`
	Duration   int64    `json:"duration"`
	DiscNo     int64    `json:"disc"`
	TrackNo    int64    `json:"pos"`
	Artists    []Artist `json:"artists"`
	Image      string   `json:"image"`
	SavedImage *string  `json:"savedImage,omitempty"`
}

type Album struct {
	Id          int64    `json:"id"`
	MbzId       *string  `json:"mbzid,omitempty"`
	Title       string   `json:"title"`
	Artists     []Artist `json:"artists"`
	Tracks      []Track  `json:"tracks"`
	ReleaseDate *string  `json:"releaseDate,omitempty"`
	Image       string   `json:"image"`
	SavedImage  *string  `json:"savedImage,omitempty"`
}

package metadata

// TODO: separate like realease media etc in its own struct
type MBZReleaseResponse struct {
	Id           string `json:"id"`
	Title        string `json:"title"`
	Date         string `json:"date"`
	ReleaseGroup struct {
		Id string `json:"id"`
	} `json:"release-group"`
	CoversArt struct {
		Count int `json:"count"`
	} `json:"cover-art-archive"`
	ArtistCredit []struct {
		Name   string `json:"name"`
		Artist struct {
			Id string `json:"id"`
		} `json:"artist"`
	} `json:"artist-credit"`
	Media []struct {
		TrackCount int `json:"track-count"`
		Tracks     []struct {
			Number    string `json:"number"`
			Recording struct {
				Id           string `json:"id"`
				Title        string `json:"title"`
				ArtistCredit []struct {
					Artist struct {
						Id   string `json:"id"`
						Name string `json:"name"`
					} `json:"artist"`
				} `json:"artist-credit"`
			} `json:"recording"`
			Length int `json:"length"`
		} `json:"tracks"`
		Position int `json:"position"`
	} `json:"media"`
}

type MBZQueryResponse struct {
	Releases []struct {
		Id           string `json:"id"`
		Score        int    `json:"score"`
		ReleaseGroup struct {
			Id string `json:"id"`
		} `json:"release-group"`
		TrackCount int `json:"track-count"`
	} `json:"releases"`
}

type MBZArtistResponse struct {
	Name   string `json:"name"`
	Genres []struct {
		Name string `json:"name"`
	} `json:"genres"`
}

type lrclibLyricsResponse struct {
	PlainLyrics  string `json:"plainLyrics,omitempty"`
	SyncedLyrics string `json:"syncedLyrics,omitempty"`
}

type MBZTags string

const (
	trackId        MBZTags = "musicbrainz_trackid"
	releaseGroupId MBZTags = "musicbrainz_releasegroupid"
	albumId        MBZTags = "musicbrainz_albumid"
	artistId       MBZTags = "musicbrainz_artistid"
)

type MusicBrainzTags struct {
	TrackId        string
	ReleaseGroupId string
	AlbumId        string
	ArtistId       string
}

type SyncedLyric struct {
	Timestamp int64  `json:"timestamp"`
	Lyric     string `json:"lyric"`
}

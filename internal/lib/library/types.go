package library

type ImageDataAlbum struct {
	ThumbnailUrl      string
	CoverUrl          string
	SavedThumbnailUrl string
	SavedCoverUrl     string
}

type ImageDataArtist struct {
	PrimaryUrl      string
	LogoUrl         string
	FanartUrl       string
	SavedPrimaryUrl string
	SavedLogoUrl    string
	SavedFanartUrl  string
}

type AlbumData struct {
	SrcId string
	Id    string

	Mbzid          string
	ReleaseGroupId string
	Path           string
	Date           string
	Name           string

	Images *ImageDataAlbum

	Artists     []*Artist
	TracksCount int
	Tracks      []*AlbumTrack
	// add genre maybe later if usefull

	AddedAt *string
}

type Artist struct {
	SrcId string
	Id    string

	Mbzid string
	Name  string

	Images *ImageDataArtist
}

type TrackSpec struct {
	BitRate    int64
	SampleRate int64
	Channels   int64
	Format     string
}

type AlbumTrack struct {
	SrcId string
	Id    string

	Mbzid    string
	Disc     int
	Number   int
	Title    string
	Duration int
	Path     string
	Artists  []*Artist
	Lyrics   TrackLyrics
	Specs    TrackSpec
}

type TrackLyrics struct {
	Plain  *string
	Synced *string
}

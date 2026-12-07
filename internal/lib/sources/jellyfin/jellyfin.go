package jellyfinSource

import (
	"fmt"
	"strings"
	"trackfm/internal/lib/library"
	"trackfm/internal/utils"

	jellyfin "github.com/sj14/jellyfin-go/api"
)

func BuildLyricsStrings(lines []jellyfin.LyricLine) (*string, *string) {
	if len(lines) == 0 {
		return nil, nil
	}

	texts := make([]string, len(lines))
	syncedLines := make([]string, 0, len(lines))

	for i, l := range lines {
		text := l.GetText()
		texts[i] = text

		if l.Start.IsSet() && l.Start.Get() != nil {
			ms := *l.Start.Get() / 10_000
			syncedLines = append(syncedLines, fmt.Sprintf(
				"[%02d:%02d.%02d]%s",
				ms/60_000,
				(ms/1000)%60,
				(ms%1000)/10,
				text,
			))
		}
	}

	plain := strings.Join(texts, "\n")
	var synced *string
	if len(syncedLines) > 0 {
		s := strings.Join(syncedLines, "\n")
		synced = &s
	}

	return &plain, synced
}

func imageTag(item jellyfin.BaseItemDto, imageType string) string {
	if tag := item.ImageTags[imageType]; tag != nil {
		return *tag
	}
	return ""
}

func AlbumPath(serverId, albumId string) string {
	return fmt.Sprintf("jellyfin://%s/%s", serverId, albumId)
}

func TrackPath(serverId, albumId, trackId string) string {
	return fmt.Sprintf("jellyfin://%s/%s/%s", serverId, albumId, trackId)
}

func ToArtist(serverId, baseUrl string, item jellyfin.BaseItemDto) *library.Artist {
	images := &library.ImageDataArtist{}

	if tag := imageTag(item, "Primary"); tag != "" {
		images.PrimaryUrl = utils.JellyfinImageUrl(baseUrl, item.GetId(), "Primary", tag, 0, 500)
	}
	if tag := imageTag(item, "Logo"); tag != "" {
		images.LogoUrl = utils.JellyfinImageUrl(baseUrl, item.GetId(), "Logo", tag, 0, 500)
	}
	if len(item.BackdropImageTags) > 0 {
		images.FanartUrl = utils.JellyfinImageUrl(baseUrl, item.GetId(), "Backdrop", item.BackdropImageTags[0], 0, 1000)
	}

	return &library.Artist{
		SrcId:  serverId,
		Id:     item.GetId(),
		Mbzid:  utils.Deref(utils.JellyfinProviderId(item, "MusicBrainzArtist")),
		Name:   item.GetName(),
		Images: images,
	}
}

func resolveArtists(serverId, baseUrl string, refs []jellyfin.NameGuidPair, known map[string]jellyfin.BaseItemDto) []*library.Artist {
	artists := make([]*library.Artist, 0, len(refs))

	for _, ref := range refs {
		var artist *library.Artist
		if item, ok := known[ref.GetId()]; ok {
			artist = ToArtist(serverId, baseUrl, item)
		} else {
			artist = &library.Artist{SrcId: serverId, Id: ref.GetId(), Name: ref.GetName()}
		}

		if artist.Name == "" {
			continue
		}

		artists = append(artists, artist)
	}

	return artists
}

func releaseDate(item jellyfin.BaseItemDto) string {
	if date, ok := item.GetPremiereDateOk(); ok && date != nil && !date.IsZero() {
		return date.Format("2006-01-02")
	}
	if year := item.GetProductionYear(); year > 0 {
		return fmt.Sprintf("%d", year)
	}
	return ""
}

func ToAlbum(serverId, baseUrl string, item jellyfin.BaseItemDto, artists map[string]jellyfin.BaseItemDto) *library.AlbumData {
	images := &library.ImageDataAlbum{}
	if tag := imageTag(item, "Primary"); tag != "" {
		images.ThumbnailUrl = utils.JellyfinImageUrl(baseUrl, item.GetId(), "Primary", tag, 0, 500)
		images.CoverUrl = utils.JellyfinImageUrl(baseUrl, item.GetId(), "Primary", tag, 0, 1200)
	}

	album := &library.AlbumData{
		SrcId: serverId,
		Id:    item.GetId(),

		Mbzid:          utils.Deref(utils.JellyfinProviderId(item, "MusicBrainzAlbum")),
		ReleaseGroupId: utils.Deref(utils.JellyfinProviderId(item, "MusicBrainzReleaseGroup")),
		Path:           AlbumPath(serverId, item.GetId()),
		Date:           releaseDate(item),
		Name:           item.GetName(),

		Images:  images,
		Artists: resolveArtists(serverId, baseUrl, item.AlbumArtists, artists),
	}

	if created, ok := item.GetDateCreatedOk(); ok && created != nil {
		addedAt := created.Format("2006-01-02")
		album.AddedAt = &addedAt
	}

	if len(album.Artists) == 0 {
		album.Artists = []*library.Artist{{SrcId: serverId, Name: "Unknown Artist"}}
	}

	return album
}

func ToTrack(serverId, baseUrl string, item jellyfin.BaseItemDto, artists map[string]jellyfin.BaseItemDto) *library.AlbumTrack {
	disc := int(item.GetParentIndexNumber())
	if disc == 0 {
		disc = 1
	}

	track := &library.AlbumTrack{
		SrcId: serverId,
		Id:    item.GetId(),

		Mbzid:    utils.Deref(utils.JellyfinProviderId(item, "MusicBrainzTrack")),
		Path:     TrackPath(serverId, item.GetAlbumId(), item.GetId()),
		Title:    item.GetName(),
		Duration: int(item.GetRunTimeTicks() / 10_000),
		Disc:     disc,
		Number:   int(item.GetIndexNumber()),
	}

	refs := item.ArtistItems
	if len(refs) == 0 {
		refs = item.AlbumArtists
	}
	track.Artists = resolveArtists(serverId, baseUrl, refs, artists)

	if len(item.MediaSources) > 0 {
		src := item.MediaSources[0]
		track.Specs = library.TrackSpec{
			BitRate: int64(src.GetBitrate()),
			Format:  src.GetContainer(),
		}

		for _, s := range src.MediaStreams {
			if s.GetType() != jellyfin.MEDIASTREAMTYPE_AUDIO {
				continue
			}

			if codec := s.GetCodec(); codec != "" {
				track.Specs.Format = codec
			}
			track.Specs.SampleRate = int64(s.GetSampleRate())
			track.Specs.Channels = int64(s.GetChannels())
			if bitrate := s.GetBitRate(); bitrate > 0 {
				track.Specs.BitRate = int64(bitrate)
			}

			break
		}
	}

	return track
}

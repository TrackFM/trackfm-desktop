package player

import (
	"trackfm/internal/utils"

	jellyfin "github.com/sj14/jellyfin-go/api"
)

func JellyfinDataToTrack(playerUrl, serverUrl, token string, data jellyfin.BaseItemDto) Track {
	src := []Source{
		{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
		},
	}

	artists := make([]Artist, 0, len(data.ArtistItems))
	for _, a := range data.ArtistItems {
		banner := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Backdrop", "", 0, 1000)
		logo := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Logo", "", 0, 500)

		artists = append(artists, Artist{
			Id:         a.GetId(),
			Source:     src,
			Name:       a.GetName(),
			PrimaryUrl: utils.JellyfinImageUrl(serverUrl, a.GetId(), "Primary", "", 0, 500),
			FanartUrl:  &banner,
			LogoUrl:    &logo,
		})
	}

	var specs *TrackSpec
	if len(data.MediaSources) > 0 {
		src := data.MediaSources[0]

		specs = &TrackSpec{
			BitRate: int64(src.GetBitrate()),
			Format:  src.GetContainer(),
		}

		for _, s := range src.MediaStreams {
			if s.GetType() != jellyfin.MEDIASTREAMTYPE_AUDIO {
				continue
			}

			specs.Format = s.GetCodec()
			specs.SampleRate = int64(s.GetSampleRate())
			specs.Channels = int64(s.GetChannels())

			if bitrate := s.GetBitRate(); bitrate > 0 {
				specs.BitRate = int64(bitrate)
			}

			break
		}
	}

	uri := utils.ItemUri(serverUrl, data)
	mbzreleasegroupId := utils.JellyfinProviderId(data, "MusicBrainzRelease")
	image := utils.JellyfinImageUrl(serverUrl, data.GetAlbumId(), "Primary", data.GetAlbumPrimaryImageTag(), 0, 500)

	return Track{
		Id:                   data.GetId(),
		MbzId:                utils.JellyfinProviderId(data, "MusicBrainzTrack"),
		Title:                data.GetName(),
		AlbumId:              data.GetAlbumId(),
		AlbumTitle:           data.GetAlbum(),
		AlbumMbzReleaseGroup: utils.Deref(mbzreleasegroupId),
		DiscNo:               int64(data.GetParentIndexNumber()),
		TrackNo:              int64(data.GetIndexNumber()),
		Duration:             data.GetRunTimeTicks() / 10_000,
		Artists:              artists,
		PlayCount:            utils.JellyfinPlayCount(data),
		Specs:                specs,
		Image:                &image,
		Source: Source{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
			Url:      utils.PlayerUrl(playerUrl, data.GetId()),
			Uri:      &uri,
		},
	}
}

package player

import (
	"strings"
	"trackfm/internal/utils"

	"github.com/sj14/jellyfin-go/api"
	jellyfin "github.com/sj14/jellyfin-go/api"
)

func JellyfinDataToAlbum(serverUrl string, data jellyfin.BaseItemDto, albumArtists *[]jellyfin.BaseItemDto) Album {
	src := []Source{
		{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
		},
	}

	artists := make([]Artist, 0, len(data.AlbumArtists))

	if albumArtists != nil && len(*albumArtists) != 0 {
		for _, a := range *albumArtists {
			banner := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Backdrop", "", 0, 1000)
			logo := utils.JellyfinImageUrl(serverUrl, a.GetId(), "Logo", "", 0, 500)

			artists = append(artists, Artist{
				Id:         a.GetId(),
				MbzId:      utils.JellyfinProviderId(a, "MusicBrainzArtist"),
				Source:     src,
				Name:       a.GetName(),
				PrimaryUrl: utils.JellyfinImageUrl(serverUrl, a.GetId(), "Primary", "", 0, 500),
				FanartUrl:  &banner,
				LogoUrl:    &logo,
			})
		}
	} else {
		for _, a := range data.AlbumArtists {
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
	}

	image := ""
	// getter get for parent so doesnt work on album itself since it has no parent
	if tag := data.ImageTags["Primary"]; tag != nil && *tag != "" {
		image = utils.JellyfinImageUrl(serverUrl, data.GetId(), "Primary", *tag, 0, 500)
	}

	realeased := ""
	year, ok := data.GetPremiereDateOk()
	if ok {
		realeased = year.Format("2006-01-02")
	}

	uri := utils.ItemUri(serverUrl, data)

	return Album{
		Source: []Source{
			{
				Id:       data.GetServerId(),
				Type:     Jellyfin,
				ServerId: data.ServerId.Get(),
				Uri:      &uri,
			},
		},
		Id:                data.GetId(),
		MbzId:             utils.JellyfinProviderId(data, "MusicBrainzAlbum"),
		MbzReleaseGroupId: utils.JellyfinProviderId(data, "MusicBrainzReleaseGroup"),
		Title:             data.GetName(),
		Artists:           artists,
		ReleaseDate:       &realeased,
		AddedAt:           data.GetDateCreated(),
		PlayCount:         utils.JellyfinPlayCount(data),
		Image:             image,
	}
}

func JellyfinDataToTrack(serverUrl, token string, data jellyfin.BaseItemDto) Track {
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
			if s.GetType() != api.MEDIASTREAMTYPE_AUDIO {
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
		Image:                utils.JellyfinImageUrl(serverUrl, data.GetAlbumId(), "Primary", data.GetAlbumPrimaryImageTag(), 0, 500),
		Source: Source{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
			Url:      utils.ItemUrl(serverUrl, token, data),
			Uri:      &uri,
		},
	}
}

func JellyfinDataToArtist(serverUrl, token string, data jellyfin.BaseItemDto) Artist {
	uri := utils.ItemUri(serverUrl, data)

	primary := utils.JellyfinImageUrl(serverUrl, data.GetId(), "Primary", "", 0, 500)
	banner := utils.JellyfinImageUrl(serverUrl, data.GetId(), "Backdrop", "", 0, 1000)
	logo := utils.JellyfinImageUrl(serverUrl, data.GetId(), "Logo", "", 0, 500)

	return Artist{
		Source: []Source{
			{
				Id:       data.GetServerId(),
				Type:     Jellyfin,
				ServerId: data.ServerId.Get(),
				Url:      utils.ItemUrl(serverUrl, token, data),
				Uri:      &uri,
			},
		},
		Id:         data.GetId(),
		MbzId:      utils.JellyfinProviderId(data, "MusicBrainzArtist"),
		Name:       data.GetName(),
		PrimaryUrl: primary,
		LogoUrl:    &logo,
		FanartUrl:  &banner,
	}
}

func jellyfinItemToSearchItem(baseUrl, token string, data jellyfin.BaseItemDto) SearchItem {

	var itemType SearchItemType
	switch data.GetType() {
	case jellyfin.BASEITEMKIND_MUSIC_ALBUM:
		itemType = AlbumItem
	case jellyfin.BASEITEMKIND_AUDIO:
		itemType = TrackItem
	case jellyfin.BASEITEMKIND_MUSIC_ARTIST:
		itemType = ArtistItem
	}

	url := ""
	if data.GetType() == jellyfin.BASEITEMKIND_AUDIO {
		url = utils.ItemUrl(baseUrl, token, data)
	}

	var artists *string
	if len(data.GetArtists()) > 0 {
		joined := strings.Join(data.GetArtists(), ", ")
		artists = &joined
	}

	var albumId *string
	if id := data.GetAlbumId(); id != "" {
		albumId = &id
	}

	uri := utils.ItemUri(baseUrl, data)

	id, tag := data.GetId(), ""
	if p, ok := data.GetImageTags()["Primary"]; ok && p != nil {
		tag = *p
	}
	if tag == "" {
		id, tag = data.GetAlbumId(), data.GetAlbumPrimaryImageTag()
	}

	return SearchItem{
		Source: Source{
			Id:       data.GetServerId(),
			Type:     Jellyfin,
			ServerId: data.ServerId.Get(),
			Url:      url,
			Uri:      &uri,
		},
		Id:          data.GetId(),
		Type:        itemType,
		Title:       data.GetName(),
		ImageUrl:    utils.JellyfinImageUrl(baseUrl, id, "Primary", tag, 0, 120),
		ArtistNames: artists,
		AlbumID:     albumId,
	}
}

func JellyfinToSearchItems(data []JellyfinItems) []SearchItem {
	if len(data) == 0 {
		return nil
	}

	items := make([]SearchItem, 0)

	for _, d := range data {
		for _, i := range d.Items {
			items = append(items, jellyfinItemToSearchItem(d.BaseUrl, d.Token, i))
		}
	}

	return items
}

func JellyfinDataToAlbumWithArtist(baseurl string, albums []jellyfin.BaseItemDto, artists map[string]jellyfin.BaseItemDto) []Album {
	playerAlbums := make([]Album, 0, len(albums))

	for _, a := range albums {
		artistsItems := make([]jellyfin.BaseItemDto, 0, len(a.AlbumArtists))

		for _, aa := range a.AlbumArtists {
			if a, ok := artists[aa.GetId()]; ok {
				artistsItems = append(artistsItems, a)
				continue
			}

			base := jellyfin.NewBaseItemDto()
			base.SetId(aa.GetId())
			base.SetName(aa.GetName())
			artistsItems = append(artistsItems, *base)
		}

		playerAlbums = append(playerAlbums, JellyfinDataToAlbum(baseurl, a, &artistsItems))
	}

	return playerAlbums
}

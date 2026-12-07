package db

import (
	"context"

	"trackfm/db/generated"
	"trackfm/internal/lib/library"
	"trackfm/internal/utils"
)

func upsertArtists(db *generated.Queries, ctx context.Context, data []*library.Artist) ([]string, error) {
	artists := make([]string, 0, len(data))

	for _, a := range data {
		pk := utils.UuidV7()
		if a.Id != "" {
			pk = a.Id
		}

		params := generated.UpsertArtistParams{
			ID:         pk,
			Srcid:      a.SrcId,
			Mbzid:      &a.Mbzid,
			Name:       a.Name,
			PrimaryUrl: "/album/default.png",
		}

		if a.Images != nil {
			if a.Images.PrimaryUrl != "" {
				params.PrimaryUrl = a.Images.PrimaryUrl
			}
			if a.Images.SavedPrimaryUrl != "" {
				params.SavedPrimary = &a.Images.SavedPrimaryUrl
			}
			if a.Images.LogoUrl != "" {
				params.LogoUrl = &a.Images.LogoUrl
			}
			if a.Images.SavedLogoUrl != "" {
				params.LogoUrl = &a.Images.SavedLogoUrl
			}
			if a.Images.FanartUrl != "" {
				params.LogoUrl = &a.Images.FanartUrl
			}
			if a.Images.SavedFanartUrl != "" {
				params.SavedFanart = &a.Images.SavedFanartUrl
			}
		}

		id, err := db.UpsertArtist(ctx, params)
		if err != nil {
			return artists, err
		}

		artists = append(artists, id)
	}

	return artists, nil
}

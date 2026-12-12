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

		if a.Images == nil {
			a.Images = &library.ImageDataArtist{}
		}

		id, err := db.UpsertArtist(ctx, generated.UpsertArtistParams{
			ID:           pk,
			Srcid:        a.SrcId,
			Mbzid:        utils.NilPtr(a.Mbzid),
			Name:         a.Name,
			PrimaryUrl:   utils.NilPtr(a.Images.PrimaryUrl),
			SavedPrimary: utils.NilPtr(a.Images.SavedPrimaryUrl),
			LogoUrl:      utils.NilPtr(a.Images.LogoUrl),
			SavedLogo:    utils.NilPtr(a.Images.SavedLogoUrl),
			FanartUrl:    utils.NilPtr(a.Images.FanartUrl),
			SavedFanart:  utils.NilPtr(a.Images.SavedFanartUrl),
		})
		if err != nil {
			return artists, err
		}

		artists = append(artists, id)
	}

	return artists, nil
}

package db

import (
	"context"
	"trackfm/db/generated"
	"trackfm/internal/lib/musicbrainz"
	"trackfm/internal/utils"
)

func upsertArtists(db *generated.Queries, ctx context.Context, data []*musicbrainz.Artist) ([]string, error) {
	artists := make([]string, 0, len(data))

	for _, a := range data {
		id, err := db.UpsertArtist(ctx, generated.UpsertArtistParams{
			ID:    utils.UuidV7(),
			Srcid: a.SrcId,
			Mbzid: &a.Id,
			Name:  a.Name,
		})
		if err != nil {
			return artists, err
		}

		artists = append(artists, id)
	}

	return artists, nil
}

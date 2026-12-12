package db

import (
	"context"
	"trackfm/db/generated"
	"trackfm/internal/lib/library"
	"trackfm/internal/utils"
)

func UpsertTracks(db *generated.Queries, ctx context.Context, albumId string, data []*library.AlbumTrack) error {
	for _, t := range data {
		artists, err := upsertArtists(db, ctx, t.Artists)
		if err != nil {
			return err
		}

		pk := utils.UuidV7()
		if t.Id != "" {
			pk = t.Id
		}

		id, err := db.UpsertTrack(ctx, generated.UpsertTrackParams{
			ID:           pk,
			Srcid:        t.SrcId,
			Mbzid:        utils.NilPtr(t.Mbzid),
			Path:         t.Path,
			AlbumID:      albumId,
			Title:        t.Title,
			DiscNo:       int64(t.Disc),
			TrackNo:      int64(t.Number),
			DurationMs:   int64(t.Duration),
			Bitrate:      int64(t.Specs.BitRate),
			SampleRate:   int64(t.Specs.SampleRate),
			Channels:     int64(t.Specs.Channels),
			Format:       t.Specs.Format,
			Lyrics:       t.Lyrics.Plain,
			SyncedLyrics: t.Lyrics.Synced,
		})
		if err != nil {
			return err
		}

		for _, a := range artists {
			if err := db.AddTrackArtist(ctx, generated.AddTrackArtistParams{
				TrackID:  &id,
				ArtistID: &a,
			}); err != nil {
				return err
			}
		}

	}

	return nil
}

package db

import (
	"context"
	"trackfm/db/generated"
	"trackfm/internal/lib/metadata"
	"trackfm/internal/utils"
)

func UpsertTracks(db *generated.Queries, ctx context.Context, albumId string, data []*metadata.AlbumTrack) error {
	for _, t := range data {
		artists, err := upsertArtists(db, ctx, t.Artists)
		if err != nil {
			return err
		}

		id, err := db.UpsertTrack(ctx, generated.UpsertTrackParams{
			ID:               utils.UuidV7(),
			Srcid:            t.SrcId,
			Mbzid:            &t.Id,
			Path:             t.Path,
			AlbumID:          albumId,
			Title:            t.Title,
			DiscNo:           int64(t.Disc),
			TrackNo:          int64(t.Number),
			DurationMs:       int64(t.Duration),
			Bitrate:          int64(t.Specs.BitRate),
			SampleRate:       int64(t.Specs.SampleRate),
			Channels:         int64(t.Specs.Channels),
			Format:           t.Specs.Format,
			Lyrics:           t.Lyrics.Plain,
			SyncedLyrics:     t.Lyrics.Synced,
			WordsyncedLyrics: t.Lyrics.WordSynced,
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

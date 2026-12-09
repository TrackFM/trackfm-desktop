package generated

import "context"

const searchSQL = `
SELECT
    si.item_type,
    si.item_id,
    si.src_id,
    CASE si.item_type
        WHEN 'album' THEN al.id
        WHEN 'track' THEN t.album_id
    END AS album_id,
    CASE si.item_type
        WHEN 'artist' THEN ar.mbzid
        WHEN 'album'  THEN al.mbzid
        WHEN 'track'  THEN t.mbzid
    END AS mbz_id,
    CASE si.item_type
        WHEN 'album' THEN al.mbz_release_group_id
        WHEN 'track' THEN tal.mbz_release_group_id
    END AS release_group_id,
    si.title,
    COALESCE(
        CASE si.item_type
            WHEN 'artist' THEN COALESCE(NULLIF(ar.saved_primary, ''),    NULLIF(ar.primary_url, ''))
            WHEN 'album'  THEN COALESCE(NULLIF(al.saved_thumbnail, ''),  NULLIF(al.thumbnail_url, ''))
            WHEN 'track'  THEN COALESCE(NULLIF(tal.saved_thumbnail, ''), NULLIF(tal.thumbnail_url, ''))
        END,
        NULLIF(si.image_url, ''),
        '/album/default.png'
    ) AS image_url,
    si.artist_names,
    si.rank
FROM search_index si
LEFT JOIN artists ar  ON si.item_type = 'artist' AND ar.id = si.item_id
LEFT JOIN albums  al  ON si.item_type = 'album'  AND al.id = si.item_id
LEFT JOIN tracks  t   ON si.item_type = 'track'  AND t.id  = si.item_id
LEFT JOIN albums  tal ON tal.id = t.album_id OR tal.mbz_release_group_id = t.album_id
WHERE search_index MATCH ?
ORDER BY si.rank
LIMIT ?`

type SearchRow struct {
	ItemType       string
	ItemID         string
	SrcID          string
	AlbumID        *string
	MbzID          *string
	ReleaseGroupID *string
	Title          string
	ImageURL       string
	ArtistNames    string
	Rank           float64
}

func (q *Queries) SearchItems(ctx context.Context, query string, limit int64) ([]SearchRow, error) {
	rows, err := q.db.QueryContext(ctx, searchSQL, query, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []SearchRow
	for rows.Next() {
		var r SearchRow
		if err := rows.Scan(
			&r.ItemType, &r.ItemID, &r.SrcID,
			&r.AlbumID, &r.MbzID, &r.ReleaseGroupID,
			&r.Title, &r.ImageURL, &r.ArtistNames, &r.Rank,
		); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

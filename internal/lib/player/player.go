package player

func GroupAlbumByReleaseGroup(data []Album) []Album {
	grouped := make([]Album, 0, len(data))
	indexByID := make(map[string]int)

	// add prefered source first

	for _, album := range data {
		if album.MbzReleaseGroupId == nil || *album.MbzReleaseGroupId == "" {
			grouped = append(grouped, album)
			continue
		}

		id := *album.MbzReleaseGroupId

		if idx, exists := indexByID[id]; exists {
			grouped[idx].Source = append(grouped[idx].Source, album.Source...)
		} else {
			indexByID[id] = len(grouped)
			grouped = append(grouped, album)
		}
	}

	return grouped
}

func GroupArtistsByMbzid(data []Artist) []Artist {
	grouped := make([]Artist, 0, len(data))
	indexByID := make(map[string]int)

	for _, artist := range data {
		if artist.MbzId == nil || *artist.MbzId == "" {
			grouped = append(grouped, artist)
			continue
		}

		id := *artist.MbzId

		if idx, exists := indexByID[id]; exists {
			grouped[idx].Source = append(grouped[idx].Source, artist.Source...)
		} else {
			indexByID[id] = len(grouped)
			grouped = append(grouped, artist)
		}
	}

	return grouped
}

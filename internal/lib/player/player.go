package player

func isPreferredAlbum(a Album, preferedSourceId string) bool {
	for _, s := range a.Source {
		if s.Id == preferedSourceId {
			return true
		}
	}
	return false
}

func isPreferredArtist(a Artist, preferedSourceId string) bool {
	for _, s := range a.Source {
		if s.Id == preferedSourceId {
			return true
		}
	}
	return false
}

func GroupAlbumByReleaseGroup(preferedSourceId string, data []Album) []Album {
	grouped := make([]Album, 0, len(data))
	indexByID := make(map[string]int)

	for _, album := range data {
		if album.MbzReleaseGroupId == nil || *album.MbzReleaseGroupId == "" {
			grouped = append(grouped, album)
			continue
		}

		id := *album.MbzReleaseGroupId

		idx, exists := indexByID[id]
		if !exists {
			indexByID[id] = len(grouped)
			grouped = append(grouped, album)
			continue
		}

		if isPreferredAlbum(album, preferedSourceId) && !isPreferredAlbum(grouped[idx], preferedSourceId) {
			sources := make([]Source, 0, len(album.Source)+len(grouped[idx].Source))
			sources = append(sources, album.Source...)
			sources = append(sources, grouped[idx].Source...)

			album.Source = sources
			grouped[idx] = album
		} else {
			grouped[idx].Source = append(grouped[idx].Source, album.Source...)
		}
	}

	return grouped
}

func GroupArtistsByMbzid(preferedSourceId string, data []Artist) []Artist {
	grouped := make([]Artist, 0, len(data))
	indexByID := make(map[string]int)

	for _, artist := range data {
		if artist.MbzId == nil || *artist.MbzId == "" {
			grouped = append(grouped, artist)
			continue
		}

		id := *artist.MbzId
		idx, exists := indexByID[id]
		if !exists {
			indexByID[id] = len(grouped)
			grouped = append(grouped, artist)
			continue
		}

		if isPreferredArtist(artist, preferedSourceId) && !isPreferredArtist(grouped[idx], preferedSourceId) {
			sources := make([]Source, 0, len(artist.Source)+len(grouped[idx].Source))
			sources = append(sources, artist.Source...)
			sources = append(sources, grouped[idx].Source...)

			artist.Source = sources
			grouped[idx] = artist
		} else {
			grouped[idx].Source = append(grouped[idx].Source, artist.Source...)
		}
	}

	return grouped
}

func isPreferredSearchItem(i SearchItem, preferedSourceId string) bool {
	for _, s := range i.Source {
		if s.Id == preferedSourceId {
			return true
		}
	}
	return false
}

func GroupSearchItems(preferedSourceId string, data []SearchItem) []SearchItem {
	grouped := make([]SearchItem, 0, len(data))
	indexByID := make(map[string]int)

	for _, item := range data {
		key := item.MbzId
		if item.Type == AlbumItem {
			key = item.MbzReleaseGroup
		}

		if key == nil || *key == "" {
			grouped = append(grouped, item)
			continue
		}

		id := string(item.Type) + ":" + *key
		idx, exists := indexByID[id]
		if !exists {
			indexByID[id] = len(grouped)
			grouped = append(grouped, item)
			continue
		}

		if isPreferredSearchItem(item, preferedSourceId) && !isPreferredSearchItem(grouped[idx], preferedSourceId) {
			sources := make([]Source, 0, len(item.Source)+len(grouped[idx].Source))
			sources = append(sources, item.Source...)
			sources = append(sources, grouped[idx].Source...)

			item.Source = sources
			grouped[idx] = item
		} else {
			grouped[idx].Source = append(grouped[idx].Source, item.Source...)
		}
	}

	return grouped
}

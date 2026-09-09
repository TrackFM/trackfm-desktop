package utils

import (
	"regexp"
	"strings"
)

func normalizeAlbumName(name string) string {
	removeParentheses := regexp.MustCompile(`\s*\([^)]*\)`)
	return removeParentheses.ReplaceAllString(name, "")
}

func ParseAlbumArtists(artists, separator string) string {
	parts := strings.Split(artists, separator)

	if len(parts) > 0 {
		return strings.TrimSpace(parts[0])
	}
	return artists
}

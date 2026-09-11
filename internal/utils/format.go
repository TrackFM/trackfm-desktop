package utils

import (
	"regexp"
	"strings"
)

func normalizeAlbumName(name string) string {
	removeParentheses := regexp.MustCompile(`\s*\([^)]*\)`)
	return removeParentheses.ReplaceAllString(name, "")
}

func ParseAlbumArtists(artists, separator string) []string {
	parts := strings.Split(artists, separator)

	for _, p := range parts {
		p = strings.TrimSpace(p)
	}

	return parts
}

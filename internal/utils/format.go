package utils

import (
	"regexp"
	"strings"

	"github.com/google/uuid"
)

func NormalizeAlbumName(name string) string {
	removeParentheses := regexp.MustCompile(`\s*(\([^)]*\)|\[[^\]]*\])`)
	return removeParentheses.ReplaceAllString(name, "")
}

func NormalizeTrackName(name string) string {
	trimmed := strings.TrimSpace(name)
	return strings.ToLower(trimmed)
}

func ParseAlbumArtists(artists, separator string) []string {
	if len(artists) == 0 || artists == "" {
		return []string{}
	}

	parts := strings.Split(artists, separator)

	for _, p := range parts {
		p = strings.TrimSpace(p)
	}

	return parts
}

func UuidV7() string {
	return uuid.Must(uuid.NewV7()).String()
}

func Deref[T any](ptr *T) T {
	if ptr == nil {
		var zero T
		return zero
	}
	return *ptr
}

package utils

import (
	"fmt"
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

func JellyfinImageUrl(baseUrl, itemId, tag string, width int) string {
	if tag == "" {
		return ""
	}
	return fmt.Sprintf("%s/Items/%s/Images/Primary?tag=%s&maxWidth=%d&quality=90", baseUrl, itemId, tag, width)
}

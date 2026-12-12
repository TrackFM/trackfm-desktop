package utils

import (
	"regexp"
	"strings"

	"github.com/google/uuid"
	jellyfin "github.com/sj14/jellyfin-go/api"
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

	for i := range parts {
		parts[i] = strings.TrimSpace(parts[i])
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

func NilPtr[T comparable](v T) *T {
	var zero T
	if v == zero {
		return nil
	}
	return &v
}

func JellyfinProviderId(d jellyfin.BaseItemDto, key string) *string {
	if v := d.ProviderIds[key]; v != nil && *v != "" {
		id := *v
		return &id
	}
	return nil
}

func JellyfinPlayCount(d jellyfin.BaseItemDto) int64 {
	if u, ok := d.GetUserDataOk(); ok && u.PlayCount != nil {
		return int64(*u.PlayCount)
	}
	return 0
}

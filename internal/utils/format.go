package utils

import (
	"encoding/base64"
	"fmt"
	"regexp"
	"strings"

	"github.com/dhowden/tag"
)

func NormalizeAlbumName(name string) string {
	removeParentheses := regexp.MustCompile(`\s*(\([^)]*\)|\[[^\]]*\])`)
	return removeParentheses.ReplaceAllString(name, "")
}

func BuildDataURL(p *tag.Picture) string {
	if p == nil || len(p.Data) == 0 {
		return ""
	}

	encoded := base64.StdEncoding.EncodeToString(p.Data)
	return fmt.Sprintf("data:%s;base64,%s", p.MIMEType, encoded)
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

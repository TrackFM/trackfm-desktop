package utils

import "regexp"

func normalizeAlbumName(name string) string {
	removeParentheses := regexp.MustCompile(`\s*\([^)]*\)`)
	return removeParentheses.ReplaceAllString(name, "")
}

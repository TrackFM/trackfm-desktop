package utils

import (
	"path/filepath"
	"strings"
)

// 0 they are the same, 1 path is child of root, -1 path is parent of root
func PathPos(root, path string) int {
	rel, _ := filepath.Rel(root, path)

	if rel == "." {
		return 0
	} else if rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return 1
	} else {
		return -1
	}
}

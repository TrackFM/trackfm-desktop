package utils

import (
	"path/filepath"
	"strings"
)

// 0 they are the same, 1 path is child of root, -1 path is parent of root, 2 unrelated
func PathPos(root, path string) int {
	sep := string(filepath.Separator)

	if root == path {
		return 0
	}

	if rel, err := filepath.Rel(root, path); err == nil && rel != ".." && !strings.HasPrefix(rel, ".."+sep) {
		return -1
	}

	if rel, err := filepath.Rel(path, root); err == nil && rel != ".." && !strings.HasPrefix(rel, ".."+sep) {
		return 1
	}

	return 2
}

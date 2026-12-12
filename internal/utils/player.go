package utils

import "fmt"

func PlayerImage(baseUrl, imageId string) string {
	return fmt.Sprintf("%s/image/%s", baseUrl, imageId)
}

func PlayerUrl(baseUrl, trackId string) string {
	return fmt.Sprintf("%s/audio/%s", baseUrl, trackId)
}

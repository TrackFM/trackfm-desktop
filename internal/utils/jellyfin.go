package utils

import (
	"fmt"
	"net/url"

	jellyfin "github.com/sj14/jellyfin-go/api"
)

// item identifier to access it
func ItemUri(serverUrl string, item jellyfin.BaseItemDto) string {
	return fmt.Sprintf("%s/web/index.html#!/details?id=%s&serverId=%s", serverUrl, item.GetId(), item.GetServerId())
}

// item url to consumme it
func ItemUrl(serverUrl, token string, item jellyfin.BaseItemDto) string {
	return fmt.Sprintf("%s/Items/%s/Download?apiKey=%s",
		serverUrl, item.GetId(), url.QueryEscape(token))
}

// TODO: one fn for all images

func JellyfinImageUrl(baseUrl string, item jellyfin.BaseItemDto, width int) string {
	id := item.GetId()
	tag := ""

	if primary, ok := item.GetImageTags()["Primary"]; ok {
		tag = *primary
	}

	if tag == "" {
		id = item.GetAlbumId()
		tag = item.GetAlbumPrimaryImageTag()
	}

	if id == "" || tag == "" {
		return ""
	}

	return fmt.Sprintf("%s/Items/%s/Images/Primary?tag=%s&maxWidth=%d&quality=90", baseUrl, id, tag, width)
}

func JellyfinImageUrlById(baseUrl, id, imageType string, width int) string {
	if id == "" {
		return ""
	}
	return fmt.Sprintf("%s/Items/%s/Images/%s?maxWidth=%d&quality=90", baseUrl, id, imageType, width)
}

func JellyfinBackdropUrlById(baseUrl, id string, index, width int) string {
	if id == "" {
		return ""
	}
	return fmt.Sprintf("%s/Items/%s/Images/Backdrop/%d?maxWidth=%d&quality=90", baseUrl, id, index, width)
}

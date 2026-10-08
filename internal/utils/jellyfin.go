package utils

import (
	"fmt"

	jellyfin "github.com/sj14/jellyfin-go/api"
)

// item identifier to access it
func ItemUri(serverUrl string, item jellyfin.BaseItemDto) string {
	return fmt.Sprintf("%s/web/index.html#!/details?id=%s&serverId=%s", serverUrl, item.GetId(), item.GetServerId())
}

// item url to consumme it
func ItemUrl(serverUrl, token string, item jellyfin.BaseItemDto) string {
	return fmt.Sprintf("%s/Audio/%s/stream?static=true&api_key=%s", serverUrl, item.GetId(), token)
}

func JellyfinImageUrl(baseUrl string, item jellyfin.BaseItemDto, width int) string {
	tag := item.GetAlbumPrimaryImageTag()
	if tag == "" && item.ImageTags["Primary"] != nil {
		tag = *item.ImageTags["Primary"]
	}

	return fmt.Sprintf("%s/Items/%s/Images/Primary?tag=%s&maxWidth=%d&quality=90", baseUrl, item.GetId(), tag, width)
}

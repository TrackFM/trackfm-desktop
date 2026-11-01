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

func JellyfinImageUrl(baseUrl string, item jellyfin.BaseItemDto, width int) string {
	id := item.GetId()
	tag := ""

	if primary := item.ImageTags["Primary"]; primary != nil {
		tag = *primary
	}

	if tag == "" {
		albumID := item.GetAlbumId()
		albumTag := item.GetAlbumPrimaryImageTag()

		if albumID == "" || albumTag == "" {
			return ""
		}

		id = albumID
		tag = albumTag
	}

	return fmt.Sprintf(
		"%s/Items/%s/Images/Primary?tag=%s&maxWidth=%d&quality=90",
		baseUrl,
		id,
		tag,
		width,
	)
}

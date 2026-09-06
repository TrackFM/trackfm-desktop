package utils

import (
	"encoding/json"
	"errors"
	"net/http"
)

type ipApiResponse struct {
	Ip      string `json:"ip"`
	City    string `json:"city"`
	Region  string `json:"region"`
	Country string `json:"country"`
}

func GetPublicIp() (*ipApiResponse, error) {
	resp, err := http.Get("https://ipinfo.io/json")
	if err != nil {
		return nil, err
	}

	body := new(ipApiResponse)
	if err := json.NewDecoder(resp.Body).Decode(body); err != nil {
		return nil, errors.New("failed to decode body")
	}

	return body, nil
}

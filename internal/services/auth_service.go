package services

import (
	"bytes"
	"crypto/rand"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"os"
	"trackfm/internal/utils"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func REgisterAuthServiceEvents() {
	application.RegisterEvent[bool]("auth:success")
}

type AuthService struct {
	app     *application.App
	secrets *SecretsService
	state   string
}

func NewAuthService(app *application.App, secrets *SecretsService) *AuthService {
	return &AuthService{
		app,
		secrets,
		"",
	}
}

func (a *AuthService) GenerateAuthUrl() (string, error) {
	hostname, _ := os.Hostname()
	osName := a.app.Env.Info().OS

	state := rand.Text()

	redirectQuery := url.Values{}
	redirectQuery.Set("state", state)
	redirectQuery.Set("device", hostname)
	redirectQuery.Set("os", osName)

	ipData, err := utils.GetPublicIp()
	if err == nil {
		data, err := json.Marshal(ipData)
		if err == nil {
			redirectQuery.Set("ip", string(data))
		}
	}

	redirectURL := &url.URL{
		Path:     "/desktop/authorize",
		RawQuery: redirectQuery.Encode(),
	}

	u := &url.URL{
		Scheme: "https",
		Host:   "dev.douru.fr",
		Path:   "/login",
	}

	q := u.Query()
	q.Set("redirect", redirectURL.String())
	u.RawQuery = q.Encode()

	a.state = state

	return u.String(), nil
}

func (a *AuthService) InitiateAuth() error {
	url, err := a.GenerateAuthUrl()
	if err != nil {
		return err
	}

	if err := a.app.Browser.OpenURL(url); err != nil {
		return errors.New("failed to open login page")
	}

	return nil
}

type exchangePayload struct {
	Code string `json:"code"`
}

type authTokenResponse struct {
	Token string `json:"token"`
}

func (a *AuthService) HandleAuthCallback(url *url.URL) error {
	codeQuery := url.Query().Get("code")
	stateQuery := url.Query().Get("state")

	if stateQuery != a.state {
		return errors.New("state missmatch, retry please")
	}

	payload := &exchangePayload{
		codeQuery,
	}

	data, err := json.Marshal(payload)
	if err != nil {
		return errors.New("failed to create body")
	}

	resp, err := http.Post("https://dev.douru.fr/api/auth/desktop/exchange-code", "application/json", bytes.NewBuffer(data))
	if err != nil {
		return errors.New("failed to contact trackfm api")
	}

	body := new(authTokenResponse)
	if err := json.NewDecoder(resp.Body).Decode(body); err != nil {
		return errors.New("failed to retrieve session token")
	}

	if err := a.secrets.SetSecret("auth:token", body.Token); err != nil {
		return errors.New("failed to save auth token")
	}

	a.app.Event.Emit("auth:success", true)

	return nil
}

func (a *AuthService) GetAuthToken() string {
	token, _ := a.secrets.GetSecret("auth:token")

	return token
}

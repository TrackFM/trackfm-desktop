package services

import (
	"bytes"
	"crypto/rand"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"runtime"

	"github.com/wailsapp/wails/v3/pkg/application"
)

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

func (a *AuthService) InitiateAuth() error {
	hostname, _ := os.Hostname()
	osName := runtime.GOOS

	state := rand.Text()

	redirectQuery := url.Values{}
	redirectQuery.Set("state", state)
	redirectQuery.Set("device_name", hostname)
	redirectQuery.Set("device_os", osName)

	redirectURL := &url.URL{
		Path:     "/authorize",
		RawQuery: redirectQuery.Encode(),
	}

	u := &url.URL{
		Scheme: "https",
		Host:   "trackfm",
		Path:   "/login",
	}

	q := u.Query()
	q.Set("redirect", redirectURL.String())
	u.RawQuery = q.Encode()

	if err := a.app.Browser.OpenURL(u.String()); err != nil {
		return fmt.Errorf("failed to open login page")
	}

	a.state = state

	return nil
}

type authTokenResponse struct {
	Token string `json:"token"`
}

func (a *AuthService) HandleAuthCallback(url *url.URL) error {
	codeQuery := url.Query().Get("code")
	stateQuery := url.Query().Get("state")

	if stateQuery != a.state {
		return fmt.Errorf("state missmatch, retry please")
	}

	data := fmt.Appendf(nil, "{\"code\": %s}", codeQuery)

	resp, err := http.Post("https://trackfm.app/dekstop/auth", "application/json", bytes.NewBuffer(data))
	if err != nil {
		return fmt.Errorf("failed to contact trackfm api")
	}

	body := new(authTokenResponse)
	if err := json.NewDecoder(resp.Body).Decode(body); err != nil {
		return fmt.Errorf("failed to retrieve session token")
	}

	if err := a.secrets.SetSecret("auth", body.Token); err != nil {
		return fmt.Errorf("failed to save auth token")
	}

	return nil
}

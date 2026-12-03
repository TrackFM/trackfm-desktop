package services

import (
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"os"
	"trackfm/internal/utils"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func RegisterAuthServiceEvents() {
	application.RegisterEvent[bool]("auth:success")
}

type AuthService struct {
	app     *application.App
	secrets *SecretsService

	state        string
	codeVerifier string
}

func NewAuthService(app *application.App, secrets *SecretsService) *AuthService {
	return &AuthService{
		app,
		secrets,
		"",
		"",
	}
}

func (a *AuthService) GenerateAuthUrl() (string, error) {
	hostname, _ := os.Hostname()
	osName := a.app.Env.Info().OS

	state := rand.Text()
	verifier, challenge := newCode()

	redirectQuery := url.Values{}
	redirectQuery.Set("state", state)
	redirectQuery.Set("codeChallenge", challenge)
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
	a.codeVerifier = verifier

	return u.String(), nil
}

type exchangePayload struct {
	Code         string `json:"code"`
	CodeVerifier string `json:"codeVerifier"`
}

type authTokenResponse struct {
	Token string `json:"token"`
}

func (a *AuthService) HandleAuthCallback(url *url.URL) error {
	codeQuery := url.Query().Get("code")
	stateQuery := url.Query().Get("state")

	if a.state == "" || stateQuery != a.state {
		return errors.New("state missmatch, retry please")
	}

	payload := &exchangePayload{
		codeQuery,
		a.codeVerifier,
	}

	a.state = ""
	a.codeVerifier = ""

	data, err := json.Marshal(payload)
	if err != nil {
		return errors.New("failed to create body")
	}

	resp, err := http.Post("https://dev.douru.fr/api/auth/desktop/exchange-code", "application/json", bytes.NewBuffer(data))
	if err != nil {
		return errors.New("failed to contact trackfm api")
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return errors.New("failed to exchange auth code, retry please")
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

func newCode() (string, string) {
	b := make([]byte, 32)
	rand.Read(b)
	verifier := base64.RawURLEncoding.EncodeToString(b)
	sum := sha256.Sum256([]byte(verifier))
	challenge := base64.RawURLEncoding.EncodeToString(sum[:])
	return verifier, challenge
}

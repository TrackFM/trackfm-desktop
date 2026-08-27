package services

import (
	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/zalando/go-keyring"
)

type SecretService struct {
	app *application.App
}

func NewSecretService(app *application.App) *SecretService {
	return &SecretService{
		app,
	}
}

func (s *SecretService) GetSecret(key string) (string, error) {
	secrets, err := keyring.Get(s.app.Config().Name, key)
	if err != nil {
		return "", err
	}

	return secrets, nil
}

func (s *SecretService) SetSecret(key, value string) error {
	if err := keyring.Set(s.app.Config().Name, key, value); err != nil {
		return err
	}

	s.app.Event.Emit("secret:set", value)
	return nil
}

func (s *SecretService) DeleteSecret(key string) error {
	if err := keyring.Delete(s.app.Config().Name, key); err != nil {
		return err
	}

	s.app.Event.Emit("secret:deleted", key)
	return nil

}

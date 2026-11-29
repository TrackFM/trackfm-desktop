package services

import (
	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/zalando/go-keyring"
)

func RegisterSecretsEvents() {
	application.RegisterEvent[string]("secret:set")
	application.RegisterEvent[string]("secret:deleted")
}

type SecretsService struct {
	app *application.App
}

func NewSecretsService(app *application.App) *SecretsService {
	return &SecretsService{
		app,
	}
}

func (s *SecretsService) GetSecret(key string) (string, error) {
	secrets, err := keyring.Get(s.app.Config().Name, key)
	if err != nil {
		return "", err
	}

	return secrets, nil
}

func (s *SecretsService) SetSecret(key, value string) error {
	if err := keyring.Set(s.app.Config().Name, key, value); err != nil {
		return err
	}

	s.app.Event.Emit("secret:set", value)
	return nil
}

func (s *SecretsService) DeleteSecret(key string) error {
	if err := keyring.Delete(s.app.Config().Name, key); err != nil {
		return err
	}

	s.app.Event.Emit("secret:deleted", key)
	return nil

}

func (s *SecretsService) GetAndDeleteSecret(key string) (string, error) {
	value, err := s.GetSecret(key)
	if err != nil {
		return "", err
	}

	err = s.DeleteSecret(key)
	if err != nil {
		return value, err
	}

	return value, nil

}

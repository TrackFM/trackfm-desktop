package services

import (
	"encoding/json"
	"os"
	"path/filepath"
	"trackfm/internal/lib/player"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func RegisterSettingsEvents() {
	application.RegisterEvent[SettingsData]("settings:updated")
}

type MusicSource struct {
	Id         string          `json:"id"`
	Provider   player.Provider `json:"provider"`
	Name       string          `json:"name"`
	Url        string          `json:"url,omitempty"`
	Username   string          `json:"username,omitempty"`
	KeyringKey string          `json:"keyringKey,omitempty"`
}

type PlayerSettings struct {
	Bind string `json:"bind"`
	Port string `json:"port"`
}

type MetadataSettings struct {
	Separator   string `json:"separator"`
	CacheImages bool   `json:"cacheImages"`
}

type SettingsData struct {
	PrimaryColor        string           `json:"primaryColor"`
	Metadata            MetadataSettings `json:"metadata"`
	Sources             []MusicSource    `json:"sources"`
	Player              PlayerSettings   `json:"player"`
	ShowBuffered        bool             `json:"showBuffered"`
	PreferedMusicSource string           `json:"preferedMusicSource"`
}

var defautlSettings = &SettingsData{
	PrimaryColor: "#9f8cdc",
	Metadata: MetadataSettings{
		Separator:   ";",
		CacheImages: true,
	},
	Sources: []MusicSource{},
	Player: PlayerSettings{
		Bind: "127.0.0.1",
		Port: "", // "" = os choosen port
	},
	ShowBuffered: true,
}

type SettingsService struct {
	app          *application.App
	dir          string
	settingsFile string
	cacheDir     string

	settingsData *SettingsData
}

func NewSettingsService(app *application.App) *SettingsService {
	configDir, _ := os.UserConfigDir()
	userCacheDir, _ := os.UserCacheDir()

	dirPath := filepath.Join(configDir, "trackfm")
	filePath := filepath.Join(dirPath, "settings.json")
	cacheDir := filepath.Join(userCacheDir, "trackfm")
	cacheImgDir := filepath.Join(cacheDir, "image")

	service := &SettingsService{
		app:          app,
		dir:          dirPath,
		settingsFile: filePath,
		cacheDir:     cacheDir,
	}

	if err := os.MkdirAll(dirPath, 0755); err != nil {
		panic(err)
	}

	if err := os.MkdirAll(cacheDir, 0755); err != nil {
		panic(err)
	}

	if err := os.MkdirAll(cacheImgDir, 0755); err != nil {
		panic(err)
	}

	_, err := os.Stat(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			defaultData, err := json.Marshal(defautlSettings)
			if err != nil {
				panic(err)
			}

			if err := os.WriteFile(filePath, defaultData, 0644); err != nil {
				panic(err)
			}

			service.settingsData = defautlSettings

		} else {
			panic(err)
		}
	} else {
		data, err := service.GetSettings()
		if err != nil {
			panic(err)
		}

		service.settingsData = data
	}

	return service
}

func (s *SettingsService) GetSettings() (*SettingsData, error) {
	data, err := os.ReadFile(s.settingsFile)
	if err != nil {
		return nil, err
	}

	settings := new(SettingsData)
	if err := json.Unmarshal(data, &settings); err != nil {
		return nil, err
	}

	return settings, nil
}

func (s *SettingsService) SetSettings(new SettingsData) error {
	data, err := json.Marshal(new)
	if err != nil {
		return err
	}

	if err := os.WriteFile(s.settingsFile, data, 0644); err != nil {
		return err
	}

	s.settingsData = &new
	if s.settingsData.PreferedMusicSource == "" && len(s.settingsData.Sources) == 1 {
		s.settingsData.PreferedMusicSource = s.settingsData.Sources[0].Id
	}

	s.app.Event.Emit("settings:updated", new)
	return nil
}

func (s *SettingsService) ResetSettings() error {
	return s.SetSettings(*defautlSettings)
}

func (s *SettingsService) RemoveSource(id string) error {
	for i, src := range s.settingsData.Sources {
		if src.Id == id {
			s.settingsData.Sources = append(s.settingsData.Sources[:i], s.settingsData.Sources[i+1:]...)
			break
		}
	}

	if err := s.SetSettings(*s.settingsData); err != nil {
		return err
	}

	return nil
}

type SelectFolderData struct {
	Name string `json:"name"`
	Path string `json:"path"`
}

func (s *SettingsService) SelectFolder(title string) (*SelectFolderData, error) {
	path, err := s.app.Dialog.OpenFile().
		CanChooseDirectories(true).
		CanChooseFiles(false).
		SetTitle(title).
		PromptForSingleSelection()

	if err != nil {
		return nil, err
	}

	return &SelectFolderData{
		Name: filepath.Base(path),
		Path: path,
	}, nil
}

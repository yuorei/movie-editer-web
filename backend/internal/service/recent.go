package service

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"time"
)

type RecentProject struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	OpenedAt  time.Time `json:"opened_at"`
	Path      string    `json:"path"`
}

type RecentService struct {
	filePath string
}

func NewRecentService() *RecentService {
	homeDir, _ := os.UserHomeDir()
	dir := filepath.Join(homeDir, ".video-editor")
	os.MkdirAll(dir, 0755)
	return &RecentService{
		filePath: filepath.Join(dir, "recent-projects.json"),
	}
}

func (s *RecentService) GetRecent() ([]RecentProject, error) {
	data, err := os.ReadFile(s.filePath)
	if err != nil {
		if os.IsNotExist(err) {
			return []RecentProject{}, nil
		}
		return nil, err
	}

	var projects []RecentProject
	if err := json.Unmarshal(data, &projects); err != nil {
		return []RecentProject{}, nil
	}

	return projects, nil
}

func (s *RecentService) AddRecent(id, name, path string) error {
	projects, _ := s.GetRecent()

	// Remove existing entry with same ID
	filtered := make([]RecentProject, 0, len(projects))
	for _, p := range projects {
		if p.ID != id {
			filtered = append(filtered, p)
		}
	}

	// Add new entry at the top
	filtered = append([]RecentProject{{
		ID:       id,
		Name:     name,
		OpenedAt: time.Now(),
		Path:     path,
	}}, filtered...)

	// Keep only last 20
	if len(filtered) > 20 {
		filtered = filtered[:20]
	}

	// Sort by most recent
	sort.Slice(filtered, func(i, j int) bool {
		return filtered[i].OpenedAt.After(filtered[j].OpenedAt)
	})

	data, err := json.MarshalIndent(filtered, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(s.filePath, data, 0644)
}
